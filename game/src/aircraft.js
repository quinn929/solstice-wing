import * as THREE from 'three';
import { PALETTE } from './config.js';

export function createAircraft(scene) {
  const root = new THREE.Group();
  root.rotation.order = 'YXZ';

  const bodyMat = new THREE.MeshStandardMaterial({ color: PALETTE.ivory, roughness: 0.34, metalness: 0.22 });
  const accentMat = new THREE.MeshStandardMaterial({ color: PALETTE.amber, roughness: 0.32, metalness: 0.28 });
  const cobaltMat = new THREE.MeshStandardMaterial({ color: PALETTE.cobalt, roughness: 0.38, metalness: 0.26 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x222833, roughness: 0.48, metalness: 0.65 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x86e0f2,
    emissive: 0x1a4c60,
    emissiveIntensity: 0.52,
    roughness: 0.1,
    metalness: 0.8,
    transparent: true,
    opacity: 0.72,
  });

  // Sculpted tapered fuselage
  const nose = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.76, 1.8, 14), accentMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 0.05, -2.55);
  root.add(nose);

  const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.74, 14), darkMetal);
  spinner.rotation.x = -Math.PI / 2;
  spinner.position.set(0, 0.06, -3.72);
  root.add(spinner);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.48, 1.18, 3.2), bodyMat);
  cabin.position.set(0, 0.16, -0.2);
  root.add(cabin);

  // Rounded dorsal spine fairing
  const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.38, 3.6, 12), bodyMat);
  spine.rotation.x = Math.PI / 2;
  spine.position.set(0, 0.64, 1.35);
  root.add(spine);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.22, 3.24), cobaltMat);
  stripe.position.set(0, 0.02, -0.2);
  root.add(stripe);

  const trimLine = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.08, 3.24), accentMat);
  trimLine.position.set(0, 0.18, -0.2);
  root.add(trimLine);

  const aftHull = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.26, 2.2, 12), bodyMat);
  aftHull.rotation.x = Math.PI / 2;
  aftHull.position.set(0, 0.22, 2.3);
  root.add(aftHull);

  const tailCone = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.05, 12), cobaltMat);
  tailCone.rotation.x = Math.PI / 2;
  tailCone.position.set(0, 0.22, 3.85);
  root.add(tailCone);

  const exhaustGlow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.17, 0.34, 10),
    new THREE.MeshBasicMaterial({ color: 0xffa64d })
  );
  exhaustGlow.rotation.x = Math.PI / 2;
  exhaustGlow.position.set(0, 0.08, 3.45);
  root.add(exhaustGlow);

  // Tinted canopy + pilot silhouette + lit cowl glow
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.68, 2.15), glassMat);
  canopy.position.set(0, 0.76, -0.68);
  root.add(canopy);

  const pilotHead = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), darkMetal);
  pilotHead.position.set(0, 0.76, -0.42);
  root.add(pilotHead);

  const cowlGlow = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.2, 0.26),
    new THREE.MeshBasicMaterial({ color: 0xffb347 })
  );
  cowlGlow.position.set(0, 0.48, -1.36);
  root.add(cowlGlow);

  // High wing center & tapered outer panels with swept winglets
  const centerWing = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.18, 1.78), bodyMat);
  centerWing.position.set(0, 1.08, -0.15);
  root.add(centerWing);

  const wingStripe = new THREE.Mesh(
    new THREE.BoxGeometry(11.0, 0.2, 0.32),
    new THREE.MeshStandardMaterial({ color: PALETTE.amber, emissive: 0x6b3204, emissiveIntensity: 0.3, roughness: 0.32 })
  );
  wingStripe.position.set(0, 1.09, -0.46);
  root.add(wingStripe);

  for (const side of [-1, 1]) {
    const outerWing = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.15, 1.48), bodyMat);
    outerWing.position.set(side * 4.02, 1.15, -0.06);
    outerWing.rotation.z = side * 0.048;
    outerWing.rotation.y = side * -0.06;
    root.add(outerWing);

    // Swept vertical winglet
    const winglet = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.92, 0.88), cobaltMat);
    winglet.position.set(side * 5.76, 1.56, 0.08);
    winglet.rotation.z = side * -0.22;
    winglet.rotation.x = -0.26;
    root.add(winglet);

    const wingletTip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.2, 0.82), accentMat);
    wingletTip.position.set(side * 5.84, 1.98, 0.2);
    wingletTip.rotation.z = side * -0.22;
    wingletTip.rotation.x = -0.26;
    root.add(wingletTip);

    const tipPod = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 1.62, 10), cobaltMat);
    tipPod.rotation.x = Math.PI / 2;
    tipPod.position.set(side * 5.72, 1.22, 0.02);
    root.add(tipPod);

    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.62, 0.14), darkMetal);
    strut.position.set(side * 1.85, 0.42, -0.15);
    strut.rotation.z = side * -0.95;
    root.add(strut);
  }

  // Control surfaces
  const leftAileron = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.08, 0.36), cobaltMat);
  leftAileron.position.set(-4.35, 1.15, 0.72);
  const rightAileron = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.08, 0.36), cobaltMat);
  rightAileron.position.set(4.35, 1.15, 0.72);
  const leftFlap = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.08, 0.4), accentMat);
  leftFlap.position.set(-1.95, 1.06, 0.76);
  const rightFlap = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.08, 0.4), accentMat);
  rightFlap.position.set(1.95, 1.06, 0.76);
  root.add(leftAileron, rightAileron, leftFlap, rightFlap);

  // Twin tailbooms with cobalt stripes + stabilizers
  const rudders = [];
  for (const side of [-1, 1]) {
    const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 4.45, 10), bodyMat);
    boom.rotation.x = Math.PI / 2;
    boom.position.set(side * 2.05, 1.04, 2.35);
    root.add(boom);

    const boomBand = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.19, 0.55, 10), accentMat);
    boomBand.rotation.x = Math.PI / 2;
    boomBand.position.set(side * 2.05, 1.04, 3.1);
    root.add(boomBand);

    const vStab = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.44, 1.08), cobaltMat);
    vStab.position.set(side * 2.05, 1.64, 4.05);
    vStab.rotation.x = -0.18;
    root.add(vStab);

    const rudder = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.28, 0.38), accentMat);
    rudder.position.set(side * 2.05, 1.64, 4.66);
    root.add(rudder);
    rudders.push(rudder);
  }

  const hStab = new THREE.Mesh(new THREE.BoxGeometry(4.32, 0.13, 0.94), bodyMat);
  hStab.position.set(0, 2.1, 4.18);
  root.add(hStab);

  const elevator = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.09, 0.34), accentMat);
  elevator.position.set(0, 2.1, 4.74);
  root.add(elevator);

  // Tricycle landing gear + wheel pants
  const noseGear = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.9, 6), darkMetal);
  noseGear.position.set(0, -0.78, -2.1);
  const noseWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.18, 12), darkMetal);
  noseWheel.rotation.z = Math.PI / 2;
  noseWheel.position.set(0, -1.24, -2.1);
  root.add(noseGear, noseWheel);

  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.95, 0.18), darkMetal);
    leg.position.set(side * 1.05, -0.75, 0.35);
    leg.rotation.z = side * 0.26;
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.22, 12), darkMetal);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(side * 1.24, -1.22, 0.35);
    const pant = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.36, 0.88), accentMat);
    pant.position.set(side * 1.24, -1.16, 0.35);
    root.add(leg, wheel, pant);
  }

  // Propeller + blur disc
  const propGroup = new THREE.Group();
  propGroup.position.set(0, 0.06, -3.55);
  const bladeGeo = new THREE.BoxGeometry(0.16, 1.98, 0.05);
  for (let i = 0; i < 3; i++) {
    const blade = new THREE.Mesh(bladeGeo, darkMetal);
    blade.rotation.z = (i * Math.PI * 2) / 3;
    propGroup.add(blade);
  }
  const blurDisc = new THREE.Mesh(
    new THREE.CircleGeometry(1.06, 24),
    new THREE.MeshBasicMaterial({ color: 0xe6dcc8, transparent: true, opacity: 0.24, side: THREE.DoubleSide })
  );
  propGroup.add(blurDisc);
  const propRim = new THREE.Mesh(
    new THREE.TorusGeometry(1.06, 0.055, 6, 24),
    new THREE.MeshBasicMaterial({ color: 0xffc86b, transparent: true, opacity: 0.55 })
  );
  propGroup.add(propRim);
  root.add(propGroup);

  // Navigation lights & anti-collision beacon with additive dusk glow halos
  function makeNavGlow(hex, size) {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    const col = new THREE.Color(hex);
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    g.addColorStop(0, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.35, `rgba(${Math.round(col.r * 255)},${Math.round(col.g * 255)},${Math.round(col.b * 255)},0.65)`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: new THREE.CanvasTexture(c),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    sp.scale.set(size, size, 1);
    return sp;
  }

  const portLight = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), new THREE.MeshBasicMaterial({ color: 0xff3b3b }));
  portLight.position.set(-5.88, 2.02, 0.2);
  const portGlow = makeNavGlow(0xff3838, 2.2);
  portGlow.position.copy(portLight.position);
  const stbdLight = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), new THREE.MeshBasicMaterial({ color: 0x3ef58c }));
  stbdLight.position.set(5.88, 2.02, 0.2);
  const stbdGlow = makeNavGlow(0x3ef58c, 2.2);
  stbdGlow.position.copy(stbdLight.position);
  const tailStrobeMat = new THREE.MeshBasicMaterial({ color: 0xfff4d6 });
  const tailStrobe = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 10), tailStrobeMat);
  tailStrobe.position.set(0, 2.24, 4.58);
  const tailGlow = makeNavGlow(0xfff0c4, 1.9);
  tailGlow.position.copy(tailStrobe.position);
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0xff4242 });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), beaconMat);
  beacon.position.set(2.05, 2.42, 4.18);

  // Soft ground contact shadow oval for runway scenes
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 128;
  shadowCanvas.height = 128;
  const sCtx = shadowCanvas.getContext('2d');
  const sg = sCtx.createRadialGradient(64, 64, 6, 64, 64, 58);
  sg.addColorStop(0, 'rgba(6, 8, 14, 0.62)');
  sg.addColorStop(0.65, 'rgba(6, 8, 14, 0.28)');
  sg.addColorStop(1, 'rgba(6, 8, 14, 0)');
  sCtx.fillStyle = sg;
  sCtx.fillRect(0, 0, 128, 128);
  const groundShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(13.5, 9.5),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shadowCanvas), transparent: true, depthWrite: false })
  );
  groundShadow.rotation.x = -Math.PI / 2;
  groundShadow.position.set(0, -1.28, 0.3);

  const landingBeam = new THREE.Mesh(
    new THREE.ConeGeometry(1.4, 9, 10, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xfff2c2,
      transparent: true,
      opacity: 0.08,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  landingBeam.rotation.x = Math.PI / 2;
  landingBeam.position.set(0, -0.35, -7.2);
  root.add(portLight, portGlow, stbdLight, stbdGlow, tailStrobe, tailGlow, beacon, groundShadow, landingBeam);

  const leftTipAnchor = new THREE.Object3D();
  leftTipAnchor.position.set(-5.86, 2.02, 0.42);
  const rightTipAnchor = new THREE.Object3D();
  rightTipAnchor.position.set(5.86, 2.02, 0.42);
  root.add(leftTipAnchor, rightTipAnchor);

  scene.add(root);

  const leftWorld = new THREE.Vector3();
  const rightWorld = new THREE.Vector3();

  function update(sim, dt, timeSec, visible) {
    root.visible = visible;
    root.position.set(sim.x, sim.y, sim.z);
    root.rotation.set(sim.pitch, -sim.headingRad, -sim.roll, 'YXZ');

    propGroup.rotation.z += (14 + sim.throttle * 44) * dt;
    blurDisc.material.opacity = 0.12 + sim.throttle * 0.24;
    exhaustGlow.scale.setScalar(0.85 + sim.throttle * 0.35);

    leftAileron.rotation.x = sim.rollInput * 0.35;
    rightAileron.rotation.x = -sim.rollInput * 0.35;
    elevator.rotation.x = -sim.pitchInput * 0.38;
    const flapAngle = sim.flaps ? 0.42 : 0;
    leftFlap.rotation.x = flapAngle;
    rightFlap.rotation.x = flapAngle;
    for (const r of rudders) r.rotation.y = sim.yawInput * 0.34;

    const strobeOn = Math.sin(timeSec * 9.5) > 0.6;
    tailStrobeMat.color.setHex(strobeOn ? 0xffffff : 0x5c422c);
    tailGlow.visible = strobeOn;
    beaconMat.color.setHex(Math.sin(timeSec * 5.2) > 0.2 ? 0xff4242 : 0x4b1212);
    groundShadow.visible = sim.altitudeAgl < 24;
    if (groundShadow.visible) {
      groundShadow.position.y = -1.28 - sim.altitudeAgl;
      groundShadow.material.opacity = Math.max(0.05, 1 - sim.altitudeAgl / 24);
    }
    landingBeam.visible = sim.speed > 4 && (sim.altitudeAgl < 160 || sim.flaps);
  }

  function getTipPositions() {
    leftTipAnchor.getWorldPosition(leftWorld);
    rightTipAnchor.getWorldPosition(rightWorld);
    return { left: leftWorld, right: rightWorld };
  }

  return { root, update, getTipPositions };
}
