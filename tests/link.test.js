// Controller link tests against the simulated controller.
import test from "node:test";
import assert from "node:assert/strict";
import { ControllerLink } from "../js/link.js";
import { SimulatedPort } from "../js/simulator.js";
import { packets, Flight } from "../js/packet.js";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const hover = (model) => Object.assign(model, { flight: Flight.Flight, z: 0.8 });

async function connect() {
  const port = new SimulatedPort();
  const link = new ControllerLink(port);
  await link.open();
  await sleep(10);
  return { port, link };
}

test("open sets link mode and reads the battery", async () => {
  const { port, link } = await connect();
  assert.deepEqual(port.commands, [[0x0a, 0x80]]);
  assert.equal(link.state.battery, 87);
  await link.close();
  assert.equal(link.connected, false);
});

test("the drone counts as switched off when it stops answering", async () => {
  const { port, link } = await connect();
  assert.equal(link.answering, true);
  await link.write(packets.requestCounts());
  await sleep(10);
  assert.deepEqual(link.counts, port.counts);
  const { now } = performance;
  performance.now = () => now.call(performance) + 6000;
  try { assert.equal(link.answering, false); } finally { performance.now = now; }
  await link.close();
});

test("land repeats until the drone reports landing", async () => {
  const { port, link } = await connect();
  hover(port.model);
  assert.equal(await link.land(), true);
  assert.equal(port.flight, Flight.Landing);
  await link.close();
});

test("land is not fooled by a drone that has not left the ground yet", async () => {
  const { port, link } = await connect();
  const landing = link.land();
  await sleep(300);
  hover(port.model); // the earlier takeoff command takes effect late
  assert.equal(await landing, true);
  assert.equal(port.flight, Flight.Landing);
  await link.close();
});

test("stop cancels a landing in progress", async () => {
  const { port, link } = await connect();
  hover(port.model);
  port.battery = 0;
  const landing = link.land();
  await link.stop();
  await landing;
  await sleep(300);
  assert.equal(port.flight, Flight.Ready);
  assert.deepEqual(port.commands.at(-1), [0x01, 0]);
  await link.close();
});

test("unplugging the cable reports a lost connection and later writes do nothing", async () => {
  const { port, link } = await connect();
  let lost = 0;
  link.addEventListener("lost", () => lost++);
  port.unplug();
  await sleep(10);
  assert.equal(lost, 1);
  assert.equal(link.connected, false);
  await link.write(packets.land());
  assert.equal(await link.land(200), false);
});
