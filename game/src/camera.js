import * as THREE from 'three';

export function createCameraRig(camera) {
  let mode = 'chase'; // 'chase' | 'cockpit'
  const smoothPos = new THREE.Vector3();
  const smoothLook = new THREE.Vector3();
  let initialized = false;

  const forward = new THREE.Vector3();
  const up = new THREE.Vector3();
  const desiredPos = new THREE.Vector3();
  const desiredLook = new THREE.Vector3();
  const euler = new THREE.Euler(0, 0, 0, 'YXZ');

  function setMode(nextMode) {
    mode = nextMode;
  }

  function toggleMode() {
    mode = mode === 'chase' ? 'cockpit' : 'chase';
    return mode;
  }

  function getMode() {
    return mode;
  }

  function reset() {
    initialized = false;
  }

  function update(sim, gameState, timeSec, dt) {
    euler.set(sim.pitch, -sim.headingRad, -sim.roll, 'YXZ');
    forward.set(0, 0, -1).applyEuler(euler);
    up.set(0, 1, 0).applyEuler(euler);

    if (gameState === 'title') {
      // Dramatic low-angle 3/4 front-right view placing the aircraft cleanly in the right half of frame
      const orbitAngle = Math.sin(timeSec * 0.22) * 0.08;
      desiredPos.set(
        sim.x + 9.6 * Math.cos(orbitAngle),
        sim.y + 2.55,
        sim.z + 9.8 + Math.sin(orbitAngle) * 1.1
      );
      desiredLook.set(sim.x - 3.6, sim.y + 1.15, sim.z - 0.4);
      camera.position.copy(desiredPos);
      camera.lookAt(desiredLook);
      return;
    }

    if (gameState === 'complete' || gameState === 'crash') {
      // Frame aircraft on the south-facing front-3/4 view with ocean & volcanic islands behind (away from hangar)
      const a = timeSec * 0.22 - 1.15;
      desiredPos.set(
        sim.x + Math.cos(a) * 12.8,
        sim.y + 3.6,
        sim.z + Math.sin(a) * 12.8
      );
      desiredLook.set(sim.x + 1.8, sim.y + 3.7, sim.z + 1.2);
      if (!initialized) {
        smoothPos.copy(desiredPos);
        smoothLook.copy(desiredLook);
        initialized = true;
      } else {
        const k = 1 - Math.exp(-3.5 * dt);
        smoothPos.lerp(desiredPos, k);
        smoothLook.lerp(desiredLook, k);
      }
      camera.position.copy(smoothPos);
      camera.lookAt(smoothLook);
      return;
    }

    if (mode === 'cockpit') {
      // Pilot eye inside cockpit looking over nose cowling & 3D lit instrument panel
      desiredPos.set(sim.x, sim.y, sim.z).addScaledVector(up, 0.14).addScaledVector(forward, -0.08);
      camera.position.copy(desiredPos);
      camera.rotation.set(sim.pitch - 0.06, -sim.headingRad, -sim.roll, 'YXZ');
      return;
    }

    // Smooth chase camera with subtle bank-offset 3/4 framing & stall buffet shake
    const chaseDist = 15.8 + Math.min(2.4, sim.speed * 0.022);
    const chaseHeight = 4.95;
    const shake = sim.stallWarning ? Math.sin(timeSec * 52) * 0.16 : 0;
    const right = new THREE.Vector3(1, 0, 0).applyEuler(new THREE.Euler(0, -sim.headingRad, 0, 'YXZ'));
    desiredPos
      .set(sim.x, sim.y + shake, sim.z)
      .addScaledVector(forward, -chaseDist)
      .addScaledVector(right, -sim.roll * 11.5)
      .add(new THREE.Vector3(0, chaseHeight, 0));

    desiredLook
      .set(sim.x, sim.y, sim.z)
      .addScaledVector(forward, 34)
      .add(new THREE.Vector3(0, 1.4, 0));

    if (!initialized) {
      smoothPos.copy(desiredPos);
      smoothLook.copy(desiredLook);
      initialized = true;
    } else {
      const posLerp = 1 - Math.exp(-6.5 * dt);
      const lookLerp = 1 - Math.exp(-9.0 * dt);
      smoothPos.lerp(desiredPos, posLerp);
      smoothLook.lerp(desiredLook, lookLerp);
    }

    camera.position.copy(smoothPos);
    camera.lookAt(smoothLook);
  }

  function snapInstant(sim, gameState) {
    initialized = false;
    update(sim, gameState, 0, 1);
  }

  return { setMode, toggleMode, getMode, reset, update, snapInstant };
}
