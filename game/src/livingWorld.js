import * as THREE from 'three';

export const THERMALS = [
  { x: -655, z: -130, radius: 58, topY: 240, strength: 6.2 },
  { x: 240, z: 40, radius: 64, topY: 290, strength: 6.8 },
  { x: 1120, z: -260, radius: 70, topY: 320, strength: 7.4 },
];

export function sampleThermalLift(x, y, z) {
  let lift = 0;
  for (const th of THERMALS) {
    if (y > th.topY) continue;
    const d = Math.hypot(x - th.x, z - th.z);
    if (d < th.radius) {
      const f = 1 - d / th.radius;
      const altFade = Math.min(1, (th.topY - y) / 60);
      lift = Math.max(lift, th.strength * f * altFade);
    }
  }
  return lift;
}

function createRivalMesh() {
  const g = new THREE.Group();
  g.rotation.order = 'YXZ';
  const crimson = new THREE.MeshStandardMaterial({ color: 0xc93b3b, roughness: 0.35, metalness: 0.25 });
  const ivory = new THREE.MeshStandardMaterial({ color: 0xf4ecdc, roughness: 0.38, metalness: 0.18 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x222833, roughness: 0.5, metalness: 0.6 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.0, 4.4), crimson);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.6, 10), ivory);
  nose.rotation.x = -Math.PI / 2;
  nose.position.set(0, 0.02, -2.9);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.16, 1.45), ivory);
  wing.position.set(0, 0.65, -0.2);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(9.65, 0.18, 0.32), crimson);
  stripe.position.set(0, 0.66, -0.5);
  const hTail = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.12, 0.8), ivory);
  hTail.position.set(0, 0.9, 2.35);
  const vTailL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.1, 0.9), crimson);
  vTailL.position.set(-1.5, 1.35, 2.35);
  const vTailR = vTailL.clone();
  vTailR.position.x = 1.5;

  const trail = new THREE.Mesh(
    new THREE.PlaneGeometry(0.28, 36),
    new THREE.MeshBasicMaterial({ color: 0xffb3a6, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false })
  );
  trail.rotation.x = Math.PI / 2;
  trail.position.set(0, 0.6, 20.5);

  const strobe = new THREE.Mesh(
    new THREE.SphereGeometry(0.26, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xffdf80 })
  );
  strobe.position.set(0, 1.4, 2.2);

  g.add(body, nose, wing, stripe, hTail, vTailL, vTailR, trail, strobe);
  const prop = new THREE.Mesh(new THREE.CircleGeometry(0.85, 16), new THREE.MeshBasicMaterial({ color: 0xf4e4c8, transparent: true, opacity: 0.3, side: THREE.DoubleSide }));
  prop.position.set(0, 0.02, -3.72);
  g.add(prop);

  // Subtle dark cockpit cap
  const glass = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.52, 1.6), dark);
  glass.position.set(0, 0.5, -0.6);
  g.add(glass);

  return g;
}

