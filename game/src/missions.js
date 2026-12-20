import * as THREE from 'three';
import { PALETTE, RUNWAY } from './config.js';

export function createMissions(scene) {
  const group = new THREE.Group();
  scene.add(group);

  let currentSortie = null;
  let activeIndex = 0;
  let ringObjects = [];
  let crates = [];
  let dropsCompleted = 0;
  const dropZonePos = new THREE.Vector3(1580, 32, -820);

  // Supply drop target pad on Beacon Reef (Sortie 02)
  const dropPad = new THREE.Mesh(
    new THREE.RingGeometry(12, 22, 28),
    new THREE.MeshBasicMaterial({ color: 0x5be6d8, side: THREE.DoubleSide, transparent: true, opacity: 0.8 })
  );
  dropPad.rotation.x = -Math.PI / 2;
  dropPad.position.set(1580, 33, -820);
  dropPad.visible = false;
  group.add(dropPad);

  // Runway approach gate indicator when returning to land
  const rwyBeacon = new THREE.Group();
  const beaconMat = new THREE.MeshBasicMaterial({
    color: PALETTE.emeraldGlow,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
  });
  const beaconRing = new THREE.Mesh(new THREE.TorusGeometry(24, 1.4, 10, 32), beaconMat);
  beaconRing.rotation.y = Math.PI / 2;
  rwyBeacon.add(beaconRing);
  rwyBeacon.position.set(RUNWAY.centerX - RUNWAY.length * 0.5 - 35, RUNWAY.elevation + 24, RUNWAY.centerZ);
  rwyBeacon.visible = false;
  group.add(rwyBeacon);

  function buildRingMesh(spec, idx) {
    const holder = new THREE.Group();
    holder.position.set(spec.x, spec.y, spec.z);
    holder.rotation.y = THREE.MathUtils.degToRad(-spec.heading);

    const outerMat = new THREE.MeshStandardMaterial({
      color: PALETTE.amber,
      emissive: 0xff8c1a,
      emissiveIntensity: 0.75,
      roughness: 0.3,
      metalness: 0.5,
    });
    const outer = new THREE.Mesh(new THREE.TorusGeometry(spec.radius, 1.75, 12, 36), outerMat);
    holder.add(outer);

    const innerMat = new THREE.MeshBasicMaterial({
      color: 0xffe49e,
      transparent: true,
      opacity: 0.8,
    });
    const inner = new THREE.Mesh(new THREE.TorusGeometry(spec.radius * 0.82, 0.55, 8, 28), innerMat);
    holder.add(inner);

    // 4 directional chevron markers spinning gently around the ring
    const chevrons = new THREE.Group();
    const finGeo = new THREE.ConeGeometry(2.4, 6.2, 4);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const fin = new THREE.Mesh(finGeo, outerMat);
      fin.position.set(Math.cos(a) * (spec.radius + 4.4), Math.sin(a) * (spec.radius + 4.4), 0);
      fin.rotation.z = a + Math.PI / 2;
      chevrons.add(fin);
    }
    holder.add(chevrons);

    group.add(holder);
    return { holder, outerMat, innerMat, chevrons, spec, idx, cleared: false };
  }

  function load(sortie, startIdx = 0) {
    for (const r of ringObjects) group.remove(r.holder);
    for (const c of crates) group.remove(c.mesh);
    ringObjects = [];
    crates = [];
    dropsCompleted = 0;
    currentSortie = sortie;
    activeIndex = Math.max(0, Math.min(sortie.rings.length, startIdx));
    dropPad.visible = sortie.id === 'lighthouse' || sortie.id === 'relay';

    for (let i = 0; i < sortie.rings.length; i++) {
      const obj = buildRingMesh(sortie.rings[i], i);
      // Add luminous additive halo ring for high contrast at thumbnail size
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(sortie.rings[i].radius, 3.4, 8, 36),
        new THREE.MeshBasicMaterial({
          color: 0xffb733,
          transparent: true,
          opacity: 0.24,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      obj.holder.add(halo);
      obj.cleared = i < activeIndex;
      ringObjects.push(obj);
    }
    syncVisuals(0);
  }

  function setProgress(clearedCount) {
    activeIndex = Math.max(0, Math.min(ringObjects.length, clearedCount));
    for (let i = 0; i < ringObjects.length; i++) {
      ringObjects[i].cleared = i < activeIndex;
    }
  }

  // Subtle floating flight-director guide beads between active ring and next ring
  const guideGroup = new THREE.Group();
  const guideBeads = [];
  const beadMat = new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.62 });
  const beadGeo = new THREE.SphereGeometry(2.1, 8, 8);
  for (let i = 0; i < 8; i++) {
    const b = new THREE.Mesh(beadGeo, beadMat);
    guideGroup.add(b);
    guideBeads.push(b);
  }
  group.add(guideGroup);

  function syncVisuals(timeSec) {
    for (let i = 0; i < ringObjects.length; i++) {
      const r = ringObjects[i];
      if (r.cleared) {
        r.holder.visible = false;
      } else if (i === activeIndex) {
        r.holder.visible = true;
        const pulse = 1 + Math.sin(timeSec * 5.2) * 0.045;
        r.holder.scale.setScalar(pulse);
        r.outerMat.color.setHex(0xffb433);
        r.outerMat.emissive.setHex(0xff7711);
        r.outerMat.emissiveIntensity = 1.05;
        r.innerMat.opacity = 0.88;
        r.chevrons.rotation.z = timeSec * 1.1;
      } else {
        r.holder.visible = true;
        r.holder.scale.setScalar(0.94);
        r.outerMat.color.setHex(0x5be6d8);
        r.outerMat.emissive.setHex(0x1f7e82);
        r.outerMat.emissiveIntensity = 0.45;
        r.innerMat.opacity = 0.32;
        r.chevrons.rotation.z = timeSec * 0.35;
      }
    }

    const readyToLand = currentSortie && activeIndex >= ringObjects.length;
    if (activeIndex < ringObjects.length - 1) {
      const a = ringObjects[activeIndex].spec;
      const b = ringObjects[activeIndex + 1].spec;
      guideGroup.visible = true;
      guideBeads.forEach((bead, idx) => {
        const t = ((idx + 1) / (guideBeads.length + 1) + timeSec * 0.08) % 1;
        bead.position.set(
          a.x + (b.x - a.x) * t,
          a.y + (b.y - a.y) * t + Math.sin(t * Math.PI) * 18,
          a.z + (b.z - a.z) * t
        );
      });
    } else {
      guideGroup.visible = false;
    }
    rwyBeacon.visible = Boolean(readyToLand);
    if (readyToLand) {
      const approachWest = currentSortie.id === 'crosswind';
      rwyBeacon.position.x = approachWest
        ? RUNWAY.centerX - RUNWAY.length * 0.5 - 35
        : RUNWAY.centerX + RUNWAY.length * 0.5 + 35;
      rwyBeacon.scale.setScalar(1 + Math.sin(timeSec * 4) * 0.06);
    }
  }

  function checkCapture(sim) {
    if (!currentSortie || activeIndex >= ringObjects.length) return null;
    const target = ringObjects[activeIndex];
    const dx = sim.x - target.spec.x;
    const dy = sim.y - target.spec.y;
    const dz = sim.z - target.spec.z;
    const dist = Math.hypot(dx, dy, dz);
    if (dist <= target.spec.radius + 7.5) {
      target.cleared = true;
      activeIndex += 1;
      const bullseye = dist <= target.spec.radius * 0.52;
      return {
        ringIndex: activeIndex,
        totalRings: ringObjects.length,
        label: target.spec.label,
        pos: target.spec,
        bullseye,
        fuelBonus: currentSortie.ringFuelBonus + (bullseye ? 4 : 0),
        points: bullseye ? 500 : 250,
      };
    }
    return null;
  }

  function dropSupplyCrate(sim) {
    if (!currentSortie || (currentSortie.id !== 'lighthouse' && currentSortie.id !== 'relay') || sim.onGround) return null;
    const mesh = new THREE.Group();
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 2.2, 2.6),
      new THREE.MeshStandardMaterial({ color: 0xf59e28, roughness: 0.5 })
    );
    const chute = new THREE.Mesh(
      new THREE.ConeGeometry(4.2, 3.6, 10, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xfff5e4, side: THREE.DoubleSide })
    );
    chute.position.y = 4.6;
    mesh.add(box, chute);
    mesh.position.set(sim.x, sim.y - 2.2, sim.z);
    group.add(mesh);
    crates.push({ mesh, vx: sim.vx * 0.35, vy: -9.5, vz: sim.vz * 0.35, landed: false });
    return { dropped: true };
  }

  function updateCrates(dt) {
    let hitResult = null;
    for (const c of crates) {
      if (c.landed) continue;
      c.mesh.position.x += c.vx * dt;
      c.mesh.position.y += c.vy * dt;
      c.mesh.position.z += c.vz * dt;
      c.vx *= Math.pow(0.45, dt);
      c.vz *= Math.pow(0.45, dt);
      if (c.mesh.position.y <= 33) {
        c.landed = true;
        const d = Math.hypot(c.mesh.position.x - dropZonePos.x, c.mesh.position.z - dropZonePos.z);
        if (d < 120) {
          dropsCompleted += 1;
          hitResult = { delivered: true, dist: Math.round(d), points: d < 45 ? 800 : 450 };
        } else {
          hitResult = { delivered: false, dist: Math.round(d), points: 0 };
        }
      }
    }
    return hitResult;
  }

  function getTargetInfo(sim) {
    if (!currentSortie) return null;
    const allCleared = activeIndex >= ringObjects.length;
    const tx = allCleared ? RUNWAY.centerX : ringObjects[activeIndex].spec.x;
    const ty = allCleared ? RUNWAY.elevation + 8 : ringObjects[activeIndex].spec.y;
    const tz = allCleared ? RUNWAY.centerZ : ringObjects[activeIndex].spec.z;

    const dx = tx - sim.x;
    const dz = tz - sim.z;
    const dist = Math.hypot(dx, dz);
    const bearingRad = Math.atan2(dx, -dz);
    const bearingDeg = ((Math.round((bearingRad * 180) / Math.PI) % 360) + 360) % 360;

    return {
      allCleared,
      cleared: activeIndex,
      total: ringObjects.length,
      label: allCleared ? 'RETURN & LAND RWY' : ringObjects[activeIndex].spec.label,
      distMeters: Math.round(dist),
      bearingDeg,
      targetPos: { x: tx, y: ty, z: tz },
      rings: ringObjects.map((r) => ({ x: r.spec.x, z: r.spec.z, cleared: r.cleared })),
    };
  }

  return {
    load,
    setProgress,
    syncVisuals,
    checkCapture,
    dropSupplyCrate,
    updateCrates,
    getTargetInfo,
    getDropsCompleted: () => dropsCompleted,
  };
}
