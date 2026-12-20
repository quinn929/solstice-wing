import * as THREE from 'three';
import { RUNWAY, SORTIES } from './config.js';
import { createFlightState } from './physics.js';

export function applyShotState({ shot, seed, missions, cameraRig, effects, aircraft }) {
  const idx = seed % SORTIES.length;

  if (shot === 'title') {
    const sortie = SORTIES[0];
    const sim = createFlightState(sortie);
    sim.x = -1210;
    sim.y = RUNWAY.elevation + 1.38;
    sim.z = RUNWAY.centerZ;
    sim.headingRad = THREE.MathUtils.degToRad(288);
    sim.throttle = 0.42;
    missions.load(sortie, 0);
    missions.syncVisuals(2.4);
    cameraRig.setMode('chase');
    cameraRig.snapInstant(sim, 'title');
    effects.clearTrails();
    return { gameState: 'title', sortie, sim, selectedSortieIdx: 0 };
  }

  if (shot === 'cockpit') {
    // Dramatic short final approach to Runway 09 with PAPI lights, runway markings & approach ring ahead
    const sortie = SORTIES[2]; // CROSSWIND APPROACH
    const sim = createFlightState(sortie);
    sim.x = -1790;
    sim.y = 66;
    sim.z = -12;
    sim.headingRad = THREE.MathUtils.degToRad(90);
    sim.pitch = -0.048;
    sim.roll = 0.03;
    sim.speed = 44;
    sim.vx = 44;
    sim.vy = -2.1;
    sim.vz = 0;
    sim.throttle = 0.56;
    sim.flaps = true;
    sim.fuel = 81;
    sim.hull = 100;
    sim.altitudeAgl = sim.y - RUNWAY.elevation;
    missions.load(sortie, 2); // SHORT FINAL ring at -1580, 46, -8 ahead of Runway 09!
    missions.syncVisuals(1.6);
    cameraRig.setMode('cockpit');
    cameraRig.snapInstant(sim, 'play');
    effects.clearTrails();
    return { gameState: 'play', sortie, sim, selectedSortieIdx: 2 };
  }

  if (shot === 'complete') {
    const sortie = SORTIES[0];
    const sim = createFlightState(sortie);
    sim.x = RUNWAY.centerX - 40;
    sim.y = RUNWAY.elevation + 1.38;
    sim.z = RUNWAY.centerZ + 4;
    sim.headingRad = THREE.MathUtils.degToRad(90);
    sim.speed = 0;
    sim.throttle = 0.15;
    sim.fuel = 68;
    sim.hull = 98;
    sim.onGround = true;
    sim.landedSafe = true;
    sim.touchdownFpm = 148;
    sim.elapsed = 114.6;
    sim.score = 3450;
    sim.bestCombo = 4;
    missions.load(sortie, sortie.rings.length);
    missions.syncVisuals(4.2);
    cameraRig.setMode('chase');
    cameraRig.snapInstant(sim, 'complete');
    effects.clearTrails();
    return { gameState: 'complete', sortie, sim, selectedSortieIdx: 0 };
  }

  if (shot === 'crash') {
    const sortie = SORTIES[idx];
    const sim = createFlightState(sortie);
    sim.x = 420;
    sim.y = 32;
    sim.z = 210;
    sim.headingRad = THREE.MathUtils.degToRad(115);
    sim.pitch = -0.35;
    sim.roll = 0.72;
    sim.speed = 18;
    sim.hull = 0;
    sim.crashed = true;
    sim.crashReason = 'TERRAIN IMPACT';
    missions.load(sortie, 2);
    missions.syncVisuals(3.0);
    cameraRig.setMode('chase');
    cameraRig.snapInstant(sim, 'crash');
    effects.spawnBurst({ x: sim.x, y: sim.y, z: sim.z }, 0xff5522, 22, 18, 1.2);
    return { gameState: 'crash', sortie, sim, selectedSortieIdx: idx };
  }

  // Default 'flight' (1-flight.jpg COVER SHOT!):
  // Chase view aligned with Runway 27 & giant amber Gate 1 ring straight ahead against the golden sunset sun!
  // Lit runway edge lights, PAPI, control tower & islands visible below; rival aircraft & thermal ahead; full lit HUD.
  const sortie = SORTIES[0];
  const sim = createFlightState(sortie);
  sim.x = -470;
  sim.y = 97;
  sim.z = 104;
  sim.headingRad = THREE.MathUtils.degToRad(288);
  sim.pitch = 0.035;
  sim.roll = -0.24;
  sim.speed = 63;
  sim.vx = Math.sin(sim.headingRad) * sim.speed;
  sim.vy = 1.9;
  sim.vz = -Math.cos(sim.headingRad) * sim.speed;
  sim.throttle = 0.82;
  sim.flaps = false;
  sim.fuel = 86;
  sim.hull = 100;
  sim.score = 1750;
  sim.combo = 2;
  sim.bestCombo = 2;
  sim.altitudeAgl = sim.y - 6;

  missions.load(sortie, 0); // Ring 1 (GATE 1 at -840, 72, -15) dead ahead over Runway 27!
  missions.syncVisuals(1.2);
  aircraft.update(sim, 0.016, 1.2, true);
  const tips = aircraft.getTipPositions();
  const backVec = new THREE.Vector3(-Math.sin(sim.headingRad), -0.02, Math.cos(sim.headingRad));
  effects.seedStraightTrail(tips.left, tips.right, backVec);
  cameraRig.setMode('chase');
  cameraRig.snapInstant(sim, 'play');
  return { gameState: 'play', sortie, sim, selectedSortieIdx: 0 };
}
