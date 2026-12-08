import * as THREE from 'three';
import { roundedBox, type CockpitMaterials } from './cockpitMaterials';

const RIM_RADIUS = 0.18;

// A spoke pad carrying a cluster of small buttons, ringed in silver trim.
function buttonPad(side: number, materials: CockpitMaterials) {
  const pad = new THREE.Group();
  pad.add(roundedBox([0.085, 0.07, 0.025], 0.014, materials.brushedMetal, [0, 0, 0]));
  pad.add(roundedBox([0.075, 0.06, 0.026], 0.012, materials.trim, [0, 0, 0.002]));
  [
    [0, 0.018],
    [-0.022, 0],
    [0.022, 0],
    [0, -0.018],
  ].forEach(([x, y]) => {
    pad.add(roundedBox([0.014, 0.012, 0.008], 0.003, materials.buttons, [x, y, 0.016]));
  });
  pad.position.set(side * 0.105, 0.005, 0.012);
  pad.rotation.z = side * -0.12;
  return pad;
}

// A plain oval badge on the airbag cover.
function badge(materials: CockpitMaterials) {
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.004, 8, 32), materials.brushedMetal);
  ring.scale.set(1.25, 0.75, 1);
  ring.position.set(0, -0.008, 0.05);
  return ring;
}

// Returns the column (fixed to the dash) and the wheel (rotated by steering input).
export function buildSteeringWheel(materials: CockpitMaterials) {
  const wheel = new THREE.Group();
  wheel.add(
    new THREE.Mesh(new THREE.TorusGeometry(RIM_RADIUS, 0.034, 20, 72), materials.wheelLeather),
  );

  [-1, 1].forEach((side) => {
    wheel.add(
      roundedBox([0.12, 0.06, 0.03], 0.015, materials.trim, [side * 0.14, -0.015, 0], [
        0,
        0,
        side * 0.12,
      ]),
    );
    wheel.add(buttonPad(side, materials));
  });
  wheel.add(roundedBox([0.07, 0.12, 0.03], 0.015, materials.trim, [0, -0.13, 0]));

  // Airbag hub: a broad rounded cushion that bulges towards the driver.
  wheel.add(roundedBox([0.15, 0.12, 0.07], 0.04, materials.wheelLeather, [0, -0.01, 0.015]));
  wheel.add(badge(materials));

  const column = new THREE.Group();
  column.position.set(-0.05, -0.33, -0.6);
  column.rotation.x = -0.38;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.3, 16), materials.trim);
  shaft.rotation.x = Math.PI / 2;
  shaft.position.z = -0.17;
  // Stalks for the indicators and wipers either side of the column.
  [-1, 1].forEach((side) => {
    column.add(
      roundedBox([0.16, 0.018, 0.018], 0.008, materials.trim, [side * 0.1, -0.03, -0.09], [
        0,
        0,
        side * -0.2,
      ]),
    );
  });
  column.add(shaft, wheel);
  return { column, wheel };
}
