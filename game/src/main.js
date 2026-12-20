import * as THREE from 'three';
import { SORTIES } from './config.js';
import { createWorld } from './world.js';
import { createLivingWorld } from './livingWorld.js';
import { createAircraft } from './aircraft.js';
import { createCockpit } from './cockpit.js';
import { createMissions } from './missions.js';
import { createFlightState, stepFlightPhysics } from './physics.js';
import { createCameraRig } from './camera.js';
import { createEffects } from './effects.js';
import { createHud } from './hud.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { applyShotState } from './shots.js';

const glCanvas = document.getElementById('gl');
const hudCanvas = document.getElementById('hud');

const renderer = new THREE.WebGLRenderer({
  canvas: glCanvas,
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(62, 16 / 9, 0.25, 16000);

function resize() {
  const w = window.innerWidth || 1280;
  const h = window.innerHeight || 720;
  renderer.setSize(w, h, false);
  camera.aspect = w / Math.max(1, h);
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

const params = new URLSearchParams(window.location.search);
const shotParam = params.get('shot');
const seedParam = Math.max(1, Number(params.get('seed')) || 1);

const world = createWorld(scene, seedParam);
const livingWorld = createLivingWorld(scene);
const aircraft = createAircraft(scene);
const cockpit = createCockpit(scene);
const missions = createMissions(scene);
const cameraRig = createCameraRig(camera);
const effects = createEffects(scene);
const hud = createHud(hudCanvas);
const audio = createAudio();

let selectedSortieIdx = 0;
let currentSortie = SORTIES[0];
let sim = createFlightState(currentSortie);
let gameState = 'title'; // 'title' | 'play' | 'complete' | 'crash'
let paused = false;
let bannerText = '';
let bannerTimer = 0;
let timeSec = 0;
let frozenShot = false;

function showBanner(msg, duration = 2.4) {
  bannerText = msg;
  bannerTimer = duration;
}

function startSortie(idx) {
  selectedSortieIdx = ((idx % SORTIES.length) + SORTIES.length) % SORTIES.length;
  currentSortie = SORTIES[selectedSortieIdx];
  sim = createFlightState(currentSortie);
  missions.load(currentSortie, 0);
  effects.clearTrails();
  cameraRig.setMode('chase');
  cameraRig.snapInstant(sim, 'play');
  gameState = 'play';
  paused = false;
  frozenShot = false;
  showBanner(`${currentSortie.code}: ${currentSortie.name}`, 2.6);
  audio.ensureStarted();
}

function handleAction(action, payload) {
  audio.ensureStarted();
  if (action === 'toggleMute') {
    const m = audio.toggleMute();
    showBanner(m ? 'AUDIO MUTED' : 'AUDIO ENABLED', 1.4);
    return;
  }
  if (action === 'selectSortie') {
    selectedSortieIdx = ((payload % SORTIES.length) + SORTIES.length) % SORTIES.length;
    if (gameState === 'title') {
      currentSortie = SORTIES[selectedSortieIdx];
      sim = createFlightState(currentSortie);
      missions.load(currentSortie, 0);
    } else {
      startSortie(selectedSortieIdx);
    }
    return;
  }
  if (action === 'cycleSortie') {
    const next = (selectedSortieIdx + 1) % SORTIES.length;
    if (gameState === 'title') {
      handleAction('selectSortie', next);
    } else {
      startSortie(next);
    }
    return;
  }
  if (action === 'confirm') {
    if (gameState === 'title' || gameState === 'complete' || gameState === 'crash') {
      startSortie(selectedSortieIdx);
    }
    return;
  }
  if (action === 'restart') {
    startSortie(selectedSortieIdx);
    return;
  }
  if (action === 'nextSortie') {
    startSortie((selectedSortieIdx + 1) % SORTIES.length);
    return;
  }
  if (action === 'toggleCamera' && gameState === 'play') {
    const nextMode = cameraRig.toggleMode();
    showBanner(nextMode === 'cockpit' ? 'COCKPIT VIEW' : 'CHASE VIEW', 1.2);
    return;
  }
  if (action === 'toggleFlaps' && gameState === 'play') {
    sim.flaps = !sim.flaps;
    showBanner(sim.flaps ? 'FLAPS EXTENDED' : 'FLAPS RETRACTED', 1.2);
    return;
  }
  if (action === 'dropSupply' && gameState === 'play') {
    const res = missions.dropSupplyCrate(sim);
    if (res) {
      audio.playRing();
      showBanner('SUPPLY CRATE RELEASED!', 1.8);
    }
    return;
  }
  if (action === 'togglePause' && gameState === 'play') {
    paused = !paused;
    return;
  }
  if (action === 'wheelThrottle' && gameState === 'play') {
    sim.throttle = Math.max(0, Math.min(1, sim.throttle + payload));
    return;
  }
  if (action === 'pointerClick' && payload) {
    const hit = hud.hitTest(payload.x, payload.y);
    if (hit) {
      handleAction(hit.action, hit.payload);
    }
  }
}

const input = createInput(glCanvas, handleAction);

if (shotParam) {
  const staged = applyShotState({
    shot: shotParam,
    seed: seedParam,
    missions,
    cameraRig,
    effects,
    aircraft,
  });
  gameState = staged.gameState;
  currentSortie = staged.sortie;
  sim = staged.sim;
  selectedSortieIdx = staged.selectedSortieIdx;
  frozenShot = true;
} else {
  missions.load(currentSortie, 0);
  cameraRig.snapInstant(sim, 'title');
}

function renderFrame(dt) {
  let braking = false;
  if (!frozenShot) {
    timeSec += dt;
    if (bannerTimer > 0) {
      bannerTimer = Math.max(0, bannerTimer - dt);
      if (bannerTimer === 0) bannerText = '';
    }

    if (gameState === 'play' && !paused) {
      const inp = input.sample();
      braking = inp.brake;
      stepFlightPhysics(sim, inp, currentSortie, dt);

      const captured = missions.checkCapture(sim);
      if (captured) {
        sim.combo = Math.min(4, (sim.combo || 0) + 1);
        sim.bestCombo = Math.max(sim.bestCombo || 0, sim.combo);
        const pts = captured.points * sim.combo;
        sim.score = (sim.score || 0) + pts;
        sim.fuel = Math.min(100, sim.fuel + captured.fuelBonus);
        effects.spawnBurst(captured.pos, captured.bullseye ? 0xffe46b : 0xffb838, 18, 22, 0.85);
        audio.playRing();
        const doneAll = captured.ringIndex >= captured.totalRings;
        showBanner(
          doneAll
            ? `ALL RINGS CLEARED! RETURN & LAND ON RUNWAY`
            : `${captured.bullseye ? 'BULLSEYE! ' : ''}${captured.label} +${pts} (${sim.combo}×)`,
          2.6
        );
      }

      const dropRes = missions.updateCrates(dt);
      if (dropRes) {
        if (dropRes.delivered) {
          sim.score = (sim.score || 0) + dropRes.points;
          showBanner(`CRATE DELIVERED! ${dropRes.dist}M (+${dropRes.points})`, 2.6);
          audio.playRing();
        } else {
          showBanner(`DROP MISSED (${dropRes.dist}M OFF PAD)`, 2.0);
        }
      }

      if (sim.lastEvent) {
        if (sim.lastEvent.type === 'takeoff') {
          showBanner('AIRBORNE — FLY THROUGH AMBER RINGS', 2.2);
        } else if (sim.lastEvent.type === 'touchdown') {
          effects.spawnBurst({ x: sim.x, y: sim.y - 1.2, z: sim.z }, 0xd9d2c4, 10, 8, 0.65);
          audio.playTouchdown(sim.lastEvent.hard);
          const info = missions.getTargetInfo(sim);
          if (info && info.allCleared) {
            sim.landedSafe = true;
            gameState = 'complete';
            showBanner(`SAFE TOUCHDOWN -${sim.lastEvent.fpm} FPM`, 3.0);
          } else if (sim.lastEvent.hard) {
            showBanner(`HARD TOUCHDOWN -${sim.lastEvent.fpm} FPM (-${sim.lastEvent.dmg}% HULL)`, 2.4);
          } else {
            showBanner(`TOUCHDOWN -${sim.lastEvent.fpm} FPM`, 2.0);
          }
        } else if (sim.lastEvent.type === 'crash') {
          effects.spawnBurst({ x: sim.x, y: sim.y, z: sim.z }, 0xff5522, 24, 20, 1.3);
          audio.playCrash();
          gameState = 'crash';
        }
      }

      if (sim.onGround && !sim.crashed && !sim.landedSafe) {
        const info = missions.getTargetInfo(sim);
        if (info && info.allCleared && sim.speed < 18) {
          sim.landedSafe = true;
          gameState = 'complete';
        }
      }
    }

    world.update(timeSec, currentSortie.windDirDeg, sim);
    missions.syncVisuals(timeSec);
    cameraRig.update(sim, gameState, timeSec, dt);
    audio.update(sim, gameState === 'play' && !paused, dt);
  } else {
    world.update(1.4, currentSortie.windDirDeg, sim);
    missions.syncVisuals(1.4);
  }

  const inCockpit = gameState === 'play' && cameraRig.getMode() === 'cockpit';
  livingWorld.update(frozenShot ? 1.4 : timeSec, sim, currentSortie, frozenShot ? shotParam : null);
  aircraft.update(sim, frozenShot ? 0 : dt, frozenShot ? 1.4 : timeSec, !inCockpit);
  cockpit.update(sim, inCockpit);
  if (!frozenShot) {
    effects.update(sim, aircraft.getTipPositions(), !inCockpit && gameState === 'play', dt);
  }

  renderer.render(scene, camera);

  const targetInfo = missions.getTargetInfo(sim);
  let targetScreen = null;
  if (targetInfo && gameState === 'play' && cameraRig.getMode() !== 'cockpit') {
    const p = new THREE.Vector3(targetInfo.targetPos.x, targetInfo.targetPos.y, targetInfo.targetPos.z);
    p.project(camera);
    const w = hudCanvas.clientWidth || 1280;
    const h = hudCanvas.clientHeight || 720;
    targetScreen = {
      x: (p.x * 0.5 + 0.5) * w,
      y: (-p.y * 0.5 + 0.5) * h,
      behind: p.z > 1,
    };
  }
  hud.render({
    sim,
    sortie: currentSortie,
    targetInfo,
    gameState,
    cameraMode: cameraRig.getMode(),
    selectedSortieIdx,
    bannerText: frozenShot ? '' : bannerText,
    paused,
    braking,
    targetScreen,
    rivalInfo: livingWorld.getRivalInfo(),
  });
}

let lastMs = performance.now();
function loop(nowMs) {
  const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastMs) / 1000));
  lastMs = nowMs;
  renderFrame(dt);
  requestAnimationFrame(loop);
}

renderFrame(0.016);
if (!frozenShot) {
  requestAnimationFrame(loop);
}

window.__SOLSTICE_DEBUG__ = {
  getState: () => ({
    gameState,
    cameraMode: cameraRig.getMode(),
    sortieId: currentSortie.id,
    x: Number(sim.x.toFixed(1)),
    y: Number(sim.y.toFixed(1)),
    z: Number(sim.z.toFixed(1)),
    speed: Number(sim.speed.toFixed(1)),
    fuel: Number(sim.fuel.toFixed(1)),
    hull: Number(sim.hull.toFixed(1)),
    onGround: sim.onGround,
    crashed: sim.crashed,
    landedSafe: sim.landedSafe,
    target: missions.getTargetInfo(sim),
  }),
  action: handleAction,
  renderOnce: () => renderFrame(0.016),
};
