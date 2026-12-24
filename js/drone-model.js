// A CoDrone EDU for Three.js, about 17 cm wide, drawn by us from photos. The nose points along +x and up is +y.
// Robolink has agreed to the use of the look. The caller passes the library, so that loading this file does not download it.
const COLORS = { body: 0x2f3945, frame: 0x3b4653, metal: 0xc9ced4, front: 0xe23b3f, rear: 0x262e38, nose: 0x11161c };
const GREY = 0xb4bdc6; // a drone that is not connected
const DOME = [0.93, 0.95, 0.97]; // the dome when its light is off
const ARM = 0.048; // from the centre to a motor, along x and z

// Half of the guard on one side, as [x, z]: from the nose around the front propeller to the waist.
const GUARD = [[0.032, 0.014], [0.058, 0.0135], [0.079, 0.024], [0.086, 0.047], [0.08, 0.071], [0.058, 0.084], [0.031, 0.081], [0.013, 0.068], [0, 0.0635]];
const THICKNESS = 0.0011;

export function createDrone(THREE) {
  const drone = new THREE.Group();
  const add = (geometry, material, x, y, z, parent = drone) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };
  const paints = [];
  const paint = (color, options = {}) => {
    const material = new THREE.MeshStandardMaterial({ color, roughness: 0.55, ...options });
    paints.push([material, color]);
    return material;
  };
  const body = paint(COLORS.body);
  const frame = paint(COLORS.frame);
  const metal = paint(COLORS.metal, { metalness: 0.3, roughness: 0.35 });
  const nose = paint(COLORS.nose);

  // Body: an oval that gets narrower downwards, with a dome that shows the light.
  add(new THREE.CylinderGeometry(0.031, 0.026, 0.02, 48), body, 0, 0.001, 0).scale.x = 1.22;
  const edge = add(new THREE.TorusGeometry(0.0275, 0.0038, 12, 64), body, 0, 0.011, 0);
  edge.rotation.x = Math.PI / 2;
  edge.scale.x = 1.22;
  const light = new THREE.MeshStandardMaterial({ roughness: 0.4 });
  add(new THREE.SphereGeometry(0.0268, 40, 16, 0, 2 * Math.PI, 0, Math.PI / 2), light, 0, 0.0115, 0).scale.set(1.22, 0.36, 1);
  add(new THREE.BoxGeometry(0.018, 0.013, 0.02), body, 0.037, 0.003, 0);
  add(new THREE.BoxGeometry(0.002, 0.006, 0.013), nose, 0.0465, 0.004, 0); // distance sensor
  for (const z of [0.011, -0.011]) add(new THREE.SphereGeometry(0.0042, 16, 12), light, 0.035, -0.0075, z);

  // One guard on each side goes around both propellers.
  const half = GUARD.map(([x, z]) => new THREE.Vector2(x, z));
  const curve = new THREE.SplineCurve([...half, ...half.slice(0, -1).reverse().map((p) => new THREE.Vector2(-p.x, p.y))]);
  const points = curve.getPoints(160);
  const beside = (sign) => points.map((p, i) => {
    const along = points[Math.min(i + 1, points.length - 1)].clone().sub(points[Math.max(i - 1, 0)]).normalize();
    return new THREE.Vector2(p.x - sign * along.y * THICKNESS, p.y + sign * along.x * THICKNESS);
  });
  const outline = new THREE.Shape([...beside(1), ...beside(-1).reverse()]);
  const guard = new THREE.ExtrudeGeometry(outline, { depth: 0.0095, bevelEnabled: false });
  for (const side of [1, -1]) add(guard, frame, 0, side > 0 ? 0.015 : 0.0055, 0).rotation.x = side * Math.PI / 2;

  // A flat bar between two points of the same height.
  const bar = (x1, z1, x2, z2, y, width) => {
    const length = Math.hypot(x2 - x1, z2 - z1);
    add(new THREE.BoxGeometry(length, 0.005, width), frame, (x1 + x2) / 2, y, (z1 + z2) / 2).rotation.y = -Math.atan2(z2 - z1, x2 - x1);
  };
  const propellers = [];
  for (const front of [1, -1]) {
    const blade = paint(front > 0 ? COLORS.front : COLORS.rear); // the front ones are red, as on the real drone
    for (const side of [1, -1]) {
      const [x, z] = [front * ARM, side * ARM];
      bar(front * 0.02, side * 0.02, x, z, 0.006, 0.0065);
      bar(x, z, front * 0.0845, side * 0.054, 0.007, 0.0035);
      bar(x, z, front * 0.046, side * 0.083, 0.007, 0.0035);
      add(new THREE.CylinderGeometry(0.0058, 0.005, 0.024, 20), body, x, -0.004, z);
      add(new THREE.CylinderGeometry(0.0046, 0.0046, 0.018, 20), metal, x + front * 0.0022, -0.004, z + side * 0.0022); // motor
      add(new THREE.SphereGeometry(0.0022, 12, 8), metal, x, -0.0225 + 0.0055, z); // foot

      const propeller = new THREE.Group();
      propeller.position.set(x, 0.0145, z);
      propeller.userData.turns = front * side;
      add(new THREE.CylinderGeometry(0.0026, 0.0032, 0.006, 16), blade, 0, 0, 0, propeller);
      for (const end of [1, -1]) {
        const wing = add(new THREE.SphereGeometry(1, 20, 10), blade, end * 0.016, 0, 0, propeller);
        wing.scale.set(0.0145, 0.0008, 0.0052);
        wing.rotation.x = end * 0.25;
      }
      drone.add(propeller);
      propellers.push(propeller);
    }
  }

  return {
    object: drone,
    setGrey: (grey) => { for (const [material, color] of paints) material.color.set(grey ? GREY : color); },
    // The brighter the light, the less is seen of the white dome itself.
    setLight: (...rgb) => {
      const power = Math.max(...rgb);
      light.color.setRGB(...DOME.map((c) => c * (1 - 0.85 * power)), THREE.SRGBColorSpace);
      light.emissive.setRGB(...rgb, THREE.SRGBColorSpace);
    },
    spin: (seconds) => { for (const p of propellers) p.rotation.y += p.userData.turns * 40 * seconds; },
  };
}
