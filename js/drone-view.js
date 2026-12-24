// The slowly turning drone on the front page: grey until the drone answers, then in colour.
// Until Three.js has loaded, and where 3D does not work, the box keeps its plain picture.
import { createDrone } from "./drone-model.js";

const FRAME = 33; // ms, at most 30 pictures per second
const TRIAL = 10; // the first pictures show how fast the computer is
const SLOW = 40; // ms per picture; a slower computer gets a still picture

export class DroneView {
  load = () => import("three"); // the tests replace it
  ready = false;
  still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  #box;
  #isBusy;
  #active = false;
  #opening = false;
  #changed = true;

  // Nothing is drawn while isBusy() is true, so that drawing cannot delay the commands of a flying drone.
  constructor(box, isBusy) {
    this.#box = box;
    this.#isBusy = isBusy;
  }

  get active() { return this.#active; }
  set active(value) {
    if (value === this.#active) return;
    this.#active = value;
    this.#changed = true;
  }

  // Never throws: the front page works without the 3D drone too.
  async open() {
    if (this.ready || this.#opening) return;
    this.#opening = true;
    try {
      this.#start(await this.load());
      this.ready = true;
    } catch (error) {
      console.warn("The 3D drone is not shown:", error);
    }
    this.#opening = false;
  }

  #start(THREE) {
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    const canvas = renderer.domElement;
    const picture = [...this.#box.children];
    let lost = false;
    canvas.addEventListener("webglcontextlost", () => {
      lost = true;
      this.ready = false;
      this.#box.replaceChildren(...picture);
    });

    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xffffff, 0x8a97a5, 2.4));
    const sun = new THREE.DirectionalLight(0xffffff, 2);
    sun.position.set(-2, 4, 3);
    scene.add(sun);
    const drone = createDrone(THREE);
    scene.add(drone.object);
    const camera = new THREE.PerspectiveCamera(32, 1, 0.02, 5);
    camera.position.set(0.3, 0.22, 0.3);
    camera.lookAt(0, 0, 0);
    drone.object.rotation.y = 0.5;

    this.#box.replaceChildren(canvas);
    this.#changed = true;
    let width = 0;
    let height = 0;
    let last = performance.now();
    let pictures = 0;
    let spent = 0;
    const draw = () => {
      if (lost) return renderer.dispose();
      requestAnimationFrame(draw);
      const now = performance.now();
      const { clientWidth, clientHeight } = this.#box;
      if (now - last < FRAME - 4 || !clientWidth || !clientHeight || this.#isBusy()) return;
      const resized = clientWidth !== width || clientHeight !== height;
      if (this.still && !this.#changed && !resized) return;
      if (resized) {
        [width, height] = [clientWidth, clientHeight];
        renderer.setSize(width, height);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
      }
      const seconds = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (this.#changed) {
        drone.setGrey(!this.#active);
        drone.setLight(0, this.#active ? 0.7 : 0.5, this.#active ? 1 : 0.5);
        this.#changed = false;
      }
      if (!this.still) {
        drone.object.rotation.y += seconds * 0.4;
        drone.object.position.y = this.#active ? 0.006 * Math.sin(now / 500) : 0;
        if (this.#active) drone.spin(seconds);
      }
      renderer.render(scene, camera);
      if (pictures++ < TRIAL) {
        // The first picture also prepares the graphics card, so it is not counted.
        if (pictures > 1) spent += performance.now() - now;
        if (pictures === TRIAL && spent / (TRIAL - 1) > SLOW) this.still = true;
      }
    };
    draw();
  }
}
