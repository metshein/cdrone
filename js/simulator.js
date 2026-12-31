// Simulated controller and drone with the same interface as a Web Serial port.
// Used by the automated tests and by the page when opened with ?sim.
import { Type, Device, Flight, PacketParser, buildPacket } from "./packet.js";

const int16 = (values) => [...new Uint8Array(new Int16Array(values).buffer)];

export class SimulatedPort {
  received = []; // every valid packet: { time, type, from, to, data }
  flight = Flight.Ready;
  battery = 87;
  frontRange = 1000; // mm
  heading = 0; // degrees, left is positive
  #yaw = 0; // power of the last control command
  #yawTime = 0;
  #movingUntil = 0;
  #parser = new PacketParser();
  #controller;
  #timer;

  async open() {
    this.readable = new ReadableStream({ start: (c) => { this.#controller = c; } });
    this.writable = new WritableStream({ write: (bytes) => this.#receive(bytes) });
  }

  async close() { clearTimeout(this.#timer); }

  unplug() { this.#controller.error(new Error("The device has been lost.")); }

  // Reports a controller button as pressed (1 = L1).
  press(button) {
    const data = [button & 0xff, button >> 8, 0x02];
    this.#controller.enqueue(buildPacket(0x70, Device.Controller, Device.Base, data));
  }

  // Reports the joystick positions, -100 to 100.
  moveJoysticks(leftX, leftY, rightX, rightY) {
    const side = (x, y) => [x & 0xff, y & 0xff, 0x22, 0x02];
    this.#controller.enqueue(buildPacket(0x71, Device.Controller, Device.Base, [...side(leftX, leftY), ...side(rightX, rightY)]));
  }

  // Commands only, as [kind, option] pairs.
  get commands() {
    return this.received.filter((p) => p.type === Type.Command).map((p) => p.data);
  }

  #receive(bytes) {
    for (const packet of this.#parser.push(bytes)) {
      this.received.push({ time: performance.now(), ...packet });
      if (packet.type === Type.Command && packet.to === Device.Drone) this.#command(...packet.data);
      if (packet.type === Type.Control) this.#control(packet.data);
      if (packet.type === Type.Request) this.#answer(packet.data[0]);
    }
  }

  #command(kind, option) {
    if (kind === 0x01) this.#fly(Flight.Ready);
    if (kind === 0x07 && option === 0x11 && this.flight === Flight.Ready) {
      this.#fly(Flight.TakeOff, Flight.Flight);
    }
    if (kind === 0x07 && option === 0x12 && this.flight !== Flight.Ready && this.flight !== Flight.Landing) {
      this.#fly(Flight.Landing, Flight.Ready);
    }
  }

  #fly(now, later) {
    clearTimeout(this.#timer);
    this.flight = now;
    if (later !== undefined) this.#timer = setTimeout(() => { this.flight = later; }, 1500);
  }

  // Power control has 4 bytes (roll, pitch, yaw, throttle), distance control has 20.
  #control(data) {
    this.#turn();
    this.#yaw = data.length === 4 ? (data[2] << 24) >> 24 : 0;
    if (data.length === 20) this.#movingUntil = performance.now() + 500;
  }

  #turn() {
    const now = performance.now();
    const turned = this.#yaw * 3 * (now - this.#yawTime) / 1000; // full power: 300 degrees per second
    this.heading = ((this.heading + turned + 540) % 360) - 180;
    this.#yawTime = now;
  }

  #answer(type) {
    if (type === Type.State) {
      const movement = performance.now() < this.#movingUntil ? 3 : 2;
      this.#send(type, [0x12, this.flight, 0x11, movement, 0x02, 2, 0x01, this.battery]);
    }
    if (type === Type.Motion) {
      this.#turn();
      this.#send(type, int16([0, 0, 98, 0, 0, 0, 0, 0, Math.round(this.heading)]));
    }
    if (type === Type.Altitude) this.#send(type, [...new Uint8Array(new Float32Array([25, 101325, 0, 0]).buffer)]);
    if (type === Type.Range) this.#send(type, int16([0, this.frontRange, 0, 0, 0, 800]));
  }

  #send(type, data) {
    this.#controller.enqueue(buildPacket(type, Device.Drone, Device.Base, data));
  }
}
