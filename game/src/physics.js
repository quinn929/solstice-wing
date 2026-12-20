import * as THREE from 'three';
import { MS_TO_FPM, MS_TO_KT, PHYSICS, RUNWAY } from './config.js';
import { getTerrainHeight, isOnRunway } from './world.js';
import { sampleThermalLift } from './livingWorld.js';

export function createFlightState(sortie) {
  if (sortie.airborneStart) {
    const a = sortie.airborneStart;
    return {
      x: a.x,
      y: a.y,
      z: a.z,
      vx: Math.sin(THREE.MathUtils.degToRad(a.headingDeg)) * a.speed,
      vy: -2.2,
      vz: -Math.cos(THREE.MathUtils.degToRad(a.headingDeg)) * a.speed,
      speed: a.speed,
      headingRad: THREE.MathUtils.degToRad(a.headingDeg),
      pitch: -0.04,
      roll: 0,
      throttle: a.throttle,
      flaps: true,
      fuel: sortie.startFuel,
      hull: 100,
      onGround: false,
      stallWarning: false,
      lowFuelWarning: false,
      pitchInput: 0,
      rollInput: 0,
      yawInput: 0,
      altitudeAgl: a.y - RUNWAY.elevation,
      touchdownFpm: 0,
      score: 0,
      combo: 0,
      bestCombo: 0,
      lastEvent: null,
      crashed: false,
      crashReason: '',
      landedSafe: false,
      elapsed: 0,
    };
  }

  return {
    x: RUNWAY.spawnX,
    y: RUNWAY.elevation + 1.38,
    z: RUNWAY.spawnZ,
    vx: 0,
    vy: 0,
    vz: 0,
    speed: 0,
    headingRad: THREE.MathUtils.degToRad(RUNWAY.headingDeg),
    pitch: 0.02,
    roll: 0,
    throttle: 0.65,
    flaps: false,
    fuel: sortie.startFuel,
    hull: 100,
    onGround: true,
    stallWarning: false,
    lowFuelWarning: false,
    pitchInput: 0,
    rollInput: 0,
    yawInput: 0,
    altitudeAgl: 0,
    touchdownFpm: 0,
    score: 0,
    combo: 0,
    bestCombo: 0,
    lastEvent: null,
    crashed: false,
    crashReason: '',
    landedSafe: false,
    elapsed: 0,
  };
}