export function createLivingWorld(scene) {
  const group = new THREE.Group();
  scene.add(group);

  // 1. Rising thermal updraft helices
  const thermalVisuals = [];
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x6beeff,
    transparent: true,
    opacity: 0.32,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  for (const th of THERMALS) {
    const col = new THREE.Group();
    col.position.set(th.x, 0, th.z);
    const rings = [];
    for (let i = 0; i < 6; i++) {
      const r = new THREE.Mesh(new THREE.TorusGeometry(26 - i * 1.4, 0.85, 6, 28), ringMat);
      r.rotation.x = Math.PI / 2;
      r.position.y = 24 + i * 38;
      col.add(r);
      rings.push(r);
    }
    group.add(col);
    thermalVisuals.push({ th, rings });
  }

  // 2. Rival pace aircraft
  const rival = createRivalMesh();
  group.add(rival);
  let rivalState = { x: -320, y: 122, z: -305, headingRad: THREE.MathUtils.degToRad(62), roll: -0.18, distToPlayer: 145 };

  // 3. Soaring coastal gulls
  const gullMat = new THREE.MeshBasicMaterial({ color: 0xfff5e6, side: THREE.DoubleSide });
  const gulls = [];
  const gullAnchors = [
    { cx: -350, cz: -190, cy: 118, r: 42, sp: 0.52 },
    { cx: -320, cz: -215, cy: 124, r: 36, sp: 0.48 },
    { cx: -290, cz: -165, cy: 112, r: 50, sp: 0.44 },
    { cx: -1620, cz: -55, cy: 74, r: 38, sp: 0.56 },
    { cx: 1580, cz: -790, cy: 96, r: 55, sp: 0.42 },
  ];
  gullAnchors.forEach((a, idx) => {
    const bird = new THREE.Group();
    const lw = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.9), gullMat);
    lw.position.x = -1.6;
    const rw = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.9), gullMat);
    rw.position.x = 1.6;
    bird.add(lw, rw);
    group.add(bird);
    gulls.push({ bird, lw, rw, a, phase: idx * 1.4 });
  });

  // 4. Floating glowing channel buoys/lanterns
  const buoyMat = new THREE.MeshBasicMaterial({ color: 0xffb347 });
  const buoyPositions = [
    [-820, 120],
    [-640, 210],
    [-460, 140],
    [-190, -120],
    [120, -240],
    [680, -480],
    [1180, -640],
  ];
  const buoys = buoyPositions.map(([x, z]) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1.8, 8, 8), buoyMat);
    m.position.set(x, 2.2, z);
    group.add(m);
    return m;
  });

  function update(timeSec, sim, sortie, frozenShotName) {
    // Animate rising thermal rings
    for (const tv of thermalVisuals) {
      tv.rings.forEach((r, i) => {
        const y = ((timeSec * 28 + i * 42) % 230) + 18;
        r.position.y = y;
        const s = 0.8 + Math.sin(timeSec * 1.8 + i) * 0.1;
        r.scale.setScalar(s);
      });
    }

    // Animate gulls
    for (const g of gulls) {
      const ang = timeSec * g.a.sp + g.phase;
      g.bird.position.set(
        g.a.cx + Math.cos(ang) * g.a.r,
        g.a.cy + Math.sin(ang * 1.5) * 4,
        g.a.cz + Math.sin(ang) * g.a.r
      );
      g.bird.rotation.y = -ang;
      const flap = Math.sin(timeSec * 6.5 + g.phase) * 0.45;
      g.lw.rotation.z = flap;
      g.rw.rotation.z = -flap;
    }

    // Bob channel buoys
    buoys.forEach((b, i) => {
      b.position.y = 2.0 + Math.sin(timeSec * 2.2 + i) * 0.6;
    });

    // Rival pace aircraft framing (silhouetted cleanly ahead-right between player and Gate 1 over Runway 27)
    if (frozenShotName === 'flight') {
      rival.visible = true;
      rivalState = {
        x: -648,
        y: 108,
        z: -32,
        headingRad: THREE.MathUtils.degToRad(286),
        roll: -0.26,
        distToPlayer: 231,
      };
    } else if (frozenShotName === 'title' || frozenShotName === 'complete' || frozenShotName === 'crash') {
      rival.visible = false;
    } else if (sortie && sortie.rings.length > 0) {
      rival.visible = true;
      const count = sortie.rings.length;
      const loopT = (timeSec * 0.12) % count;
      const i0 = Math.floor(loopT);
      const i1 = (i0 + 1) % count;
      const f = loopT - i0;
      const r0 = sortie.rings[i0];
      const r1 = sortie.rings[i1];
      const rx = r0.x + (r1.x - r0.x) * f;
      const ry = r0.y + (r1.y - r0.y) * f + 12;
      const rz = r0.z + (r1.z - r0.z) * f;
      const heading = Math.atan2(r1.x - r0.x, -(r1.z - r0.z));
      rivalState = {
        x: rx,
        y: ry,
        z: rz,
        headingRad: heading,
        roll: Math.sin(timeSec * 0.8) * 0.2,
        distToPlayer: Math.round(Math.hypot(rx - sim.x, ry - sim.y, rz - sim.z)),
      };
    } else {
      rival.visible = false;
    }
    rival.position.set(rivalState.x, rivalState.y, rivalState.z);
    rival.rotation.set(0.03, -rivalState.headingRad, -rivalState.roll, 'YXZ');
  }

  return { update, getRivalInfo: () => rivalState };
}
