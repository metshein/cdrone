// Approximate movement of the simulated drone. Knows nothing about packets or drawing.
// Metres, seconds and degrees. x is forward from the start, y left, z up. A positive heading is to the left.
// The speeds, times and takeoff height are chosen, not measured from a real drone.
import { Flight } from "./packet.js";

export const ROOM = { front: 3, back: -2, left: 2.5, right: -2.5, height: 3 };
const RADIUS = 0.09; // of the drone
const TAKEOFF_HEIGHT = 0.8;
const CLIMB_SPEED = 0.55; // during takeoff and landing
const FULL_SPEED = [1, 1.75, 2.5]; // at 100% power for speed levels 1 to 3; the maker gives 2.5 m/s as the maximum
const FULL_THROTTLE = 1;
const FULL_YAW = 300; // degrees per second
const REACTION = 0.25; // how quickly the speed follows the power
const FLIP_TIME = 0.8;
const LOWEST = 0.05; // the throttle does not land the drone
const SENSOR_RANGE = 1.5; // from the maker's documentation
const STEP = 0.01;
const PATH_LIMIT = 5000;

const radians = (degrees) => degrees * Math.PI / 180;
const wrap = (degrees) => ((degrees % 360) + 540) % 360 - 180;
const limit = (value, low, high) => Math.max(low, Math.min(high, value));
const rotate = (x, y, degrees) => {
  const a = radians(degrees);
  return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
};

export class FlightModel {
  path = []; // flown points [x, y, z]
  speedLevel = 1;
  headless = false;
  light = { effect: "hold", interval: 255, color: [255, 255, 255], start: 0 };
  #time = 0;
  #now = null;

  constructor() { this.reset(); }

  // Puts the drone on the floor at the start.
  reset() {
    Object.assign(this, { x: 0, y: 0, z: 0, heading: 0, flight: Flight.Ready });
    this.origin = { x: 0, y: 0, heading: 0 }; // where it last took off
    this.lean = { forward: 0, right: 0 }; // degrees, for drawing
    this.flip = null; // { axis: "forward" or "right", sign, time }
    this.#halt();
    this.clearPath();
  }

  clearPath() { this.path = [[this.x, this.y, this.z]]; }

