export type CarState = {
  x: number;
  z: number;
  heading: number;
  speed: number;
  steer: number;
};

export type DriveInput = {
  throttle: boolean;
  brake: boolean;
  left: boolean;
  right: boolean;
  handbrake: boolean;
};

const MAX_SPEED = 62;
const OFFROAD_MAX_SPEED = 17;
const MAX_REVERSE = -7;

export function createCar(): CarState {
  return { x: 0, z: 0, heading: 0, speed: 0, steer: 0 };
}

function driveForce(car: CarState, input: DriveInput, isOffRoad: boolean): number {
  const topSpeed = isOffRoad ? OFFROAD_MAX_SPEED : MAX_SPEED;
  if (car.speed > topSpeed) return -(car.speed - topSpeed) * 1.8;
  let force = -car.speed * 0.03 - Math.sign(car.speed) * 0.4;
  // Gentle, like an ordinary family car: about 8 s from 0 to 60 km/h.
  if (input.throttle) force += 3 * (1 - car.speed / topSpeed) + (car.speed < 0 ? 20 : 0);
  if (input.brake) force -= car.speed > 0.3 ? 32 : 7;
  if (input.handbrake) force -= Math.sign(car.speed) * 14;
  return force;
}

export function stepCar(car: CarState, input: DriveInput, dt: number, isOffRoad: boolean) {
  const steerTarget = Number(input.left) - Number(input.right);
  const steerRate = steerTarget === 0 ? 7 : 3.2;
  car.steer += (steerTarget - car.steer) * Math.min(1, dt * steerRate);

  const nextSpeed = car.speed + driveForce(car, input, isOffRoad) * dt;
  car.speed = Math.max(MAX_REVERSE, Math.min(MAX_SPEED + 4, nextSpeed));
  if (!input.throttle && !input.brake && Math.abs(car.speed) < 0.4) car.speed = 0;

  const speedAbs = Math.abs(car.speed);
  const lowSpeedGrip = Math.min(speedAbs / 6, 1);
  const highSpeedLimit = 1.45 / (1 + speedAbs / 24);
  const drift = input.handbrake ? 1.7 : 1;
  car.heading += car.steer * lowSpeedGrip * highSpeedLimit * drift * Math.sign(car.speed) * dt;

  car.x += Math.sin(car.heading) * car.speed * dt;
  car.z += Math.cos(car.heading) * car.speed * dt;
}
