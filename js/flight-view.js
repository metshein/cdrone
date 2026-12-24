// Draws the simulated flight in 3D. Three.js (MIT) is downloaded when the view is first shown;
// its addresses and checksums are in the import map of index.html.
import { createDrone } from "./drone-model.js";
import { ROOM } from "./flight-model.js";
import { Flight } from "./packet.js";

const FRAME = 33; // ms, at most 30 pictures per second
const PATH_POINTS = 5001;
const LEAN = Math.PI / 180;

const loadLibrary = async () => {
  const [THREE, { OrbitControls }] = await Promise.all([import("three"), import("three/addons/controls/OrbitControls.js")]);
  return { THREE, OrbitControls };
};

export class FlightView {
  load = loadLibrary; // the tests replace it
  ready = false;
  frames = 0;
  #box;
  #status;
  #model;
  #opening = false;

  constructor(box, status, model) {
    this.#box = box;
    this.#status = status;
    this.#model = model;
  }

  // Never throws: programs must run without the 3D view too.
  async open() {
    if (this.ready || this.#opening) return;
    this.#opening = true;
    this.#say("3D-vaade laadib...");
    try {
      this.#start(await this.load());
      this.ready = true;
      this.#say("");
    } catch (error) {
      this.#fail(error);
    }
    this.#opening = false;
  }

  #say(text) {
    this.#status.textContent = text;
    this.#status.hidden = !text;
  }

  #fail(error) {
    this.ready = false;
    this.#box.replaceChildren();
    this.#say(`3D-vaadet ei saanud avada, aga programmid töötavad ikka. (${error.message})`);
  }

  #start({ THREE, OrbitControls }) {
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    const canvas = renderer.domElement;
    canvas.addEventListener("webglcontextlost", () => this.#fail(new Error("graafika katkes")));

    // The room uses x forward, y left, z up. In Three.js up is y.
    const place = (object, x, y, z) => object.position.set(x, z, -y);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xdfe7ee);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x8a97a5, 2.2));
    const sun = new THREE.DirectionalLight(0xffffff, 1.8);
    sun.position.set(-2, 4, 3);
    scene.add(sun);
    addRoom(THREE, scene, place);

    const drone = createDrone(THREE);
    drone.object.rotation.order = "YZX";
    scene.add(drone.object);
    const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.1, 32), new THREE.MeshBasicMaterial({ color: 0, transparent: true, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2;
    scene.add(shadow);

    const points = new THREE.BufferAttribute(new Float32Array(PATH_POINTS * 3), 3);
    const path = new THREE.Line(new THREE.BufferGeometry().setAttribute("position", points), new THREE.LineBasicMaterial({ color: 0xc0271d }));
    path.frustumCulled = false;
    scene.add(path);

    const camera = new THREE.PerspectiveCamera(50, 1, 0.02, 30);
    camera.position.set(-0.8, 0.5, 0.4);
    const controls = new OrbitControls(camera, canvas);
    Object.assign(controls, { enablePan: false, minDistance: 0.3, maxDistance: 6, maxPolarAngle: Math.PI / 2 - 0.03 });

    const update = (seconds) => {
      const model = this.#model;
      const { object } = drone;
      place(object, model.x, model.y, model.z + 0.025); // the feet are on the floor
      const flip = model.flip ? { [model.flip.axis]: model.flipAngle } : {};
      object.rotation.y = model.heading * LEAN;
      object.rotation.z = -(model.lean.forward + (flip.forward ?? 0)) * LEAN;
      object.rotation.x = (model.lean.right + (flip.right ?? 0)) * LEAN;
      if (model.flight !== Flight.Ready) drone.spin(seconds);
      drone.setLight(...model.lightColor);

      place(shadow, model.x, model.y, 0.004);
      shadow.scale.setScalar(1 + model.z * 0.4);
      shadow.material.opacity = 0.45 / (1 + model.z);

      [...model.path, [model.x, model.y, model.z]].forEach(([x, y, z], i) => points.setXYZ(i, x, z + 0.025, -y));
      path.geometry.setDrawRange(0, model.path.length + 1);
      points.needsUpdate = true;

      // The camera follows the drone and keeps the direction chosen with the mouse.
      camera.position.add(object.position).sub(controls.target);
      controls.target.copy(object.position);
      controls.update();
    };

    this.#box.replaceChildren(canvas);
    let next = 0;
    let last = performance.now();
    const draw = () => {
      if (canvas.parentNode !== this.#box) return renderer.dispose(); // the view has failed
      requestAnimationFrame(draw);
      const now = performance.now();
      const { clientWidth: width, clientHeight: height } = this.#box;
      if (now < next || !width || !height) return;
      try {
        const ratio = renderer.getPixelRatio();
        if (canvas.width !== Math.floor(width * ratio) || canvas.height !== Math.floor(height * ratio)) {
          renderer.setSize(width, height);
          camera.aspect = width / height;
          camera.updateProjectionMatrix();
        }
        this.#model.advance(now);
        update(Math.min(0.1, (now - last) / 1000));
        renderer.render(scene, camera);
      } catch (error) {
        return this.#fail(error);
      }
      last = now;
      this.frames++;
      // On a slow computer most of the time is left for the serial port and the buttons.
      const end = performance.now();
      next = end + Math.max(FRAME - (end - now), 3 * (end - now)) - 4;
    };
    draw();
  }
}

// Floor with a 50 cm grid and walls that are visible only from the inside.
function addRoom(THREE, scene, place) {
  const { front, back, left, right, height } = ROOM;
  const lines = [];
  for (let x = back; x <= front; x += 0.5) lines.push(x, 0, -left, x, 0, -right);
  for (let y = right; y <= left; y += 0.5) lines.push(back, 0, -y, front, 0, -y);
  const grid = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(lines, 3)),
    new THREE.LineBasicMaterial({ color: 0x9aa8b6 }));
  grid.position.y = 0.002;
  scene.add(grid);

  const wall = (color) => new THREE.MeshLambertMaterial({ color, side: THREE.BackSide });
  const side = wall(0xd3dde6);
  // Faces of the box: +x (front), -x, up, down, +z, -z.
  const room = new THREE.Mesh(new THREE.BoxGeometry(front - back, height, left - right), [wall(0xb9cfe4), side, wall(0xe8eef3), wall(0xf3f5f7), side, side]);
  place(room, (front + back) / 2, (left + right) / 2, height / 2);
  scene.add(room);

  const start = new THREE.Mesh(new THREE.RingGeometry(0.14, 0.16, 48), new THREE.MeshBasicMaterial({ color: 0x1d6b45 }));
  start.rotation.x = -Math.PI / 2;
  place(start, 0, 0, 0.003);
  scene.add(start);
}
