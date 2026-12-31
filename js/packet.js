// CoDrone EDU packet format: building and parsing.
// Packet: 0A 55 | type, length, from, to | data | CRC16 (little endian).

export const Type = { Request: 0x04, Address: 0x06, Control: 0x10, Command: 0x11, LightMode: 0x21, LightDefault: 0x23, State: 0x40, Position: 0x42, Altitude: 0x43, Motion: 0x44, Range: 0x45, Count: 0x50 };
export const Device = { Drone: 0x10, Controller: 0x20, Base: 0x70 };
export const Flight = { Ready: 0x10, Start: 0x11, TakeOff: 0x12, Flight: 0x13, Landing: 0x14, Flip: 0x15, Stop: 0x20 };

export function crc16(bytes) {
  let crc = 0;
  for (const byte of bytes) {
    crc ^= byte << 8;
    for (let i = 0; i < 8; i++) crc = (crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1) & 0xffff;
  }
  return crc;
}

export function buildPacket(type, from, to, data) {
  const body = [type, data.length, from, to, ...data];
  const crc = crc16(body);
  return new Uint8Array([0x0a, 0x55, ...body, crc & 0xff, crc >> 8]);
}

const command = (to, kind, option) => buildPacket(Type.Command, Device.Base, to, [kind, option]);

export const packets = {
  stop: () => command(Device.Drone, 0x01, 0),
  takeOff: () => command(Device.Drone, 0x07, 0x11),
  land: () => command(Device.Drone, 0x07, 0x12),
  linkMode: () => command(Device.Controller, 0x0a, 0x80),
  neutral: () => buildPacket(Type.Control, Device.Base, Device.Drone, [0, 0, 0, 0]),
  requestState: () => buildPacket(Type.Request, Device.Base, Device.Drone, [Type.State]),
  requestAddress: () => buildPacket(Type.Request, Device.Base, Device.Drone, [Type.Address]),
  requestCounts: () => buildPacket(Type.Request, Device.Base, Device.Drone, [Type.Count]),
};

// Collects bytes that may arrive in any chunk size and returns complete, valid packets.
export class PacketParser {
  #buffer = [];

  push(bytes) {
    const found = [];
    for (const byte of bytes) this.#buffer.push(byte);
    const b = this.#buffer;
    let i = 0;
    while (b.length - i >= 2) {
      if (b[i] !== 0x0a || b[i + 1] !== 0x55) { i++; continue; }
      if (b.length - i < 6) break;
      const end = i + 6 + b[i + 3] + 2;
      if (b.length < end) break;
      const body = b.slice(i + 2, end - 2);
      if (crc16(body) === (b[end - 2] | (b[end - 1] << 8))) {
        found.push({ type: body[0], from: body[2], to: body[3], data: body.slice(4) });
        i = end;
      } else {
        i++;
      }
    }
    b.splice(0, i);
    return found;
  }
}

// State data: system, flight, control mode, movement, headless, speed, orientation, battery.
export function parseState(packet) {
  if (packet.type !== Type.State || packet.data.length !== 8) return null;
  return { flight: packet.data[1], battery: packet.data[7] };
}

// Count data: time switched on and flight time (seconds, uint32), takeoffs, landings, accidents (uint16).
export function parseCounts(packet) {
  if (packet.type !== Type.Count || packet.data.length !== 14) return null;
  const view = new DataView(Uint8Array.from(packet.data).buffer);
  const [takeoffs, landings, accidents] = [8, 10, 12].map((i) => view.getUint16(i, true));
  return { flightTime: view.getUint32(4, true), takeoffs, landings, accidents };
}

// A short code such as "3FA9" made from the whole address of the drone, because any part of it may be the same on
// other drones. Two drones can still get the same code (1 in 65536), so never use it to identify a drone in a database.
export function parseDroneCode(packet) {
  if (packet.type !== Type.Address || packet.from !== Device.Drone || !packet.data.some(Boolean)) return null;
  return crc16(packet.data).toString(16).toUpperCase().padStart(4, "0");
}

export const isAirborne = (flight) => flight >= Flight.Start && flight <= 0x17;
