import { ROAD_HALF_WIDTH } from './constants';

const SHOULDER = ROAD_HALF_WIDTH + 2.5;
const VALLEY_EDGE = 45;
const OUTER_EDGE = 150;

// Colours tint (multiply) the grass photo texture, so they stay light.
export const TERRAIN_COLUMNS = [
  { offset: -OUTER_EDGE, color: 0x9cb088 },
  { offset: -VALLEY_EDGE, color: 0xd2e8b0 },
  { offset: -(SHOULDER + 0.1), color: 0xe6f2c8 },
  { offset: -SHOULDER, color: 0xcfc2aa },
  { offset: SHOULDER, color: 0xcfc2aa },
  { offset: SHOULDER + 0.1, color: 0xe6f2c8 },
  { offset: VALLEY_EDGE, color: 0xd2e8b0 },
  { offset: OUTER_EDGE, color: 0x9cb088 },
];

function lerp(from: number, to: number, amount: number): number {
  return from + (to - from) * Math.min(1, Math.max(0, amount));
}

export function terrainHeight(lateral: number, index: number): number {
  const distance = Math.abs(lateral);
  if (distance <= SHOULDER) return -0.12;
  if (distance <= VALLEY_EDGE) {
    return lerp(0, 3, (distance - SHOULDER) / (VALLEY_EDGE - SHOULDER));
  }
  const ridge = 18 + 11 * Math.sin(index * 0.012 + Math.sign(lateral) * 1.7);
  return lerp(3, 3 + ridge, (distance - VALLEY_EDGE) / (OUTER_EDGE - VALLEY_EDGE));
}
