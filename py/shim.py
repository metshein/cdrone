# Runs the original codrone-edu package from PyPI in the browser.
# The package is not modified on disk; only its serial port, receive thread and
# sleep are replaced in memory. Executed once by js/python-worker.js.
import builtins
import sys
import time
import types

import js
import micropip
from pyodide.ffi import can_run_sync, run_sync, to_js

SERIAL = '''
import js
from pyodide.ffi import can_run_sync, run_sync, to_js

class Serial:
    def __init__(self, port=None, baudrate=9600):
        self._open = port is not None

    def isOpen(self):
        return self._open

    def write(self, data):
        # Wait until the page has written the bytes, so that no queue builds up.
        sent = js.sendBytes(to_js(bytes(data)))
        if can_run_sync():
            run_sync(sent)
        return len(data)

    def read(self):
        return js.takeBytes().to_bytes()

    def close(self):
        self._open = False
'''

LIST_PORTS = '''
import js
from types import SimpleNamespace

def comports():
    return [SimpleNamespace(vid=1155, device="USB")] if js.isConnected() else []
'''

micropip.add_mock_package("pyserial", "3.5", modules={
    "serial": SERIAL,
    "serial.tools": "",
    "serial.tools.list_ports": LIST_PORTS,
})
await micropip.install("codrone-edu==2.11")


# The package picks its ordinary synchronous code when the platform is not "emscripten".
class DesktopSys(types.ModuleType):
    platform = "linux"

    def __getattr__(self, name):
        return getattr(sys, name)


_platform = sys.platform
sys.platform = "linux"
try:
    import codrone_edu.drone as drone_module
finally:
    sys.platform = _platform
drone_module.sys = DesktopSys("sys")

_active = []  # drones whose receive "thread" is running
_pumping = False
_original_sleep = time.sleep


class ReceiveThread:
    """Stands in for the package's receive thread: pump() does its work."""

    def __init__(self, target, args=(), daemon=True):
        self._drone = target.__self__

    def start(self):
        _active.append(self._drone)

    def join(self, timeout=None):
        if self._drone in _active:
            _active.remove(self._drone)


def pump():
    global _pumping
    if _pumping or not _active:
        return
    _pumping = True
    try:
        for drone in list(_active):
            data = drone._serialport.read()
            if data:
                drone._bufferQueue.put(data)
                while drone.check() != drone_module.DataType.None_:
                    pass
    finally:
        _pumping = False


def sleep(seconds):
    """time.sleep that keeps receiving data from the controller."""
    if seconds < 0:
        raise ValueError("sleep length must be non-negative")
    end = time.monotonic() + seconds
    while True:
        left = end - time.monotonic()
        _original_sleep(max(0, min(left, 0.05)))
        pump()
        if left <= 0.05:
            return


# Button and joystick functions such as l1_pressed() read these lists without
# sleeping, so reading them must let new data in.
def _live_data(name):
    def get(self):
        if not _pumping and self in _active:
            sleep(0.001)
        return self.__dict__[name]

    def set_(self, value):
        self.__dict__[name] = value

    return property(get, set_)


def _input(prompt=""):
    raise RuntimeError("input() is not supported on this page yet.")


drone_module.Drone.button_data = _live_data("button_data")
drone_module.Drone.joystick_data = _live_data("joystick_data")
drone_module.Thread = ReceiveThread
drone_module.sleep = sleep
time.sleep = sleep
builtins.input = _input


def reset():
    """Forget drones of the previous program."""
    _active.clear()
