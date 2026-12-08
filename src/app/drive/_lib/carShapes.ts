import * as THREE from 'three';

// Car space: +z is the front, +y up, x across. Profiles are side views (u along z, v up)
// that get extruded across the car's width and bevelled for rounded edges.
export type BodyStyle = {
  name: 'sedan' | 'hatchback' | 'suv' | 'liftback';
  length: number;
  width: number;
  wheelBase: number;
  wheelRadius: number;
  body: [number, number][];
  cabin: [number, number][];
};

const SILL = 0.32;

export const BODY_STYLES: BodyStyle[] = [
  {
    name: 'sedan',
    length: 4.6,
    width: 1.8,
    wheelBase: 2.7,
    wheelRadius: 0.33,
    body: [
      [-2.3, 0.85],
      [-2.15, 1.0],
      [-1.2, 1.02],
      [0.95, 0.98],
      [2.1, 0.8],
      [2.3, 0.6],
    ],
    cabin: [
      [-1.25, 1.0],
      [-0.75, 1.42],
      [0.3, 1.45],
      [1.0, 0.98],
    ],
  },
  {
    name: 'hatchback',
    length: 4.0,
    width: 1.75,
    wheelBase: 2.5,
    wheelRadius: 0.31,
    body: [
      [-2.0, 0.9],
      [-1.95, 1.02],
      [0.75, 0.98],
      [1.8, 0.8],
      [2.0, 0.6],
    ],
    cabin: [
      [-1.95, 1.0],
      [-1.7, 1.45],
      [0.1, 1.48],
      [0.8, 0.98],
    ],
  },
  {
    name: 'suv',
    length: 4.7,
    width: 1.9,
    wheelBase: 2.8,
    wheelRadius: 0.38,
    body: [
      [-2.35, 1.0],
      [-2.3, 1.18],
      [1.15, 1.14],
      [2.2, 1.0],
      [2.35, 0.72],
    ],
    cabin: [
      [-2.28, 1.16],
      [-2.15, 1.75],
      [0.25, 1.78],
      [1.2, 1.14],
    ],
  },
  // Hybrid-style liftback: low nose, long raked windscreen, roof peaking over the front
  // seats, then one long slope down to a high cut-off tail.
  {
    name: 'liftback',
    length: 4.48,
    width: 1.76,
    wheelBase: 2.7,
    wheelRadius: 0.31,
    body: [
      [-2.24, 0.72],
      [-2.2, 1.02],
      [-1.95, 1.04],
      [0.95, 0.96],
      [1.95, 0.74],
      [2.24, 0.52],
    ],
    cabin: [
      [-2.08, 1.02],
      [-0.55, 1.46],
      [0.15, 1.48],
      [1.0, 0.96],
    ],
  },
];

export const LIFTBACK = BODY_STYLES[3];
// The metallic blue of the player's own liftback.
export const LIFTBACK_BLUE = 0x1f48a6;

function extrude(shape: THREE.Shape, width: number, bevel: number) {
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: width - bevel * 2,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    curveSegments: 10,
  });
  geometry.rotateY(-Math.PI / 2);
  geometry.translate(width / 2 - bevel, 0, 0);
  geometry.computeVertexNormals();
  return geometry;
}

// Lower body: outline from rear-bottom over the top to the front, then back along the
// sill with an arch cut out above each wheel.
export function bodyGeometry(style: BodyStyle) {
  const half = style.length / 2;
  const axle = style.wheelBase / 2;
  const arch = style.wheelRadius + 0.08;
  const shape = new THREE.Shape();
  shape.moveTo(-half, SILL);
  style.body.forEach(([u, v]) => shape.lineTo(u, v));
  shape.lineTo(half, SILL);
  shape.lineTo(axle + arch, SILL);
  shape.absarc(axle, style.wheelRadius, arch, 0, Math.PI, false);
  shape.lineTo(-axle + arch, SILL);
  shape.absarc(-axle, style.wheelRadius, arch, 0, Math.PI, false);
  shape.lineTo(-half, SILL);
  return extrude(shape, style.width, 0.07);
}

export function cabinGeometry(style: BodyStyle) {
  const shape = new THREE.Shape();
  const [first, ...rest] = style.cabin;
  shape.moveTo(...first);
  rest.forEach(([u, v]) => shape.lineTo(u, v));
  shape.lineTo(...first);
  return extrude(shape, style.width - 0.22, 0.06);
}
