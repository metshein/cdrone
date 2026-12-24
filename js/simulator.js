// Simulated controller and drone with the same interface as a Web Serial port.
// Used by the automated tests and by the page when opened with ?sim.
import { Type, Device, PacketParser, buildPacket } from "./packet.js";
import { FlightModel } from "./flight-model.js";

const int16 = (values) => [...new Uint8Array(new Int16Array(values).buffer)];
const float32 = (values) => [...new Uint8Array(new Float32Array(values).buffer)];
const millimetres = (range, nothing) => (range === Infinity ? nothing : Math.round(range * 1000));

// Packet values of codrone-edu 2.11 (protocol.py and system.py).
const Command = { Stop: 0x01, Headless: 0x03, ControlSpeed: 0x04, FlightEvent: 0x07 };
const FLIPS = { 0x14: "front", 0x15: "back", 0x16: "left", 0x17: "right" };
// The last hex digit of a light mode; the first one names the lamp.
const EFFECTS = ["off", "manual", "hold", "blink", "double_blink", "dimming", "fade_in", "fade_out", "rainbow", "rainbow"];
const START_TIME = 500; // ms

export class SimulatedPort {
  received = []; // every valid packet: { time, type, from, to, data }
  battery = 87;
  counts = { flightTime: 754, takeoffs: 12, landings: 11, accidents: 1 }; // do not change
  address = [0x3c, 0x71, 0xbf, 0x10, 0x20, 0x30, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1];
  #lastMove = { bytes: "", time: -Infinity };
  #parser = new PacketParser();
  #controller;

  constructor(model = new FlightModel()) { this.model = model; }

  get flight() {
    this.model.advance(performance.now());
    return this.model.flight;
  }

  async open() {
    this.readable = new ReadableStream({ start: (c) => { this.#controller = c; } });
    this.writable = new WritableStream({ write: (bytes) => this.#receive(bytes) });
  }

  async close() {}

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
      this.model.advance(performance.now());
      if (packet.type === Type.Request) this.#answer(packet.data[0]);
      if (packet.to !== Device.Drone) continue;
      if (packet.type === Type.Command) this.#command(...packet.data);
      if (packet.type === Type.Control) this.#control(Uint8Array.from(packet.data));
      if (packet.type === Type.LightMode || packet.type === Type.LightDefault) this.#light(packet.data);
    }
  }

  #command(kind, option) {
    if (kind === Command.Stop) this.model.stop();
    if (kind === Command.Headless) this.model.headless = option === 1;
    if (kind === Command.ControlSpeed && option >= 1 && option <= 3) this.model.speedLevel = option;
    if (kind !== Command.FlightEvent) return;
    if (option === 0x11) this.model.takeOff();
    if (option === 0x12) this.model.land();
    if (FLIPS[option]) this.model.startFlip(FLIPS[option]);
  }

  // Power control: roll, pitch, yaw, throttle (int8).
  // Distance control: x, y, z, speed (float32), turn, turning speed (int16).
  #control(data) {
    const view = new DataView(data.buffer);
    if (data.length === 4) this.model.setPower(...[0, 1, 2, 3].map((i) => view.getInt8(i)));
    if (data.length !== 20) return;
    // The library repeats the same packet until the drone reports that it is moving.
    const repeated = this.#starting && data.join() === this.#lastMove.bytes;
    if (repeated) return;
    this.#lastMove = { bytes: data.join(), time: performance.now() };
    this.model.moveBy(...[0, 4, 8, 12].map((i) => view.getFloat32(i, true)), view.getInt16(16, true), view.getInt16(18, true));
  }

  // Reported as moving even if the distance is zero or the drone is on the ground,
  // because the library would otherwise wait forever.
  get #starting() { return performance.now() - this.#lastMove.time < START_TIME; }

  #light([mode, low, high, ...color]) {
    this.model.setLight(EFFECTS[mode & 0x0f] ?? "off", low | (high << 8), color);
  }

  #answer(type) {
    const model = this.model;
    if (type === Type.State) {
      const movement = model.moving || this.#starting ? 3 : 2;
      this.#send(type, [0x12, model.flight, 0x11, movement, model.headless ? 1 : 2, model.speedLevel, 0x01, this.battery]);
    }
    if (type === Type.Address) this.#send(type, this.address);
    if (type === Type.Count) {
      const { flightTime, takeoffs, landings, accidents } = this.counts;
      this.#send(type, [...new Uint8Array(new Uint32Array([3600, flightTime]).buffer), ...int16([takeoffs, landings, accidents])]);
    }
    // The tilt angles stay 0, because their signs are not documented.
    if (type === Type.Motion) this.#send(type, int16([0, 0, 98, 0, 0, 0, 0, 0, Math.round(model.relativeHeading)]));
    if (type === Type.Position) this.#send(type, float32(model.position));
    // Temperature, air pressure (falls about 12 Pa per metre), height above sea level, height.
    if (type === Type.Altitude) this.#send(type, float32([25, 101325 - 12 * model.z, model.z, model.z]));
    // 9 mm is the lowest and 999 cm the "nothing in range" value in the maker's documentation.
    if (type === Type.Range) this.#send(type, int16([0, Math.max(9, millimetres(model.frontRange, 9990)), 0, 0, 0, millimetres(model.bottomRange, 9999)]));
  }

  #send(type, data) {
    this.#controller.enqueue(buildPacket(type, Device.Drone, Device.Base, data));
  }
}
