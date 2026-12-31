// Movement of the simulated drone, and the packets that control it and report it.
import test from "node:test";
import assert from "node:assert/strict";
import { FlightModel, ROOM } from "../js/flight-model.js";
import { SimulatedPort } from "../js/simulator.js";
import { buildPacket, Device, Flight, PacketParser, Type } from "../js/packet.js";

const near = (actual, expected, tolerance = 0.02) => assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not close to ${expected}`);

// A drone whose time is moved by hand, in seconds.
function drone({ airborne = true } = {}) {
  const model = new FlightModel();
  let now = 0;
  model.advance(now);
  const wait = (seconds) => model.advance(now += seconds * 1000);
  if (airborne) {
    model.takeOff();
    wait(2);
  }
  return { model, wait };
}

test("takes off, hovers and lands", () => {
  const { model, wait } = drone({ airborne: false });
  model.takeOff();
  wait(0.5);
  assert.equal(model.flight, Flight.TakeOff);
  wait(1.5);
  assert.equal(model.flight, Flight.Flight);
  near(model.z, 0.8);
  assert.equal(model.moving, false);
  model.land();
  wait(0.5);
  assert.equal(model.flight, Flight.Landing);
  wait(1.5);
  assert.deepEqual([model.flight, model.z], [Flight.Ready, 0]);
});

test("does not move on the ground", () => {
  const { model, wait } = drone({ airborne: false });
  model.setPower(50, 50, 50, 50);
  model.moveBy(1, 0, 0, 1, 0, 0);
  model.startFlip("back");
  wait(2);
  assert.deepEqual([model.x, model.y, model.z, model.heading, model.flight], [0, 0, 0, 0, Flight.Ready]);
});

test("stop makes the drone fall, and it can take off again only from the floor", () => {
  const { model, wait } = drone();
  model.stop();
  assert.equal(model.flight, Flight.Ready);
  wait(0.1);
  model.takeOff();
  assert.equal(model.flight, Flight.Ready);
  assert.ok(model.z > 0);
  wait(0.5);
  assert.equal(model.z, 0);
  model.takeOff();
  assert.equal(model.flight, Flight.TakeOff);
});

test("power moves the drone in the right directions until the next command", () => {
  for (const [power, axis, sign] of [[[0, 50, 0, 0], "x", 1], [[50, 0, 0, 0], "y", -1], [[0, 0, 0, 50], "z", 1], [[0, 0, 0, -50], "z", -1], [[0, 0, 20, 0], "heading", 1]]) {
    const { model, wait } = drone();
    const before = model[axis];
    model.setPower(...power);
    wait(1);
    assert.ok(sign * (model[axis] - before) > 0.25, `${power} moved ${axis} by ${model[axis] - before}`);
    assert.equal(model.moving, true);
    model.setPower(0, 0, 0, 0);
    wait(2);
    const rest = model[axis];
    wait(1);
    near(model[axis], rest, 0.001);
  }
});

test("a higher speed level is faster", () => {
  const distance = (level) => {
    const { model, wait } = drone();
    model.speedLevel = level;
    model.setPower(0, 30, 0, 0);
    wait(1);
    return model.x;
  };
  assert.ok(distance(3) > distance(2) && distance(2) > distance(1));
});

test("distance moves follow the nose and end at the exact place", () => {
  const { model, wait } = drone();
  model.moveBy(0.5, 0, 0, 0.5, 90, 90);
  wait(0.5);
  near(model.x, 0.25);
  assert.equal(model.moving, true);
  wait(1);
  near(model.x, 0.5, 0.001);
  near(model.heading, 90, 0.001);
  assert.equal(model.moving, false);
  model.moveBy(0.4, 0.2, 0.3, 1, 0, 0); // facing left: forward is y, left is backward
  wait(2);
  near(model.x, 0.3, 0.001);
  near(model.y, 0.4, 0.001);
  near(model.z, 1.1);
});

test("headless control ignores the direction of the nose", () => {
  const { model, wait } = drone();
  model.moveBy(0, 0, 0, 0, 90, 90);
  wait(1.5);
  model.headless = true;
  model.setPower(0, 50, 0, 0);
  wait(1);
  assert.ok(model.x > 0.25);
  near(model.y, 0, 0.001);
});

test("a flip turns the drone once around and ends in a hover", () => {
  for (const [direction, axis, sign] of [["front", "forward", 1], ["back", "forward", -1], ["left", "right", -1], ["right", "right", 1]]) {
    const { model, wait } = drone();
    model.startFlip(direction);
    wait(0.4);
    assert.equal(model.flight, Flight.Flip);
    assert.equal(model.flip.axis, axis);
    near(model.flipAngle, sign * 180, 5);
    wait(0.5);
    assert.deepEqual([model.flight, model.flipAngle], [Flight.Flight, 0]);
  }
});

test("position and heading are measured from the last takeoff", () => {
  const { model, wait } = drone();
  model.moveBy(0.5, 0, 0, 1, 90, 180);
  wait(1);
  model.land();
  wait(3);
  near(model.position[0], 0.5);
  near(model.relativeHeading, 90);
  model.takeOff();
  wait(2);
  near(model.relativeHeading, 0);
  model.moveBy(0.3, 0.1, 0, 1, 0, 0);
  wait(1);
  near(model.position[0], 0.3);
  near(model.position[1], 0.1);
  near(model.y, 0.3);
});

test("range sensors follow the position and see up to 1.5 m", () => {
  const { model, wait } = drone();
  assert.equal(model.frontRange, Infinity);
  near(model.bottomRange, 0.8);
  model.moveBy(2, 0, 0, 2, 0, 0);
  wait(1.5);
  near(model.frontRange, ROOM.front - 2 - 0.09);
  model.moveBy(0, 0, 1, 1, 180, 180);
  wait(2);
  assert.equal(model.bottomRange, Infinity);
  assert.equal(model.frontRange, Infinity); // the back wall is far
});

test("the drone stays inside the room", () => {
  const { model, wait } = drone();
  model.moveBy(10, 10, 10, 5, 0, 0);
  wait(5);
  assert.ok(model.x < ROOM.front && model.y < ROOM.left && model.z < ROOM.height);
  assert.equal(model.frontRange, 0);
  assert.equal(model.moving, false);
});

test("the path is the same no matter how often the time is moved, and reset clears it", () => {
  const fly = (step) => {
    const { model, wait } = drone();
    model.setPower(20, 40, 10, 0);
    for (let i = 0; i < 2 / step; i++) wait(step);
    return model;
  };
  const model = fly(2);
  const often = fly(0.25);
  near(model.x, often.x, 1e-9);
  assert.equal(model.path.length, often.path.length);
  assert.ok(model.path.length > 30);
  model.reset();
  assert.deepEqual([model.path, model.flight, model.x], [[[0, 0, 0]], Flight.Ready, 0]);
});

test("light effects", () => {
  const { model, wait } = drone({ airborne: false });
  model.setLight("hold", 51, [255, 0, 255]);
  assert.deepEqual(model.lightColor, [0.2, 0, 0.2]);
  model.setLight("blink", 100, [0, 255, 0]);
  assert.deepEqual(model.lightColor, [0, 1, 0]);
  wait(0.15);
  assert.deepEqual(model.lightColor, [0, 0, 0]);
  model.setLight("fade_in", 25, [255, 0, 0]);
  wait(0.5);
  near(model.lightColor[0], 0.5);
  model.setLight("rainbow", 30, [0, 0, 0]);
  assert.ok(Math.max(...model.lightColor) > 0.9);
});

test("the simulated controller understands and sends the packets of the library", async () => {
  const port = new SimulatedPort();
  const { model } = port;
  await port.open();
  const reader = port.readable.getReader();
  const writer = port.writable.getWriter();
  const send = (type, data, to = Device.Drone) => writer.write(buildPacket(type, Device.Base, to, data));
  const ask = async (type) => {
    await send(Type.Request, [type]);
    const [packet] = new PacketParser().push((await reader.read()).value);
    assert.equal(packet.type, type);
    return new DataView(Uint8Array.from(packet.data).buffer);
  };
  const distance = (x, y, z, speed, turn, turnSpeed) => { // struct.pack("<ffffhh", ...)
    const view = new DataView(new ArrayBuffer(20));
    [x, y, z, speed].forEach((v, i) => view.setFloat32(i * 4, v, true));
    [turn, turnSpeed].forEach((v, i) => view.setInt16(16 + i * 2, v, true));
    return [...new Uint8Array(view.buffer)];
  };
  Object.assign(model, { flight: Flight.Flight, z: 0.8, x: 2, y: 0.5, heading: 30 });

  assert.equal((await ask(Type.Range)).getInt16(10, true), 800);
  near((await ask(Type.Range)).getInt16(2, true), (1 / Math.cos(Math.PI / 6) - 0.09) * 1000, 1);
  assert.equal((await ask(Type.Motion)).getInt16(16, true), 30);
  const position = await ask(Type.Position);
  assert.deepEqual([position.getFloat32(0, true), position.getFloat32(4, true)], [2, 0.5]);
  near(position.getFloat32(8, true), 0.8, 0.001);
  assert.equal((await ask(Type.State)).getUint8(3), 2);

  await send(Type.Control, [10, 0xec, 0, 0]);
  assert.deepEqual(model.power, { roll: 10, pitch: -20, yaw: 0, throttle: 0 });
  await send(Type.Control, distance(-1, 0, 0, 0.5, -90, 45));
  assert.deepEqual([model.move.left, model.move.speed, model.move.turnLeft, model.move.turnSpeed, model.move.turnSign], [1, 0.5, 90, 45, -1]);
  assert.equal((await ask(Type.State)).getUint8(3), 3);
  const { move } = model;
  await send(Type.Control, distance(-1, 0, 0, 0.5, -90, 45)); // the library repeats it
  assert.equal(model.move, move);

  await send(Type.LightDefault, [0x22, 200, 0, 1, 2, 3]);
  assert.deepEqual([model.light.effect, model.light.interval, model.light.color], ["hold", 200, [1, 2, 3]]);
  await send(Type.LightDefault, [0x23, 0xe8, 3, 4, 5, 6]);
  assert.deepEqual([model.light.effect, model.light.interval], ["blink", 1000]);
  await send(Type.LightDefault, [0x22, 200, 0, 9, 9, 9], Device.Controller);
  assert.deepEqual(model.light.color, [4, 5, 6]);
  await send(Type.Command, [0x04, 3]);
  await send(Type.Command, [0x03, 1]);
  assert.deepEqual([model.speedLevel, model.headless], [3, true]);
  await send(Type.Command, [0x07, 0x16]);
  assert.deepEqual([model.flight, model.flip.axis, model.flip.sign], [Flight.Flip, "right", -1]);
  await send(Type.Command, [0x07, 0x12]);
  assert.equal(model.flight, Flight.Landing);
});
