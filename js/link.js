// Connection to the controller. Owns the serial port and the Land / Stop sequences,
// so they work no matter what the user's Python program is doing.
import { packets, PacketParser, parseCounts, parseDroneCode, parseState, isAirborne, Flight } from "./packet.js";

const SILENCE = 5000; // ms without an answer, after which the drone counts as switched off
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export class ControllerLink extends EventTarget {
  state = null; // last known { flight, battery }
  counts = null; // last known { flightTime, takeoffs, landings, accidents }
  code = null; // short code of the drone
  #heard = -Infinity;
  #port;
  #writer;
  #reader;
  #open = false;
  #sequence = 0; // a new emergency sequence cancels the previous one

  constructor(port) {
    super();
    this.#port = port;
  }

  get connected() { return this.#open; }
  get answering() { return this.#open && performance.now() - this.#heard < SILENCE; }
  get airborne() { return this.state !== null && isAirborne(this.state.flight); }

  async open() {
    await this.#port.open({ baudRate: 57600 });
    this.#writer = this.#port.writable.getWriter();
    this.#open = true;
    this.#readLoop();
    await this.write(packets.linkMode());
    await this.write(packets.requestState());
  }

  // Resolves when the port has accepted the bytes. Callers wait for it, so no queue builds up.
  async write(bytes) {
    if (!this.#open) return;
    try {
      await this.#writer.write(bytes);
    } catch {
      this.#lost();
    }
  }

  // Repeats the landing command until the drone reports that it is landing or on the ground.
  async land(timeout = 4000) {
    const sequence = ++this.#sequence;
    const start = Date.now();
    let confirmed = false;
    // A drone that was just told to take off can still report "ready" for a moment,
    // so "on the ground" is trusted only after a second.
    const onState = () => {
      const grounded = !this.airborne && Date.now() - start > 1000;
      confirmed = this.state.flight === Flight.Landing || grounded;
    };
    await this.write(packets.neutral());
    await this.write(packets.land());
    // Only a state that arrives after the first landing command counts.
    this.addEventListener("state", onState);
    try {
      while (this.#open && sequence === this.#sequence) {
        await this.write(packets.requestState());
        await sleep(100);
        if (confirmed || Date.now() - start >= timeout || sequence !== this.#sequence) break;
        await this.write(packets.land());
      }
    } finally {
      this.removeEventListener("state", onState);
    }
    return confirmed;
  }

  // Cuts the motors. Sent several times because a radio packet can get lost.
  async stop() {
    const sequence = ++this.#sequence;
    for (let i = 0; i < 5 && this.#open && sequence === this.#sequence; i++) {
      await this.write(packets.stop());
      await sleep(50);
    }
    await this.write(packets.requestState());
  }

  // Called before a new program starts, so an old sequence cannot interfere with it.
  cancelSequence() { this.#sequence++; }

  async close() {
    if (!this.#open) return;
    this.#open = false;
    await this.#reader?.cancel().catch(() => {});
    await this.#release();
  }

  async #readLoop() {
    const parser = new PacketParser();
    this.#reader = this.#port.readable.getReader();
    try {
      while (true) {
        const { value, done } = await this.#reader.read();
        if (done) break;
        this.dispatchEvent(new CustomEvent("data", { detail: value }));
        for (const packet of parser.push(value)) {
          this.counts = parseCounts(packet) ?? this.counts;
          this.code = parseDroneCode(packet) ?? this.code; // another drone can be paired with the same controller
          const state = parseState(packet);
          if (!state) continue;
          this.state = state;
          this.#heard = performance.now();
          this.dispatchEvent(new Event("state"));
        }
      }
    } catch {
      // The cable was unplugged; handled below.
    }
    this.#lost();
  }

  #lost() {
    if (!this.#open) return;
    this.#open = false;
    this.#release();
    this.dispatchEvent(new Event("lost"));
  }

  async #release() {
    try { this.#reader?.releaseLock(); } catch {}
    try { this.#writer?.releaseLock(); } catch {}
    await this.#port.close().catch(() => {});
  }
}
