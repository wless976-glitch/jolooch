import * as THREE from 'three';
import type { CarState } from './carPhysics';
import { EYE_HEIGHT } from './constants';
import { terrainHeight } from './terrain';
import type { Track } from './track';

type Spring = { value: number; velocity: number };
type Cockpit = { group: THREE.Group; wheel: THREE.Group };
type DriveSpot = { index: number; lateral: number; isOffRoad: boolean };

function clamp(value: number, limit: number) {
  return Math.max(-limit, Math.min(limit, value));
}

function stepSpring(
  spring: Spring,
  target: number,
  dt: number,
  stiffness: number,
  damping: number,
) {
  spring.velocity += ((target - spring.value) * stiffness - spring.velocity * damping) * dt;
  spring.value += spring.velocity * dt;
}

export function createCameraRig(camera: THREE.PerspectiveCamera, cockpit: Cockpit, track: Track) {
  const pitch: Spring = { value: 0, velocity: 0 };
  const roll: Spring = { value: 0, velocity: 0 };
  const bounce: Spring = { value: 0, velocity: 0 };
  let lastSpeed = 0;
  let lastHeading = 0;
  let bumpTimer = 0;

  const updateSuspension = (car: CarState, spot: DriveSpot, dt: number) => {
    const acceleration = (car.speed - lastSpeed) / dt;
    const lateralForce = car.speed * ((car.heading - lastHeading) / dt);
    lastSpeed = car.speed;
    lastHeading = car.heading;
    stepSpring(pitch, clamp(acceleration * 0.0022, 0.05), dt, 55, 8);
    stepSpring(roll, clamp(-lateralForce * 0.0018, 0.04), dt, 45, 7);

    bumpTimer -= dt;
    if (bumpTimer <= 0) {
      const roughness = spot.isOffRoad ? 4 : 1;
      bounce.velocity += (Math.random() - 0.5) * Math.abs(car.speed) * 0.01 * roughness;
      bumpTimer = 0.08 + Math.random() * 0.3;
    }
    stepSpring(bounce, 0, dt, 140, 11);
  };

  return {
    update(car: CarState, spot: DriveSpot, dt: number, now: number) {
      if (dt > 0) updateSuspension(car, spot, dt);
      const speedFactor = Math.min(1, Math.abs(car.speed) / 30);
      const shake = spot.isOffRoad ? 6 : 1;
      const buzz =
        Math.sin(now * 0.11) * 0.0006 * speedFactor +
        (Math.random() - 0.5) * 0.0012 * speedFactor * shake;

      const sample = track.samples[spot.index];
      const ground = sample.pos.y + terrainHeight(spot.lateral, spot.index) + 0.12;
      const eyeY = ground + EYE_HEIGHT + bounce.value + buzz;
      const lookX = car.x + Math.sin(car.heading) * 10;
      const lookZ = car.z + Math.cos(car.heading) * 10;
      camera.position.set(car.x, eyeY, car.z);
      camera.lookAt(lookX, eyeY + sample.fwd.y * 10, lookZ);
      camera.rotateX(pitch.value + buzz);
      camera.rotateZ(roll.value);
      camera.fov = 72 + speedFactor * 8;
      camera.updateProjectionMatrix();

      cockpit.group.position.set(roll.value * 0.3, -bounce.value * 0.5, -pitch.value * 1.2);
      cockpit.wheel.rotation.z = car.steer * 1.9;
      return speedFactor;
    },
  };
}
