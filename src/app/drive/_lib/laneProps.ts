import * as THREE from 'three';
import { buildCarModel } from './carModel';
import { BODY_STYLES } from './carShapes';
import { LANE_LINE, RIGHT_LANE } from './constants';
import { addFinishGate } from './finishGate';
import { blockedFrom, COURSE, type Obstacle, type Range } from './laneCourse';
import type { Track } from './track';

const CONE_SPACING = 3.2;

function sampleAt(track: Track, distance: number) {
  const index = Math.min(track.samples.length - 1, Math.max(0, Math.round(distance / track.spacing)));
  return track.samples[index];
}

// Places an object on the road at a distance and lateral offset, facing along the road.
function put(object: THREE.Object3D, track: Track, distance: number, lateral: number) {
  const { pos, fwd, right } = sampleAt(track, distance);
  object.position.set(pos.x + right.x * lateral, pos.y, pos.z + right.z * lateral);
  object.rotation.y = Math.atan2(fwd.x, fwd.z);
  return object;
}

function cone(materials: { orange: THREE.Material; white: THREE.Material }) {
  const group = new THREE.Group();
  const body = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.72, 16), materials.orange);
  body.position.y = 0.38;
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.13, 0.12, 16), materials.white);
  stripe.position.y = 0.45;
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.04, 0.46), materials.orange);
  base.position.y = 0.02;
  group.add(body, stripe, base);
  return group;
}

// Red and white striped barrier boards for road works.
function barrier(white: THREE.Material, red: THREE.Material) {
  const group = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.3, 0.06), i % 2 ? white : red);
    board.position.set(-1.375 + i * 0.55, 0.85, 0);
    group.add(board);
  }
  [-1.5, 1.5].forEach((x) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1, 0.08), white);
    leg.position.set(x, 0.5, 0);
    group.add(leg);
  });
  return group;
}

// A broken-down car with its hazard lights flashing, and a warning triangle behind it.
function brokenCar(amber: THREE.MeshStandardMaterial, red: THREE.Material) {
  const { car } = buildCarModel(BODY_STYLES[0], 0x6e0f16);
  [-1, 1].forEach((side) => {
    [-2.3, 2.3].forEach((z) => {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.05), amber);
      lamp.position.set(side * 0.78, 0.82, z);
      car.add(lamp);
    });
  });
  const triangle = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.04, 6, 3), red);
  triangle.rotation.z = Math.PI / 2;
  triangle.position.set(0, 0.36, -14);
  car.add(triangle);
  return car;
}

function addObstacle(group: THREE.Group, track: Track, obstacle: Obstacle, kit: Kit) {
  for (let d = obstacle.from; d <= obstacle.to; d += CONE_SPACING) {
    const lateral = Math.min(blockedFrom(obstacle, d) + 0.25, RIGHT_LANE + 1.6);
    group.add(put(cone(kit), track, d, lateral));
  }
  const middle = (obstacle.full + obstacle.to) / 2;
  if (obstacle.kind === 'brokenCar') {
    group.add(put(brokenCar(kit.amber, kit.red), track, middle, RIGHT_LANE + 0.3));
  } else {
    group.add(put(barrier(kit.white, kit.red), track, obstacle.full + 1, RIGHT_LANE));
    group.add(put(barrier(kit.white, kit.red), track, obstacle.to, RIGHT_LANE));
  }
}

// A painted strip along the road at a lateral offset (the solid lane line).
function roadLine(track: Track, range: Range, lateral: number, width: number) {
  const positions: number[] = [];
  const indices: number[] = [];
  const first = Math.round(range.from / track.spacing);
  const last = Math.round(range.to / track.spacing);
  for (let i = first; i <= last; i++) {
    const { pos, right } = track.samples[i];
    [lateral - width / 2, lateral + width / 2].forEach((offset) => {
      positions.push(pos.x + right.x * offset, pos.y + 0.02, pos.z + right.z * offset);
    });
    if (i < last) {
      const a = (i - first) * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const material = new THREE.MeshStandardMaterial({
    color: 0xebebe6,
    roughness: 0.55,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -6,
    polygonOffsetUnits: -6,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.receiveShadow = true;
  return mesh;
}

type Kit = ReturnType<typeof makeKit>;

function makeKit() {
  return {
    orange: new THREE.MeshStandardMaterial({ color: 0xff5a1a, roughness: 0.6 }),
    white: new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: 0.5 }),
    red: new THREE.MeshStandardMaterial({ color: 0xd0201a, roughness: 0.5 }),
    amber: new THREE.MeshStandardMaterial({
      color: 0x6b3a00,
      emissive: 0xff9a1a,
      emissiveIntensity: 0,
    }),
  };
}

export function buildLaneProps(scene: THREE.Scene, track: Track) {
  const kit = makeKit();
  const group = new THREE.Group();
  COURSE.obstacles.forEach((obstacle) => addObstacle(group, track, obstacle, kit));
  group.add(roadLine(track, COURSE.solidLine, LANE_LINE, 0.15));
  addFinishGate(group, track, COURSE.finish);
  group.traverse((part) => {
    part.castShadow = true;
  });
  scene.add(group);
  return {
    // Hazard lights flash at about 1.5 Hz.
    update(seconds: number) {
      kit.amber.emissiveIntensity = Math.sin(seconds * Math.PI * 3) > 0 ? 3 : 0;
    },
  };
}
