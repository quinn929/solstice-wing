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
        sim.x + 11.5 * Math.cos(orbitAngle),
        sim.y + 3.2,
        sim.z + 11.2 + Math.sin(orbitAngle) * 1.4
      );
      desiredLook.set(sim.x - 4.2, sim.y + 1.0, sim.z - 0.5);
      camera.position.copy(desiredPos);
      camera.lookAt(desiredLook);
      return;
    }

    if (gameState === 'complete' || gameState === 'crash') {
      const a = timeSec * 0.25 + 0.45;
      desiredPos.set(
        sim.x + Math.cos(a) * 16.5,
        sim.y + 4.8,
        sim.z + Math.sin(a) * 16.5
      );
      // Look slightly higher than aircraft so aircraft appears cleanly in the lower half below the summary card
      desiredLook.set(sim.x - 3.5, sim.y + 4.2, sim.z);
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

    // Smooth chase camera that never fights the pilot
    const chaseDist = 17.5;
    const chaseHeight = 4.6;
    desiredPos
      .set(sim.x, sim.y, sim.z)
      .addScaledVector(forward, -chaseDist)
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
