// Packet tests. The expected bytes were produced by codrone-edu 2.11 itself.
import test from "node:test";
import assert from "node:assert/strict";
import { packets, buildPacket, PacketParser, parseCounts, parseState } from "../js/packet.js";

const hex = (bytes) => Buffer.from(bytes).toString("hex");

test("packets match the original library", () => {
  assert.equal(hex(packets.takeOff()), "0a55110270100711" + "3681");
  assert.equal(hex(packets.land()), "0a55110270100712" + "55b1");
  assert.equal(hex(packets.neutral()), "0a551004701000000000" + "b4bd");
});

test("parser handles split chunks, noise and broken packets", () => {
  const state = buildPacket(0x40, 0x10, 0x70, [0x12, 0x13, 0x11, 2, 2, 2, 1, 55]);
  const broken = state.slice();
  broken[8] ^= 0xff;
  const parser = new PacketParser();
  const found = [];
  for (const byte of [0x0a, 1, 2, ...broken, ...state, ...state]) found.push(...parser.push([byte]));
  assert.equal(found.length, 2);
  assert.deepEqual(parseState(found[0]), { flight: 0x13, battery: 55 });
});

test("the counts of the drone are read in the order of the library", () => {
  // struct.pack("<IIHHH", 3600, 754, 12, 11, 1), the format of Count in protocol.py
  const data = [...Buffer.from("100e0000f20200000c000b000100", "hex")];
  assert.deepEqual(parseCounts({ type: 0x50, data }), { flightTime: 754, takeoffs: 12, landings: 11, accidents: 1 });
  assert.equal(parseCounts({ type: 0x50, data: data.slice(1) }), null);
});
