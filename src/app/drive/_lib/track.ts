import * as THREE from 'three';

export type TrackSample = {
  pos: THREE.Vector3;
  fwd: THREE.Vector3;
  right: THREE.Vector3;
};
export type Track = { samples: TrackSample[]; spacing: number; length: number };

const STEP = 10;
const STEPS = 300;
const SEARCH_RANGE = 40;
// A steep hill near 1.7 km hides what comes over its crest (the test level for 13.4.ж).
const HILL_AT = 167;
const HILL_HEIGHT = 12;
const HILL_WIDTH = 12;

function controlPoints(): THREE.Vector3[] {
  const points: THREE.Vector3[] = [];
  let x = 0;
  let z = 0;
  let heading = 0;
  for (let i = 0; i <= STEPS; i++) {
    const hill = HILL_HEIGHT * Math.exp(-(((i - HILL_AT) / HILL_WIDTH) ** 2));
    const height = 9 * Math.sin(i * 0.035) + 4 * Math.sin(i * 0.09) + hill;
    points.push(new THREE.Vector3(x, height, z));
    const bend = i < 10 ? 0 : 0.04 * Math.sin(i * 0.05) + 0.022 * Math.sin(i * 0.13 + 1.3);
    heading += bend;
    x += Math.sin(heading) * STEP;
    z += Math.cos(heading) * STEP;
  }
  return points;
}

export function buildTrack(): Track {
  return trackFromPoints(controlPoints());
}

// Resamples a smooth curve through the points at about one sample per metre.
export function trackFromPoints(points: THREE.Vector3[]): Track {
  const curve = new THREE.CatmullRomCurve3(points);
  const length = curve.getLength();
  const count = Math.floor(length);
  const samples: TrackSample[] = [];
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    const pos = curve.getPointAt(t);
    const fwd = curve.getTangentAt(t).normalize();
    const right = new THREE.Vector3(-fwd.z, 0, fwd.x).normalize();
    samples.push({ pos, fwd, right });
  }
  return { samples, spacing: length / count, length };
}

export function locate(track: Track, x: number, z: number, hint: number) {
  const from = Math.max(0, hint - SEARCH_RANGE);
  const to = Math.min(track.samples.length - 1, hint + SEARCH_RANGE);
  let index = hint;
  let bestDistance = Infinity;
  for (let i = from; i <= to; i++) {
    const { pos } = track.samples[i];
    const distance = (pos.x - x) ** 2 + (pos.z - z) ** 2;
    if (distance < bestDistance) {
      bestDistance = distance;
      index = i;
    }
  }
  const sample = track.samples[index];
  const lateral = (x - sample.pos.x) * sample.right.x + (z - sample.pos.z) * sample.right.z;
  return { index, lateral };
}
