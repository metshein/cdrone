// Simulated controller and drone with the same interface as a Web Serial port.
// Used by the automated tests and by the page when opened with ?sim.
import { Type, Device, Flight, PacketParser, buildPacket } from "./packet.js";

export class SimulatedPort {
  received = []; // every valid packet: { time, type, from, to, data }
  flight = Flight.Ready;
  battery = 87;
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

  // Commands only, as [kind, option] pairs.
  get commands() {
    return this.received.filter((p) => p.type === Type.Command).map((p) => p.data);
  }

  #receive(bytes) {
    for (const packet of this.#parser.push(bytes)) {
      this.received.push({ time: performance.now(), ...packet });
      if (packet.type === Type.Command && packet.to === Device.Drone) this.#command(...packet.data);
      if (packet.type === Type.Request && packet.data[0] === Type.State) this.#sendState();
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

  #sendState() {
    const data = [0x12, this.flight, 0x11, 0x01, 0x02, 2, 0x01, this.battery];
    this.#controller.enqueue(buildPacket(Type.State, Device.Drone, Device.Base, data));
  }
}
