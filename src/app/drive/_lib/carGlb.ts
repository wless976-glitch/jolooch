import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { LIFTBACK } from './carShapes';

// The team's scanned car. When the file is missing the procedural liftback stays in use.
export const CAR_GLB_URL = '/models/drive/car.glb';
// Turn applied after the long side is put on z, so the bonnet faces +z (the car's front).
// Set to Math.PI if the cars drive backwards.
const FRONT_TURN = 0;

let pending: Promise<THREE.Object3D | null> | null = null;

// Scales the scan to the liftback's length, puts its long side along z, its wheels on
// y = 0 and its centre on the origin, so it drops into the same group as the
// procedural body.
function normalise(scan: THREE.Object3D) {
  const size = new THREE.Box3().setFromObject(scan).getSize(new THREE.Vector3());
  const turn = new THREE.Group();
  turn.add(scan);
  turn.rotation.y = (size.x > size.z ? Math.PI / 2 : 0) + FRONT_TURN;
  turn.scale.setScalar(LIFTBACK.length / Math.max(size.x, size.z));

  const box = new THREE.Box3().setFromObject(turn);
  const centre = box.getCenter(new THREE.Vector3());
  turn.position.set(-centre.x, -box.min.y, -centre.z);
  const template = new THREE.Group();
  template.add(turn);
  template.traverse((part) => {
    part.castShadow = true;
  });
  return template;
}

async function load() {
  const head = await fetch(CAR_GLB_URL, { method: 'HEAD' }).catch(() => null);
  if (!head?.ok) return null;
  try {
    const gltf = await new GLTFLoader().loadAsync(CAR_GLB_URL);
    return normalise(gltf.scene);
  } catch (error) {
    console.warn('Could not load the car model; keeping the built-in liftback.', error);
    return null;
  }
}

// Loads the scan once; every caller shares the same template.
export function loadCarGlb() {
  pending ??= load();
  return pending;
}

// Replaces a procedural car's body with a copy of the scan (geometry and materials are
// shared between copies). The scan has no separate wheels, so its wheels do not spin.
export function swapInScan(car: THREE.Group, template: THREE.Object3D) {
  car.children.forEach((part) => (part.visible = false));
  car.add(template.clone());
}
