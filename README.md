# cdrone

A web page for programming a CoDrone EDU drone in Python. The controller is connected
to the user's computer by USB. The page consists of static files only.

**Not yet tested with a real controller or drone.** Only the simulated controller has been used.

## Requirements

- Chrome or Edge 137+, or Firefox 153+, on a computer. Safari is not supported.
- HTTPS or `localhost`. Browsers do not allow USB access from plain HTTP addresses.
- Internet access to `cdn.jsdelivr.net`, `pypi.org` and `files.pythonhosted.org`.

## Run locally

    npm start

Open http://localhost:8080/ or, without a drone, http://localhost:8080/?sim

## Tests

    npm test              # packets and controller link
    npm run test:browser  # whole page in headless Chrome and Firefox, needs internet

## Publish

Copy `index.html`, `style.css`, `js/` and `py/` to a folder on the web server, for example `/cdrone/`.
The server must send `.js` files as `text/javascript`.

## How it works

- `js/link.js` owns the serial port and the Land and Stop sequences on the page itself.
- `js/runner.js` runs Python in a Web Worker inside a sandboxed iframe. Land and Stop remove
  the worker, so they work during an infinite loop. The sandbox keeps user code away from the
  website's cookies and logged-in sessions.
- `py/shim.py` replaces the library's serial port, receive thread and sleep in memory.
- `js/simulator.js` is the simulated controller.

## The codrone-edu library

`codrone-edu` states no licence, so it is not included here. Each browser downloads the
original package (version 2.11) from PyPI. Do not add a modified copy to this repository.

## Known limits

- `input()` and the library's swarm mode are not supported.
- Landing cannot be guaranteed if the page is closed or the cable is unplugged. Use the
  controller's emergency stop: hold L1 and pull the left stick down.
