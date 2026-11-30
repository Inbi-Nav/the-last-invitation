import { LANES, MAX_R, MIN_R, clamp, nearestLane } from "./track";

export const ACCELERATION = 9;
export const BRAKING = 22;
export const REVERSE_SPEED = 4;
const COAST = 3;
const STEER_ANGLE = 0.52;

export interface Car {
  /** Unwrapped angle around the track: grows by 2π every lap. */
  angle: number;
  r: number;
  speed: number;
  /** Steering angle relative to the track, positive to the driver's right. */
  offset: number;
  scraping: boolean;
}

export interface Input {
  throttle: number;
  steer: number;
  brake: boolean;
}

export const newCar = (angle: number): Car => ({
  angle, r: LANES[1], speed: 0, offset: 0, scraping: false,
});

const approach = (value: number, target: number, step: number) =>
  value < target ? Math.min(target, value + step) : Math.max(target, value - step);

export function stepCar(car: Car, input: Input, dt: number, maxSpeed: number): Car {
  let { speed, offset, r, angle } = car;

  if (input.brake) speed = approach(speed, 0, BRAKING * dt);
  else if (input.throttle > 0)
    speed = speed > maxSpeed
      ? approach(speed, maxSpeed, BRAKING * dt)
      : approach(speed, maxSpeed, ACCELERATION * (speed < 0 ? 2 : 1) * dt);
  else if (input.throttle < 0)
    speed = speed > 0
      ? approach(speed, 0, BRAKING * 0.7 * dt)
      : approach(speed, -REVERSE_SPEED, ACCELERATION * 0.6 * dt);
  else speed = approach(speed, 0, COAST * dt);

  // Steering follows the keys; hands off, the car settles into the nearest lane.
  const settle = clamp((r - nearestLane(r)) * 0.22, -0.2, 0.2);
  const wanted = input.steer ? input.steer * STEER_ANGLE : settle;
  offset += (wanted - offset) * (1 - Math.exp(-9 * dt));

  const grip = clamp(Math.abs(speed) / 3, 0, 1);
  const nextR = r - Math.sin(offset) * speed * dt * grip;
  r = clamp(nextR, MIN_R, MAX_R);
  const scraping = r !== nextR && Math.abs(speed) > 2;
  if (scraping) speed *= 1 - 0.5 * dt;
  angle += (Math.cos(offset) * speed * dt) / r;

  return { angle, r, speed, offset, scraping };
}
