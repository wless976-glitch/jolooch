import * as THREE from 'three';
import { trackFromPoints, type Track } from './track';

export type CityLayout = { track: Track; intersections: number[] };

// The lane-change test road: a long straight, one wide sweeping bend, another straight.
// No side streets, so nothing cuts across the lanes.
const START_STRAIGHT = 700;
const BEND_RADIUS = 140;
const BEND_ANGLE = Math.PI / 2;
const END_STRAIGHT = 780;
const POINT_STEP = 5;

export function buildCityLayout(): CityLayout {
  const points: THREE.Vector3[] = [new THREE.Vector3()];
  const position = new THREE.Vector3();
  let heading = 0;

  const advance = (length: number, turn: number) => {
    const steps = Math.max(1, Math.round(length / POINT_STEP));
    for (let s = 0; s < steps; s++) {
      heading += turn / steps;
      position.x += Math.sin(heading) * (length / steps);
      position.z += Math.cos(heading) * (length / steps);
      points.push(position.clone());
    }
  };

  advance(START_STRAIGHT, 0);
  advance(BEND_RADIUS * BEND_ANGLE, BEND_ANGLE);
  advance(END_STRAIGHT, 0);
  return { track: trackFromPoints(points), intersections: [] };
}