export function stepFlightPhysics(sim, input, sortie, dt) {
  if (sim.crashed || sim.landedSafe) return;

  sim.elapsed += dt;
  sim.lastEvent = null;

  sim.throttle = Math.max(0, Math.min(1, sim.throttle + input.throttleDelta * 0.55 * dt));
  sim.pitchInput = input.pitch;
  sim.rollInput = input.roll;
  sim.yawInput = input.yaw;

  // Fuel consumption
  if (sim.fuel > 0) {
    const burn = (PHYSICS.fuelBurnBase + PHYSICS.fuelBurnThrottle * sim.throttle) * dt;
    sim.fuel = Math.max(0, sim.fuel - burn);
  }
  sim.lowFuelWarning = sim.fuel <= 20;
  const effectiveThrottle = sim.fuel > 0 ? sim.throttle : 0;

  const stallSpd = sim.flaps ? PHYSICS.stallSpeedFlaps : PHYSICS.stallSpeedClean;
  const authority = Math.max(0.22, Math.min(1, sim.speed / 34));

  if (sim.onGround) {
    // Ground steering & takeoff rotation
    sim.roll *= 0.85;
    const steer = (input.yaw + input.roll * 0.55) * (0.45 + 0.55 * Math.min(1, sim.speed / 25));
    sim.headingRad += steer * 0.9 * dt;

    const targetPitch = input.pitch > 0.1 && sim.speed > 20 ? Math.min(0.22, input.pitch * 0.22) : 0.02;
    sim.pitch += (targetPitch - sim.pitch) * Math.min(1, dt * 6);

    const thrust = PHYSICS.idleThrust + (PHYSICS.maxThrust - PHYSICS.idleThrust) * effectiveThrottle;
    const rollingDrag = (input.brake ? 2100 : 120) + sim.speed * 12;
    const accel = (thrust - rollingDrag) / PHYSICS.mass;
    sim.speed = Math.max(0, Math.min(PHYSICS.maxSpeed, sim.speed + accel * dt));

    sim.vx = Math.sin(sim.headingRad) * sim.speed;
    sim.vz = -Math.cos(sim.headingRad) * sim.speed;
    sim.vy = 0;

    // Liftoff check
    const liftFactor = (sim.speed / (stallSpd + 3)) * (1 + sim.pitch * 2.4 + (sim.flaps ? 0.18 : 0));
    if (sim.speed > stallSpd + 2 && (sim.pitch > 0.08 || liftFactor > 1.24)) {
      sim.onGround = false;
      sim.vy = Math.max(3.2, sim.speed * Math.sin(sim.pitch));
      sim.lastEvent = { type: 'takeoff' };
    }
  } else {
    // Airborne 6-DOF simplified flight dynamics
    const targetRollRate = input.roll * PHYSICS.rollRate * authority;
    if (Math.abs(input.roll) > 0.04) {
      sim.roll = Math.max(-1.18, Math.min(1.18, sim.roll + targetRollRate * dt));
    } else {
      sim.roll *= Math.pow(0.45, dt);
    }

    sim.pitch = Math.max(-0.78, Math.min(0.82, sim.pitch + input.pitch * PHYSICS.pitchRate * authority * dt));
    const bankTurn = Math.sin(sim.roll) * 0.85 * Math.min(1.2, sim.speed / 44);
    sim.headingRad += (bankTurn + input.yaw * PHYSICS.yawRate * 0.65) * dt;

    // Speed evolution: thrust vs parasite/induced drag & gravity along climb path
    const thrust = PHYSICS.idleThrust + (PHYSICS.maxThrust - PHYSICS.idleThrust) * effectiveThrottle;
    const flapDrag = sim.flaps ? 0.011 : 0;
    const brakeDrag = input.brake ? 0.016 : 0;
    const dragForce = (0.48 + flapDrag * 36 + brakeDrag * 38) * sim.speed * sim.speed * 0.65;
    const climbGravity = PHYSICS.mass * PHYSICS.gravity * Math.sin(sim.pitch);
    const accel = (thrust - dragForce - climbGravity) / PHYSICS.mass;
    sim.speed = Math.max(12, Math.min(PHYSICS.maxSpeed, sim.speed + accel * dt));

    // Stall check
    sim.stallWarning = sim.speed < stallSpd + 2.5 && sim.y > RUNWAY.elevation + 6;
    if (sim.speed < stallSpd) {
      sim.pitch = Math.max(-0.55, sim.pitch - 0.62 * dt);
      sim.vy -= 5.8 * dt;
    }

    // Wind vector (meteorological direction = from windDirDeg)
    const windMs = (sortie.windKnots || 0) / MS_TO_KT;
    const windFromRad = THREE.MathUtils.degToRad(sortie.windDirDeg || 0);
    const windVx = -Math.sin(windFromRad) * windMs;
    const windVz = Math.cos(windFromRad) * windMs;

    const targetVx = Math.sin(sim.headingRad) * Math.cos(sim.pitch) * sim.speed + windVx;
    const targetVz = -Math.cos(sim.headingRad) * Math.cos(sim.pitch) * sim.speed + windVz;

    // Lift supports weight smoothly when above stall speed (+ rising thermal updrafts!)
    const thermalLift = sampleThermalLift(sim.x, sim.y, sim.z);
    sim.inThermal = thermalLift > 0.4;
    const liftRatio = Math.min(1.18, Math.pow(sim.speed / (stallSpd + 3), 2)) * Math.cos(sim.roll * 0.55);
    const targetVy = Math.sin(sim.pitch) * sim.speed - (1 - Math.min(1, liftRatio)) * 8.5 + thermalLift;

    const resp = 1 - Math.exp(-3.8 * dt);
    sim.vx += (targetVx - sim.vx) * resp;
    sim.vz += (targetVz - sim.vz) * resp;
    sim.vy += (targetVy - sim.vy) * resp;
  }

  sim.x += sim.vx * dt;
  sim.y += sim.vy * dt;
  sim.z += sim.vz * dt;

  // Keep within archipelago airspace ceiling & soft boundary turnback
  if (sim.y > 1400) {
    sim.y = 1400;
    sim.vy = Math.min(0, sim.vy);
  }
  const distFromCenter = Math.hypot(sim.x - 400, sim.z);
  if (distFromCenter > 4200) {
    const inward = Math.atan2(400 - sim.x, -(-sim.z));
    sim.headingRad += Math.sin(inward - sim.headingRad) * 1.4 * dt;
  }

  // Terrain / Ocean / Runway contact
  const terrainY = getTerrainHeight(sim.x, sim.z);
  const surfaceY = Math.max(0, terrainY);
  const gearBottomY = sim.y - 1.38;
  sim.altitudeAgl = Math.max(0, gearBottomY - surfaceY);

  if (gearBottomY <= surfaceY) {
    const fpm = Math.abs(sim.vy * MS_TO_FPM);
    const onRwy = isOnRunway(sim.x, sim.z) && terrainY > 1;

    if (sim.onGround) {
      if (!onRwy && terrainY > RUNWAY.elevation + 2.5) {
        sim.hull = Math.max(0, sim.hull - 38 * dt);
        sim.speed *= Math.pow(0.25, dt);
        if (sim.hull <= 0) {
          sim.crashed = true;
          sim.crashReason = 'TERRAIN EXCURSION';
          sim.lastEvent = { type: 'crash', reason: sim.crashReason };
        }
      } else if (terrainY <= 0.2) {
        sim.crashed = true;
        sim.hull = 0;
        sim.crashReason = 'OVERRAN INTO SEA';
        sim.lastEvent = { type: 'crash', reason: sim.crashReason };
      }
      sim.y = surfaceY + 1.38;
    } else if (onRwy) {
      sim.y = RUNWAY.elevation + 1.38;
      sim.touchdownFpm = Math.round(fpm);
      if (fpm <= PHYSICS.safeTouchdownFpm && Math.abs(sim.roll) < 0.36) {
        sim.onGround = true;
        sim.vy = 0;
        sim.roll = 0;
        sim.pitch = 0.02;
        sim.lastEvent = { type: 'touchdown', fpm: sim.touchdownFpm, hard: false };
      } else if (fpm <= PHYSICS.hardTouchdownFpm && Math.abs(sim.roll) < 0.48) {
        const dmg = Math.round(18 + (fpm - PHYSICS.safeTouchdownFpm) * 0.08);
        sim.hull = Math.max(0, sim.hull - dmg);
        if (sim.hull <= 0) {
          sim.crashed = true;
          sim.crashReason = `HARD IMPACT -${sim.touchdownFpm} FPM`;
          sim.lastEvent = { type: 'crash', reason: sim.crashReason };
        } else {
          sim.onGround = true;
          sim.vy = 0;
          sim.roll = 0;
          sim.lastEvent = { type: 'touchdown', fpm: sim.touchdownFpm, hard: true, dmg };
        }
      } else {
        sim.crashed = true;
        sim.hull = 0;
        sim.crashReason = `RUNWAY IMPACT -${Math.round(fpm)} FPM`;
        sim.lastEvent = { type: 'crash', reason: sim.crashReason };
      }
    } else {
      // Off-runway impact
      sim.y = surfaceY + 1.38;
      sim.crashed = true;
      sim.hull = 0;
      sim.crashReason = terrainY <= 0.2 ? 'STALLED INTO SEA' : 'TERRAIN IMPACT';
      sim.lastEvent = { type: 'crash', reason: sim.crashReason };
    }
  }
}