  #halt() {
    this.velocity = { x: 0, y: 0, z: 0 };
    this.power = { roll: 0, pitch: 0, yaw: 0, throttle: 0 };
    this.move = null; // distance move and turn in progress
  }

  get moving() {
    return this.move !== null || Object.values(this.power).some(Boolean) || Math.hypot(...Object.values(this.velocity)) > 0.05;
  }

  takeOff() {
    if (this.flight !== Flight.Ready || this.z > 0) return;
    this.#halt();
    this.origin = { x: this.x, y: this.y, heading: this.heading };
    this.flight = Flight.TakeOff;
  }

  land() {
    if (this.flight === Flight.Ready || this.flight === Flight.Landing) return;
    this.#halt();
    this.flip = null;
    this.flight = Flight.Landing;
  }

  // Cuts the motors: the drone falls.
  stop() {
    this.flip = null;
    this.power = { roll: 0, pitch: 0, yaw: 0, throttle: 0 };
    this.move = null;
    this.flight = Flight.Ready;
  }

  // Powers from -100 to 100. They stay in force until the next command.
  setPower(roll, pitch, yaw, throttle) {
    if (this.flight !== Flight.Flight) return;
    this.move = null;
    this.power = { roll, pitch, yaw, throttle };
  }

  // Moves and turns relative to the current place and direction.
  moveBy(x, y, z, speed, turn, turnSpeed) {
    if (this.flight !== Flight.Flight) return;
    this.#halt();
    const [dx, dy] = rotate(x, y, this.heading);
    const distance = Math.hypot(x, y, z);
    const left = speed > 0 ? distance : 0;
    const turnLeft = turnSpeed > 0 ? Math.abs(turn) : 0;
    if (!left && !turnLeft) return;
    this.move = { direction: [dx, dy, z].map((v) => v / (distance || 1)), left, speed, turnLeft, turnSpeed, turnSign: Math.sign(turn) };
  }

  startFlip(direction) {
    if (this.flight !== Flight.Flight) return;
    this.#halt();
    const axis = direction === "front" || direction === "back" ? "forward" : "right";
    this.flip = { axis, sign: direction === "front" || direction === "right" ? 1 : -1, time: 0 };
    this.flight = Flight.Flip;
  }

  // Degrees turned in the flip so far.
  get flipAngle() { return this.flip ? this.flip.sign * 360 * Math.min(1, this.flip.time / FLIP_TIME) : 0; }

  setLight(effect, interval, color) { this.light = { effect, interval, color, start: this.#time }; }

  // Current colour of the light, each part from 0 to 1. The speed of the effects is approximate.
  get lightColor() {
    const { effect, interval, color, start } = this.light;
    const ms = (this.#time - start) * 1000;
    const scaled = (brightness) => color.map((c) => c / 255 * brightness);
    if (effect === "hold") return scaled(interval / 255);
    if (effect === "blink") return scaled(Math.floor(ms / interval) % 2 ? 0 : 1);
    if (effect === "double_blink") return scaled([0, 2].includes(Math.floor(ms / interval) % 8) ? 1 : 0);
    if (effect === "dimming") return scaled(0.5 + 0.5 * Math.cos(2 * Math.PI * ms / (interval * 100)));
    if (effect === "fade_in") return scaled(Math.min(1, ms / (interval * 40)));
    if (effect === "fade_out") return scaled(Math.max(0, 1 - ms / (interval * 40)));
    if (effect === "rainbow") return [0, 1, 2].map((i) => 0.5 + 0.5 * Math.cos(2 * Math.PI * (ms / (interval * 100) - i / 3)));
    return [0, 0, 0];
  }

  // Sensors. Position and heading are measured from the last takeoff.
  get relativeHeading() { return wrap(this.heading - this.origin.heading); }
  get position() { return [...rotate(this.x - this.origin.x, this.y - this.origin.y, -this.origin.heading), this.z]; }
  get bottomRange() { return this.z > SENSOR_RANGE ? Infinity : this.z; } // Infinity: nothing in range

  get frontRange() {
    const [dx, dy] = rotate(1, 0, this.heading);
    const toWall = (from, direction, high, low) => (direction > 1e-9 ? (high - from) / direction : direction < -1e-9 ? (low - from) / direction : Infinity);
    const range = Math.min(toWall(this.x, dx, ROOM.front, ROOM.back), toWall(this.y, dy, ROOM.left, ROOM.right)) - RADIUS;
    return range > SENSOR_RANGE ? Infinity : Math.max(0, range);
  }

  // Calculates the movement up to the given time (ms). The result does not depend on how often this is called.
  advance(now) {
    this.#now ??= now;
    while (now - this.#now >= STEP * 1000) {
      if (this.flight === Flight.Ready && this.z === 0) { // nothing moves
        this.#time += (now - this.#now) / 1000;
        this.#now = now;
        return;
      }
      this.#now += STEP * 1000;
      this.#time += STEP;
      this.#step();
    }
  }

  #step() {
    if (this.flight === Flight.TakeOff) {
      this.z += CLIMB_SPEED * STEP;
      if (this.z >= TAKEOFF_HEIGHT) this.flight = Flight.Flight;
    } else if (this.flight === Flight.Landing) {
      this.z -= CLIMB_SPEED * STEP;
    } else if (this.flight === Flight.Flip) {
      this.flip.time += STEP;
      if (this.flip.time >= FLIP_TIME) {
        this.flip = null;
        this.flight = Flight.Flight;
      }
    } else if (this.flight === Flight.Ready) {
      this.velocity.z -= 9.8 * STEP;
      this.#shift(this.velocity.x, this.velocity.y, this.velocity.z);
    } else if (this.move) {
      this.#followMove();
    } else {
      this.#followPower();
    }
    if (this.z <= 0) {
      this.z = 0;
      this.flight = Flight.Ready;
      this.#halt();
    }
    this.#updateLean();
    const last = this.path.at(-1);
    if (Math.hypot(this.x - last[0], this.y - last[1], this.z - last[2]) > 0.02) this.path.push([this.x, this.y, this.z]);
    if (this.path.length > PATH_LIMIT) this.path.shift();
  }

  // The drone stops at the walls and the ceiling.
  #shift(vx, vy, vz) {
    this.x = limit(this.x + vx * STEP, ROOM.back + RADIUS, ROOM.front - RADIUS);
    this.y = limit(this.y + vy * STEP, ROOM.right + RADIUS, ROOM.left - RADIUS);
    this.z = limit(this.z + vz * STEP, this.flight === Flight.Flight ? LOWEST : 0, ROOM.height - RADIUS);
  }

  #followPower() {
    const { roll, pitch, yaw, throttle } = this.power;
    const full = FULL_SPEED[this.speedLevel - 1];
    const [vx, vy] = rotate(pitch / 100 * full, -roll / 100 * full, this.headless ? this.origin.heading : this.heading);
    const follow = (current, wanted) => current + (wanted - current) * STEP / REACTION;
    this.velocity = { x: follow(this.velocity.x, vx), y: follow(this.velocity.y, vy), z: follow(this.velocity.z, throttle / 100 * FULL_THROTTLE) };
    this.#shift(this.velocity.x, this.velocity.y, this.velocity.z);
    this.heading = wrap(this.heading + yaw / 100 * FULL_YAW * STEP);
  }

  #followMove() {
    const m = this.move;
    const speed = Math.min(m.speed, m.left / STEP);
    const turnSpeed = Math.min(m.turnSpeed, m.turnLeft / STEP);
    const [vx, vy, vz] = m.direction.map((d) => d * speed);
    this.velocity = { x: vx, y: vy, z: vz };
    this.#shift(vx, vy, vz);
    this.heading = wrap(this.heading + m.turnSign * turnSpeed * STEP);
    m.left -= speed * STEP;
    m.turnLeft -= turnSpeed * STEP;
    if (m.left < 1e-6 && m.turnLeft < 1e-6) this.#halt();
  }

  #updateLean() {
    const [forward, left] = this.z > 0 ? rotate(this.velocity.x, this.velocity.y, -this.heading) : [0, 0];
    const follow = (current, speed) => current + (limit(speed * 14, -25, 25) - current) * STEP / 0.15;
    this.lean = this.z > 0 ? { forward: follow(this.lean.forward, forward), right: follow(this.lean.right, -left) } : { forward: 0, right: 0 };
  }
}
