import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { bodyGeometry, cabinGeometry, type BodyStyle } from './carShapes';

const glass = new THREE.MeshPhysicalMaterial({
  color: 0x0c1118,
  metalness: 0.2,
  roughness: 0.05,
  clearcoat: 1,
});
const rubber = new THREE.MeshStandardMaterial({
  color: 0x141414,
  roughness: 0.9,
});
const alloy = new THREE.MeshStandardMaterial({
  color: 0xb9bdc4,
  metalness: 1,
  roughness: 0.3,
});
const blackTrim = new THREE.MeshStandardMaterial({
  color: 0x0b0b0c,
  roughness: 0.6,
});
const plate = new THREE.MeshStandardMaterial({
  color: 0xf1f1ec,
  roughness: 0.5,
});
const tailLight = new THREE.MeshStandardMaterial({
  color: 0x400000,
  emissive: 0xff1a0d,
  emissiveIntensity: 2.2,
});
const headLight = new THREE.MeshStandardMaterial({
  color: 0x777777,
  emissive: 0xfff1d6,
  emissiveIntensity: 1.6,
});

const geometryCache = new Map<
  string,
  { body: THREE.BufferGeometry; cabin: THREE.BufferGeometry }
>();

function shapesFor(style: BodyStyle) {
  const cached = geometryCache.get(style.name);
  if (cached) return cached;
  const shapes = { body: bodyGeometry(style), cabin: cabinGeometry(style) };
  geometryCache.set(style.name, shapes);
  return shapes;
}

function part(
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  x: number,
  y: number,
  z: number,
) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  return mesh;
}

function rounded(w: number, h: number, d: number, radius: number) {
  return new RoundedBoxGeometry(w, h, d, 2, radius);
}

function addWheels(car: THREE.Group, style: BodyStyle) {
  const radius = style.wheelRadius;
  const tyre = new THREE.CylinderGeometry(radius, radius, 0.24, 24).rotateZ(Math.PI / 2);
  const rim = new THREE.CylinderGeometry(radius * 0.62, radius * 0.62, 0.25, 10).rotateZ(
    Math.PI / 2,
  );
  const wheels: THREE.Group[] = [];
  [-1, 1].forEach((end) => {
    [-1, 1].forEach((side) => {
      const wheel = new THREE.Group();
      wheel.add(new THREE.Mesh(tyre, rubber), new THREE.Mesh(rim, alloy));
      wheel.position.set(side * (style.width / 2 - 0.14), radius, (end * style.wheelBase) / 2);
      car.add(wheel);
      wheels.push(wheel);
    });
  });
  return wheels;
}

function addLights(car: THREE.Group, style: BodyStyle) {
  const half = style.length / 2;
  const lamp = rounded(0.42, 0.13, 0.08, 0.03);
  [-1, 1].forEach((side) => {
    const x = side * (style.width / 2 - 0.3);
    car.add(part(lamp, tailLight, x, style.body[0][1] - 0.05, -half + 0.02));
    car.add(part(lamp, headLight, x, style.body.at(-1)?.[1] ?? 0.6, half - 0.06));
    const mirrorY = style.cabin[0][1] + 0.08;
    const mirrorZ = style.cabin.at(-1)?.[0] ?? 0.8;
    const mirror = rounded(0.1, 0.09, 0.17, 0.03);
    car.add(part(mirror, blackTrim, side * (style.width / 2 + 0.02), mirrorY, mirrorZ - 0.2));
  });
  car.add(part(rounded(0.52, 0.12, 0.03, 0.01), plate, 0, 0.55, -half - 0.02));
  car.add(part(rounded(style.width - 0.1, 0.16, 0.12, 0.05), blackTrim, 0, 0.36, -half + 0.05));
  car.add(part(rounded(style.width * 0.5, 0.16, 0.05, 0.03), blackTrim, 0, 0.5, half - 0.01));
}

// Black strips along the bottom of the side windows, as on real cars.
function addWindowTrim(car: THREE.Group, style: BodyStyle) {
  const rear = style.cabin[0];
  const front = style.cabin.at(-1) ?? rear;
  const length = front[0] - rear[0] - 0.1;
  const trim = rounded(0.03, 0.05, length, 0.012);
  [-1, 1].forEach((side) => {
    const x = side * (style.width / 2 - 0.1);
    car.add(part(trim, blackTrim, x, Math.max(rear[1], front[1]) + 0.03, (rear[0] + front[0]) / 2));
  });
}

export function buildCarModel(style: BodyStyle, color: number) {
  const paint = new THREE.MeshPhysicalMaterial({
    color,
    metalness: 0.55,
    roughness: 0.38,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
  });
  const car = new THREE.Group();
  const { body, cabin } = shapesFor(style);
  car.add(new THREE.Mesh(body, paint), new THREE.Mesh(cabin, glass));

  const [, roofStart, roofEnd] = style.cabin;
  const roofLength = roofEnd[0] - roofStart[0] + 0.1;
  const roofY = Math.max(roofStart[1], roofEnd[1]) + 0.04;
  const roofZ = (roofStart[0] + roofEnd[0]) / 2;
  car.add(part(rounded(style.width - 0.26, 0.07, roofLength, 0.03), paint, 0, roofY, roofZ));

  const wheels = addWheels(car, style);
  addLights(car, style);
  addWindowTrim(car, style);
  car.traverse((mesh) => {
    mesh.castShadow = true;
  });
  return { car, wheels, wheelRadius: style.wheelRadius };
}
