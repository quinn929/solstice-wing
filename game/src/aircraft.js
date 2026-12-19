import * as THREE from 'three';
import { PALETTE } from './config.js';

export function createAircraft(scene) {
  const root = new THREE.Group();
  root.rotation.order = 'YXZ';

  const bodyMat = new THREE.MeshStandardMaterial({ color: PALETTE.ivory, roughness: 0.38, metalness: 0.18 });
  const accentMat = new THREE.MeshStandardMaterial({ color: PALETTE.amber, roughness: 0.36, metalness: 0.22 });
  const cobaltMat = new THREE.MeshStandardMaterial({ color: PALETTE.cobalt, roughness: 0.4, metalness: 0.25 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x262c36, roughness: 0.5, metalness: 0.6 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x7fd8eb,
    emissive: 0x164254,
    emissiveIntensity: 0.45,
    roughness: 0.12,
    metalness: 0.75,
    transparent: true,
    opacity: 0.76,
  });

  // Main fuselage (nose toward -Z)
  const nose = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.76, 1.8, 12), accentMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 0.05, -2.55);
  root.add(nose);

  const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.72, 12), darkMetal);
  spinner.rotation.x = -Math.PI / 2;
  spinner.position.set(0, 0.06, -3.72);
  root.add(spinner);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.48, 1.24, 3.2), bodyMat);
  cabin.position.set(0, 0.18, -0.2);
  root.add(cabin);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.22, 3.22), cobaltMat);
  stripe.position.set(0, 0.02, -0.2);
  root.add(stripe);

  const aftHull = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.26, 2.1, 10), bodyMat);
  aftHull.rotation.x = Math.PI / 2;
  aftHull.position.set(0, 0.22, 2.3);
  root.add(aftHull);

  const tailCone = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.95, 10), accentMat);
  tailCone.rotation.x = Math.PI / 2;
  tailCone.position.set(0, 0.22, 3.75);
  root.add(tailCone);

  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.32, 8), darkMetal);
  exhaust.rotation.x = Math.PI / 2;
  exhaust.position.set(0, 0.08, 3.4);
  root.add(exhaust);

  // Tinted panoramic canopy + cockpit glow inside
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.72, 2.15), glassMat);
  canopy.position.set(0, 0.74, -0.68);
  root.add(canopy);

  const cowlGlow = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.22, 0.28),
    new THREE.MeshBasicMaterial({ color: 0xffb347 })
  );
  cowlGlow.position.set(0, 0.48, -1.38);
  root.add(cowlGlow);

  // High wing center & outer tapered panels
  const centerWing = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.18, 1.75), bodyMat);
  centerWing.position.set(0, 1.08, -0.15);
  root.add(centerWing);

  const wingStripe = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.19, 0.34), amberMatWithGlow());
  wingStripe.position.set(0, 1.08, -0.45);
  root.add(wingStripe);

  function amberMatWithGlow() {
    return new THREE.MeshStandardMaterial({
      color: PALETTE.amber,
      emissive: 0x5c2c04,
      emissiveIntensity: 0.25,
      roughness: 0.35,
    });
  }

  for (const side of [-1, 1]) {
    const outerWing = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.15, 1.48), bodyMat);
    outerWing.position.set(side * 3.95, 1.15, -0.08);
    outerWing.rotation.z = side * 0.045;
    outerWing.rotation.y = side * -0.06;
    root.add(outerWing);

    const tipPod = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 1.55, 8), cobaltMat);
    tipPod.rotation.x = Math.PI / 2;
    tipPod.position.set(side * 5.65, 1.22, 0.02);
    root.add(tipPod);

    // Wing strut
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.58, 0.14), darkMetal);
    strut.position.set(side * 1.85, 0.42, -0.15);
    strut.rotation.z = side * -0.95;
    root.add(strut);
  }

  // Control surfaces (moving)
  const leftAileron = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.08, 0.36), cobaltMat);
  leftAileron.position.set(-4.35, 1.15, 0.72);
  const rightAileron = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.08, 0.36), cobaltMat);
  rightAileron.position.set(4.35, 1.15, 0.72);

  const leftFlap = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.08, 0.4), accentMat);
  leftFlap.position.set(-1.95, 1.06, 0.76);
  const rightFlap = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.08, 0.4), accentMat);
  rightFlap.position.set(1.95, 1.06, 0.76);
  root.add(leftAileron, rightAileron, leftFlap, rightFlap);

  // Twin tailbooms + stabilizers
  const rudders = [];
  for (const side of [-1, 1]) {
    const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.19, 4.4, 8), bodyMat);
    boom.rotation.x = Math.PI / 2;
    boom.position.set(side * 2.05, 1.04, 2.35);
    root.add(boom);

    const vStab = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.38, 1.05), cobaltMat);
    vStab.position.set(side * 2.05, 1.62, 4.05);
    vStab.rotation.x = -0.18;
    root.add(vStab);

    const rudder = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.24, 0.38), accentMat);
    rudder.position.set(side * 2.05, 1.62, 4.65);
    root.add(rudder);
    rudders.push(rudder);
  }

  const hStab = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.13, 0.92), bodyMat);
  hStab.position.set(0, 2.08, 4.18);
  root.add(hStab);

  const elevator = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.09, 0.34), accentMat);
  elevator.position.set(0, 2.08, 4.72);
  root.add(elevator);

  // Tricycle landing gear & skids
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
    const pant = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.36, 0.85), accentMat);
    pant.position.set(side * 1.24, -1.16, 0.35);
    root.add(leg, wheel, pant);
  }

  // Propeller + blur disc
  const propGroup = new THREE.Group();
  propGroup.position.set(0, 0.06, -3.55);
  const bladeGeo = new THREE.BoxGeometry(0.16, 1.95, 0.05);
  for (let i = 0; i < 3; i++) {
    const blade = new THREE.Mesh(bladeGeo, darkMetal);
    blade.rotation.z = (i * Math.PI * 2) / 3;
    propGroup.add(blade);
  }
  const blurDisc = new THREE.Mesh(
    new THREE.CircleGeometry(1.05, 24),
    new THREE.MeshBasicMaterial({ color: 0xe6dcc8, transparent: true, opacity: 0.24, side: THREE.DoubleSide })
  );
  propGroup.add(blurDisc);
  root.add(propGroup);

  // Navigation lights & landing light
  const portLight = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xff3b3b })
  );
  portLight.position.set(-5.7, 1.24, -0.08);
  const stbdLight = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0x3ef58c })
  );
  stbdLight.position.set(5.7, 1.24, -0.08);
  const tailStrobeMat = new THREE.MeshBasicMaterial({ color: 0xfff4d6 });
  const tailStrobe = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), tailStrobeMat);
  tailStrobe.position.set(0, 2.18, 4.6);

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
  root.add(portLight, stbdLight, tailStrobe, landingBeam);

  // Wingtip anchors for contrails
  const leftTipAnchor = new THREE.Object3D();
  leftTipAnchor.position.set(-5.68, 1.22, 0.72);
  const rightTipAnchor = new THREE.Object3D();
  rightTipAnchor.position.set(5.68, 1.22, 0.72);
  root.add(leftTipAnchor, rightTipAnchor);

  scene.add(root);

  const leftWorld = new THREE.Vector3();
  const rightWorld = new THREE.Vector3();

  function update(sim, dt, timeSec, visible) {
    root.visible = visible;
    root.position.set(sim.x, sim.y, sim.z);
    root.rotation.set(sim.pitch, -sim.headingRad, -sim.roll, 'YXZ');

    const spin = (14 + sim.throttle * 42) * dt;
    propGroup.rotation.z += spin;
    blurDisc.material.opacity = 0.12 + sim.throttle * 0.24;

    leftAileron.rotation.x = sim.rollInput * 0.35;
    rightAileron.rotation.x = -sim.rollInput * 0.35;
    elevator.rotation.x = -sim.pitchInput * 0.38;
    const flapAngle = sim.flaps ? 0.42 : 0;
    leftFlap.rotation.x = flapAngle;
    rightFlap.rotation.x = flapAngle;
    for (const r of rudders) r.rotation.y = sim.yawInput * 0.34;

    const strobeOn = Math.sin(timeSec * 9.5) > 0.65;
    tailStrobeMat.color.setHex(strobeOn ? 0xffffff : 0x5c422c);
    landingBeam.visible = sim.speed > 4 && (sim.altitudeAgl < 160 || sim.flaps);
  }

  function getTipPositions() {
    leftTipAnchor.getWorldPosition(leftWorld);
    rightTipAnchor.getWorldPosition(rightWorld);
    return { left: leftWorld, right: rightWorld };
  }

  return { root, update, getTipPositions };
}
