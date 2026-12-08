import { RIGHT_LANE, LANE_LINE, ROAD_HALF_WIDTH } from './constants';

// Distances are metres along the road from its start.
export type Range = { from: number; to: number };

// A block in the right lane: cones taper in from the kerb (`from` → `full`), then the
// lane stays closed until `to`.
export type Obstacle = Range & { full: number; kind: 'brokenCar' | 'roadworks' };

export type Section = Range & { task: string };

export const COURSE = {
  start: 140,
  finish: 1500,
  timeLimit: 260,
  speedLimit: 60,
  passScore: 70,
  startLateral: RIGHT_LANE,
  obstacles: [
    { from: 440, full: 472, to: 492, kind: 'brokenCar' },
    { from: 1260, full: 1292, to: 1315, kind: 'roadworks' },
  ] satisfies Obstacle[],
  // Solid line between our two lanes: changing lanes here is not allowed.
  solidLine: { from: 780, to: 1000 } satisfies Range,
  // After the first obstacle the right lane is free again and the driver should use it.
  keepRight: { from: 540, to: 780 } satisfies Range,
  sections: [
    {
      from: 0,
      to: 492,
      task: 'Баруун эгнээ урд талд хаалттай. Толиор харж, зүүн дохио (Q) асаагаад зүүн эгнээ рүү шилж.',
    },
    {
      from: 492,
      to: 780,
      task: 'Саадыг өнгөрлөө. Баруун дохио (E) асааж, баруун эгнээ рүү буцаж ор.',
    },
    {
      from: 780,
      to: 1000,
      task: 'Үргэлжилсэн шугам: энд эгнээ солихыг хориглоно.',
    },
    {
      from: 1000,
      to: 1315,
      task: 'Урд замын засвар байна. Зүүн эгнээний машинуудад зам тавьж, дохио өгөөд шилж.',
    },
    { from: 1315, to: Infinity, task: 'Барианд хүр.' },
  ] satisfies Section[],
};

export const isInRange = (range: Range, distance: number) =>
  distance >= range.from && distance < range.to;

export function taskAt(distance: number) {
  return COURSE.sections.find((section) => isInRange(section, distance))?.task ?? '';
}

// The lateral offset from which the right lane is closed at a distance (kerb = open).
export function blockedFrom(obstacle: Obstacle, distance: number) {
  if (distance < obstacle.from || distance > obstacle.to) return Infinity;
  const edge = LANE_LINE + 0.2;
  if (distance >= obstacle.full) return edge;
  const t = (distance - obstacle.from) / (obstacle.full - obstacle.from);
  return ROAD_HALF_WIDTH - t * (ROAD_HALF_WIDTH - edge);
}
