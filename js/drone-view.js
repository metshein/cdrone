// The drone on the front page. It stands grey on its landing pad and takes off in colour when the real drone answers.
// Until Three.js has loaded, and where 3D does not work, a plain picture is shown in its place.
import { Callout } from "./callout.js";
import { createDrone } from "./drone-model.js";

const FRAME = 33; // ms, at most 30 pictures per second
const TRIAL = 10; // the first pictures show how fast the computer is
const SLOW = 40; // ms per picture; a slower computer gets a still picture
const VIEW = 0.27; // metres that fit into the place of the drone
const DISTANCE = 1; // from the camera to the drone
const HOVER = 0.07; // height above the pad

export class DroneView {
  load = () => import("three"); // the tests replace it
  ready = false;
  still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  #box;
  #place;
  #isBusy;
  #active = false;
  #opening = false;
  #changed = true;
  #turned = 0; // with the mouse, since the last picture

  // The floor fills the box and the drone is drawn at the place, which is an element above the box.
  // Nothing is drawn while isBusy() is true, so that drawing cannot delay the commands of a flying drone.
  constructor(box, place, isBusy) {
    this.#box = box;
    this.#place = place;
    this.#isBusy = isBusy;
    place.addEventListener("pointermove", (e) => {
      if (!e.buttons) return;
      this.#turned += e.movementX * 0.01;
      this.#changed = true;
    });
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
    const picture = this.#place.firstElementChild;
    const callout = new Callout(this.#place, performance.now());
    let lost = false;
    canvas.addEventListener("webglcontextlost", () => {
      lost = true;
      this.ready = false;
      canvas.remove();
      callout.remove();
      picture.style.display = "";
    });

    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xffffff, 0x6f8fb5, 2.4));
    const sun = new THREE.DirectionalLight(0xffffff, 2);
    sun.position.set(-2, 4, 3);
    scene.add(sun);
    const shadow = addFloor(THREE, scene);
    const drone = createDrone(THREE);
    drone.object.rotation.y = -0.9; // the red front towards the viewer
    scene.add(drone.object);
    const camera = new THREE.PerspectiveCamera(30, 1, 0.02, 20);
    camera.position.set(0, 0.5, 0.87).setLength(DISTANCE);
    camera.lookAt(0, 0.03, 0);

    this.#box.replaceChildren(canvas);
    picture.style.display = "none";
    this.#changed = true;
    let layout = "";
    let height = 0;
    let last = performance.now();
    let pictures = 0;
    let spent = 0;
    let place;
    let box;
    const project = (point) => {
      const spot = drone.object.localToWorld(new THREE.Vector3(...point));
      const near = spot.z > -0.015;
      spot.project(camera);
      return { x: (spot.x + 1) / 2 * box.width + box.left - place.left, y: (1 - spot.y) / 2 * box.height + box.top - place.top, near };
    };
    const draw = () => {
      if (lost) return renderer.dispose();
      requestAnimationFrame(draw);
      const now = performance.now();
      if (now - last < FRAME - 4 || !this.#box.clientWidth || this.#isBusy()) return;
      box = this.#box.getBoundingClientRect();
      place = this.#place.getBoundingClientRect();
      const x = place.left + place.width / 2 - box.left;
      const y = place.top + place.height / 2 - box.top;
      const size = Math.min(place.height, place.width);
      const newLayout = [box.width, box.height, x, y, size].map(Math.round).join();
      if (pictures && callout.update(now, project)) this.#changed = true;
      if (this.still && !this.#changed && newLayout === layout) return;
      if (newLayout !== layout) {
        layout = newLayout;
        renderer.setSize(box.width, box.height);
        camera.fov = 2 * Math.atan((VIEW * box.height) / size / 2 / DISTANCE) * 180 / Math.PI;
        camera.aspect = box.width / box.height;
        camera.setViewOffset(box.width, box.height, box.width / 2 - x, box.height / 2 - y, box.width, box.height);
      }
      const seconds = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (this.#changed) {
        drone.setGrey(!this.#active);
        drone.setLight(...(this.#active ? [0, 0.75, 1] : [0, 0, 0]));
        this.#changed = false;
      }
      const goal = this.#active ? HOVER : 0;
      drone.object.rotation.y += this.#turned;
      this.#turned = 0;
      if (this.still) {
        height = goal;
      } else {
        height += (goal - height) * Math.min(1, seconds * 2.5);
        drone.object.rotation.y += seconds * 0.25;
        if (this.#active) drone.spin(seconds);
      }
      const sway = this.#active && !this.still ? 0.005 * Math.sin(now / 500) : 0;
      drone.object.position.y = 0.019 + height + sway; // the feet are 1.9 cm below the centre
      shadow.scale.setScalar(1 + height * 3);
      shadow.material.opacity = 0.34 - height * 2;
      renderer.render(scene, camera);
      callout.draw(project);
      if (pictures++ < TRIAL) {
        // The first picture also prepares the graphics card, so it is not counted.
        if (pictures > 1) spent += performance.now() - now;
        if (pictures === TRIAL && spent / (TRIAL - 1) > SLOW) this.still = true;
      }
    };
    draw();
  }
}

// The landing pad. Returns the shadow of the drone.
function addFloor(THREE, scene) {
  const flat = (geometry, color, opacity, y) => {
    const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color, opacity, transparent: true, depthWrite: false }));
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = y;
    scene.add(mesh);
    return mesh;
  };
  flat(new THREE.CircleGeometry(0.125, 64), 0x0f3f75, 0.55, 0.001);
  flat(new THREE.RingGeometry(0.125, 0.13, 96), 0xffffff, 0.95, 0.002);
  flat(new THREE.RingGeometry(0.18, 0.183, 128), 0xffffff, 0.3, 0);
  return flat(new THREE.CircleGeometry(0.085, 48), 0x061d38, 0.34, 0.003);
}
