import * as THREE from 'three';
import { roundedBox, type CockpitMaterials, type Vec3 } from './cockpitMaterials';

// All positions are in camera space: x right, y up, the view looks down -z.
// The driver sits left of the car's centre line, so the cabin is offset to the right.
export const CABIN_CENTRE_X = 0.12;
const CABIN_HALF_WIDTH = 1.25;
const DASH_WIDTH = 2.6;
const LEFT = CABIN_CENTRE_X - CABIN_HALF_WIDTH;
const RIGHT = CABIN_CENTRE_X + CABIN_HALF_WIDTH;

// Corners of the windscreen frame: wide at the dash, narrowing towards the roof.
const PILLAR_BASE_Y = -0.18;
const PILLAR_BASE_Z = -1.62;
const PILLAR_TOP_Y = 0.44;
const PILLAR_TOP_Z = -0.82;
const PILLAR_TOP_INSET = 0.45;

// Side profile of the dashboard (u = distance ahead of the eye, v = height), extruded
// across the car and bevelled so every edge is rounded. Its far edge meets the windscreen.
function dashboardGeometry() {
  const profile = new THREE.Shape();
  profile.moveTo(1.55, -0.2);
  profile.lineTo(1.55, -0.9);
  profile.lineTo(0.92, -0.9);
  profile.quadraticCurveTo(0.84, -0.58, 0.86, -0.38);
  profile.quadraticCurveTo(0.88, -0.25, 1.0, -0.24);
  profile.quadraticCurveTo(1.3, -0.21, 1.55, -0.2);
  const geometry = new THREE.ExtrudeGeometry(profile, {
    depth: DASH_WIDTH,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 4,
    curveSegments: 16,
  });
  geometry.rotateY(Math.PI / 2);
  geometry.translate(CABIN_CENTRE_X - DASH_WIDTH / 2, 0, 0);
  return geometry;
}

// A rounded bar running from one point to another (pillars, roof rails).
function beam(from: Vec3, to: Vec3, width: number, depth: number, material: THREE.Material) {
  const start = new THREE.Vector3(...from);
  const end = new THREE.Vector3(...to);
  const direction = end.clone().sub(start);
  const mesh = roundedBox([width, direction.length(), depth], Math.min(width, depth) * 0.45, material, [
    0, 0, 0,
  ]);
  mesh.position.copy(start).add(end).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  return mesh;
}

function pillars(materials: CockpitMaterials) {
  const group = new THREE.Group();
  const topLeft: Vec3 = [LEFT + PILLAR_TOP_INSET, PILLAR_TOP_Y, PILLAR_TOP_Z];
  const topRight: Vec3 = [RIGHT - PILLAR_TOP_INSET, PILLAR_TOP_Y, PILLAR_TOP_Z];
  group.add(beam([LEFT, PILLAR_BASE_Y, PILLAR_BASE_Z], topLeft, 0.11, 0.07, materials.headliner));
  group.add(beam([RIGHT, PILLAR_BASE_Y, PILLAR_BASE_Z], topRight, 0.11, 0.07, materials.headliner));
  // Header rail along the top of the windscreen.
  group.add(beam(topLeft, topRight, 0.06, 0.06, materials.headliner));
  // Roof rails above the side windows, running back past the driver's head.
  [topLeft, topRight].forEach(([x, y, z]) => {
    const side = Math.sign(x - CABIN_CENTRE_X);
    group.add(beam([x, y, z], [x + side * 0.35, y + 0.06, 0.6], 0.09, 0.07, materials.headliner));
  });
  return group;
}

function door(side: number, materials: CockpitMaterials) {
  const group = new THREE.Group();
  const x = side < 0 ? LEFT - 0.02 : RIGHT + 0.02;
  group.add(roundedBox([0.09, 0.78, 1.95], 0.03, materials.softTouch, [x, -0.6, -0.45]));
  // Window sill: the line that runs from the windscreen corner back past the driver.
  group.add(roundedBox([0.16, 0.05, 1.95], 0.02, materials.trim, [x - side * 0.03, -0.22, -0.45]));
  return group;
}

function airVent(x: number, materials: CockpitMaterials) {
  const vent = new THREE.Group();
  vent.add(roundedBox([0.15, 0.07, 0.03], 0.015, materials.trim, [0, 0, 0]));
  [-0.02, 0, 0.02].forEach((y) => {
    vent.add(roundedBox([0.13, 0.006, 0.02], 0.002, materials.brushedMetal, [0, y, 0.01]));
  });
  vent.position.set(x, -0.37, -0.86);
  vent.rotation.x = -0.15;
  return vent;
}

export function buildCockpitShell(materials: CockpitMaterials) {
  const shell = new THREE.Group();
  shell.add(new THREE.Mesh(dashboardGeometry(), materials.softTouch));

  // Bonnet: wide and sloping away, so its rear edge shows just above the dash.
  shell.add(
    roundedBox([2.2, 0.12, 2.4], 0.08, materials.paint, [CABIN_CENTRE_X, -0.31, -2.75], [-0.07, 0, 0]),
  );

  shell.add(pillars(materials));
  shell.add(door(-1, materials), door(1, materials));
  shell.add(airVent(LEFT + 0.25, materials), airVent(RIGHT - 0.25, materials));
  shell.add(airVent(CABIN_CENTRE_X - 0.12, materials), airVent(CABIN_CENTRE_X + 0.12, materials));

  // Headliner: a dark roof lining that fills the top of the view down to the windscreen.
  shell.add(
    roundedBox([2.6, 0.06, 1.6], 0.03, materials.headliner, [CABIN_CENTRE_X, 0.52, 0], [
      -0.06, 0, 0,
    ]),
  );
  // Sun visors folded up against the headliner.
  [-0.35, 0.85].forEach((x) => {
    shell.add(roundedBox([0.5, 0.03, 0.22], 0.012, materials.trim, [x, 0.46, -0.62], [-0.1, 0, 0]));
  });
  return shell;
}
