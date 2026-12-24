// Our own simplified quadcopter for Three.js, about 18 cm wide. The nose points along +x and up is +y.
// The caller passes the library, so that loading this file does not download it.
const COLORS = { shell: 0xf4f6f8, dark: 0x27323d, front: 0xf28c28, rear: 0x4a5866 };
const GREY = 0xb4bdc6; // a drone that is not connected
const ARM = 0.06; // from the centre to a motor, along x and z
const GUARD = 0.034;

export function createDrone(THREE) {
  const drone = new THREE.Group();
  const add = (geometry, material, x, y, z, parent = drone) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };
  const paints = [];
  const paint = (color) => {
    const material = new THREE.MeshStandardMaterial({ color, roughness: 0.5 });
    paints.push([material, color]);
    return material;
  };
  const dark = paint(COLORS.dark);

  const body = add(new THREE.SphereGeometry(0.036, 32, 20), paint(COLORS.shell), 0, 0, 0);
  body.scale.set(1.35, 0.55, 0.95);
  add(new THREE.BoxGeometry(0.012, 0.01, 0.03), dark, 0.043, 0, 0); // nose

  const glow = new THREE.MeshBasicMaterial();
  const lamp = add(new THREE.SphereGeometry(0.017, 24, 12, 0, 2 * Math.PI, 0, Math.PI / 2), glow, 0, 0.015, 0);
  lamp.scale.y = 0.7;
  const band = add(new THREE.TorusGeometry(0.0365, 0.0025, 8, 48), glow, 0, 0, 0);
  band.rotation.x = Math.PI / 2;
  band.scale.set(1.35, 0.95, 1);

  const propellers = [];
  for (const x of [ARM, -ARM]) {
    for (const z of [ARM, -ARM]) {
      const arm = add(new THREE.BoxGeometry(ARM * Math.SQRT2, 0.007, 0.01), dark, x / 2, 0, z / 2);
      arm.rotation.y = -Math.atan2(z, x);
      add(new THREE.CylinderGeometry(0.006, 0.006, 0.024, 16), dark, x, 0, z); // motor
      add(new THREE.CylinderGeometry(0.003, 0.004, 0.012, 8), dark, x, -0.018, z); // foot
      const color = paint(x > 0 ? COLORS.front : COLORS.rear); // shows which side is the front
      for (const y of [0, 0.012]) add(new THREE.TorusGeometry(GUARD, 0.0022, 8, 40), color, x, y, z).rotation.x = Math.PI / 2;
      for (let i = 0; i < 4; i++) {
        const angle = Math.PI / 4 + i * Math.PI / 2;
        add(new THREE.BoxGeometry(0.003, 0.013, 0.003), color, x + GUARD * Math.cos(angle), 0.006, z + GUARD * Math.sin(angle));
      }
      const propeller = new THREE.Group();
      propeller.position.set(x, 0.013, z);
      propeller.userData.turns = x * z > 0 ? 1 : -1;
      add(new THREE.BoxGeometry(0.058, 0.0015, 0.007), color, 0, 0, 0, propeller);
      drone.add(propeller);
      propellers.push(propeller);
    }
  }

  return {
    object: drone,
    setGrey: (grey) => { for (const [material, color] of paints) material.color.set(grey ? GREY : color); },
    setLight: (r, g, b) => glow.color.setRGB(0.08 + 0.92 * r, 0.08 + 0.92 * g, 0.08 + 0.92 * b, THREE.SRGBColorSpace),
    spin: (seconds) => { for (const p of propellers) p.rotation.y += p.userData.turns * 40 * seconds; },
  };
}
