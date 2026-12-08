import type * as THREE from 'three';
import { loadCarGlb, swapInScan } from './carGlb';
import { buildCarModel } from './carModel';
import { BODY_STYLES, LIFTBACK, LIFTBACK_BLUE } from './carShapes';
import { LEFT_LANE, ONCOMING_LANES } from './constants';
import type { Track } from './track';

type LaneCar = {
  mesh: THREE.Group;
  wheels: THREE.Group[];
  wheelRadius: number;
  lane: number;
  dist: number;
  speed: number;
  cruise: number;
};

export type Player = { distance: number; lateral: number; speed: number };

const COLORS = [0xe9e9e6, 0xa9adb3, 0x0f1012, LIFTBACK_BLUE, 0x4b5058, 0x6e0f16, 0xb7a98c];
const CAR_LENGTH = 4.4;
const CAR_WIDTH = 1.9;
const FOLLOW_GAP = 26;
const MIN_GAP = 9;
const ACCELERATION = 2.5;
const BRAKING = 7;
// Cars that share the player's lane when it is this close to the lane centre.
const LANE_SHARE = 2.6;

// The left lane of our direction carries a stream of cars that overtake the player; the
// oncoming lanes are only scenery. Cars never change lanes.
const SAME_DIRECTION_START = [-25, -85, -140, -230];
const ONCOMING_COUNT = 6;

function makeCar(i: number, lane: number, dist: number, cruise: number): LaneCar {
  const style = i % 2 === 0 ? LIFTBACK : BODY_STYLES[(i >> 1) % 3];
  const model = buildCarModel(style, COLORS[i % COLORS.length]);
  return { ...model, mesh: model.car, lane, dist, speed: cruise, cruise };
}

export function createLaneTraffic(scene: THREE.Scene, track: Track) {
  const sameDirection = SAME_DIRECTION_START.map((offset, i) =>
    makeCar(i, LEFT_LANE, 0, 15 + (i % 3) * 0.8),
  );
  const oncoming = Array.from({ length: ONCOMING_COUNT }, (_, i) =>
    makeCar(i + 4, ONCOMING_LANES[i % 2], 0, -(13 + (i % 3))),
  );
  const cars = [...sameDirection, ...oncoming];
  cars.forEach((car) => scene.add(car.mesh));
  void loadCarGlb().then((template) => {
    if (!template) return;
    cars.forEach((car, i) => {
      if (i % 2 === 0) swapInScan(car.mesh, template);
    });
  });

  const place = (car: LaneCar) => {
    const last = track.samples.length - 1;
    car.mesh.visible = car.dist > 0 && car.dist < track.length;
    if (!car.mesh.visible) return;
    const index = Math.min(last, Math.round(car.dist / track.spacing));
    const { pos, fwd, right } = track.samples[index];
    car.mesh.position.set(pos.x + right.x * car.lane, pos.y, pos.z + right.z * car.lane);
    car.mesh.rotation.y = Math.atan2(fwd.x, fwd.z) + (car.cruise < 0 ? Math.PI : 0);
  };

  // Speed a same-direction car wants: its cruise, less when something is close ahead.
  const targetSpeed = (car: LaneCar, player: Player) => {
    let target = car.cruise;
    const ahead = [
      ...sameDirection
        .filter((other) => other !== car && other.lane === car.lane)
        .map((other) => ({ dist: other.dist, speed: other.speed })),
      ...(Math.abs(player.lateral - car.lane) < LANE_SHARE
        ? [{ dist: player.distance, speed: player.speed }]
        : []),
    ];
    ahead.forEach((other) => {
      const gap = other.dist - car.dist - CAR_LENGTH;
      if (gap < 0 || gap > FOLLOW_GAP) return;
      const follow = gap < MIN_GAP ? Math.max(0, other.speed - 3) : other.speed;
      target = Math.min(target, follow);
    });
    return target;
  };

  // Puts a car that has drifted out of play back into it, behind or ahead of the player.
  const recycle = (car: LaneCar, player: Player) => {
    if (car.cruise > 0) {
      if (car.dist - player.distance < 260) return;
      const behind = Math.min(...sameDirection.map((other) => other.dist));
      car.dist = Math.min(player.distance - 140, behind - 45) - Math.random() * 60;
      car.speed = car.cruise;
      return;
    }
    if (car.dist > player.distance - 40) return;
    car.dist = player.distance + 300 + Math.random() * 250;
  };

  return {
    reset(start: number) {
      sameDirection.forEach((car, i) => {
        car.dist = start + SAME_DIRECTION_START[i];
        car.speed = car.cruise;
      });
      oncoming.forEach((car, i) => {
        car.dist = start + 120 + i * 95;
      });
      cars.forEach(place);
    },
    update(dt: number, player: Player) {
      cars.forEach((car) => {
        if (car.cruise > 0) {
          const target = targetSpeed(car, player);
          const rate = target < car.speed ? BRAKING : ACCELERATION;
          car.speed += Math.max(-rate * dt, Math.min(rate * dt, target - car.speed));
        }
        car.dist += car.speed * dt;
        car.wheels.forEach((wheel) => (wheel.rotation.x += (Math.abs(car.speed) * dt) / car.wheelRadius));
        recycle(car, player);
        place(car);
      });
    },
    // Same-direction cars in a lane, as gaps (metres, + ahead) and speeds relative to a spot.
    carsInLane(lane: number, distance: number) {
      return sameDirection
        .filter((car) => car.lane === lane)
        .map((car) => ({ gap: car.dist - distance, speed: car.speed }));
    },
    hits(player: Player) {
      return cars.some(
        (car) =>
          car.mesh.visible &&
          Math.abs(car.dist - player.distance) < CAR_LENGTH &&
          Math.abs(car.lane - player.lateral) < CAR_WIDTH,
      );
    },
  };
}
