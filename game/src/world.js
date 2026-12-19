import * as THREE from 'three';
import { ISLANDS, LIGHTHOUSE_POS, PALETTE, RUNWAY } from './config.js';
import { createRng, fbm2D } from './rng.js';

export function getTerrainHeight(x, z) {
  let maxH = -6;
  for (const isl of ISLANDS) {
    const dx = (x - isl.x) / isl.rx;
    const dz = (z - isl.z) / isl.rz;
    const r2 = dx * dx + dz * dz;
    if (r2 > 2.4) continue;

    const falloff = Math.exp(-r2 * 1.65);
    const n1 = fbm2D(x * 0.0026 + isl.seed, z * 0.0026 - isl.seed, isl.seed, 4);
    const n2 = fbm2D(x * 0.0072, z * 0.0072, isl.seed + 19, 3);
    let h = -4.5 + falloff * (isl.height * (0.48 + 0.85 * n1) + 18 * n2);

    if (isl.crater) {
      const dist = Math.sqrt(r2);
      const rim = Math.exp(-Math.pow((dist - 0.36) / 0.14, 2)) * 90;
      const bowl = Math.exp(-Math.pow(dist / 0.22, 2)) * 120;
      h += rim - bowl;
    }

    if (isl.flatRunway) {
      const rx = Math.abs(x - RUNWAY.centerX);
      const rz = Math.abs(z - RUNWAY.centerZ);
      if (rx < 410 && rz < 130) {
        const blendX = Math.max(0, Math.min(1, (410 - rx) / 95));
        const blendZ = Math.max(0, Math.min(1, (130 - rz) / 50));
        const blend = blendX * blendZ;
        h = h * (1 - blend) + RUNWAY.elevation * blend;
      }
    }

    if (h > maxH) maxH = h;
  }
  return maxH;
}

export function isOnRunway(x, z) {
  return (
    Math.abs(x - RUNWAY.centerX) <= RUNWAY.length * 0.5 + 8 &&
    Math.abs(z - RUNWAY.centerZ) <= RUNWAY.width * 0.5 + 4
  );
}

function createSkyDome() {
  const geo = new THREE.SphereGeometry(9500, 40, 28);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const zenith = new THREE.Color(0x162447);
  const mid = new THREE.Color(0x6b3e68);
  const peach = new THREE.Color(0xd96b52);
  const horizon = new THREE.Color(0xffb063);
  const c = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const ny = Math.max(-0.2, Math.min(1, pos.getY(i) / 9500));
    if (ny < 0.1) {
      c.copy(horizon).lerp(peach, Math.max(0, ny / 0.1));
    } else if (ny < 0.28) {
      c.copy(peach).lerp(mid, (ny - 0.1) / 0.18);
    } else {
      c.copy(mid).lerp(zenith, Math.pow((ny - 0.28) / 0.72, 0.78));
    }
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false }));
}

function createSunDisc() {
  const group = new THREE.Group();
  const sun = new THREE.Mesh(
    new THREE.CircleGeometry(410, 40),
    new THREE.MeshBasicMaterial({ color: 0xfff5cf, fog: false })
  );
  group.add(sun);

  const haloCanvas = document.createElement('canvas');
  haloCanvas.width = 256;
  haloCanvas.height = 256;
  const ctx = haloCanvas.getContext('2d');
  const grad = ctx.createRadialGradient(128, 128, 18, 128, 128, 126);
  grad.addColorStop(0, 'rgba(255, 240, 185, 0.92)');
  grad.addColorStop(0.28, 'rgba(255, 190, 110, 0.52)');
  grad.addColorStop(0.62, 'rgba(255, 130, 72, 0.16)');
  grad.addColorStop(1, 'rgba(255, 100, 50, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(haloCanvas), transparent: true, fog: false, depthWrite: false })
  );
  halo.scale.set(3200, 3200, 1);
  group.add(halo);

  group.position.set(5600, 1120, -2550);
  group.lookAt(0, 200, 0);
  return group;
}

function createTerrainMesh() {
  const geo = new THREE.PlaneGeometry(6800, 4600, 172, 118);
  geo.rotateX(-Math.PI / 2);
  geo.translate(450, 0, 120);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const wetSand = new THREE.Color(0xc59a62);
  const sand = new THREE.Color(0xe2c086);
  const grass = new THREE.Color(0x3f6e40);
  const ridge = new THREE.Color(0x4f6845);
  const rock = new THREE.Color(0x63575d);
  const peak = new THREE.Color(0xa6948c);
  const c = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const h = getTerrainHeight(x, z);
    pos.setY(i, h);

    if (h < 1.8) c.copy(wetSand);
    else if (h < 6.2) c.copy(sand).lerp(grass, (h - 1.8) / 4.4);
    else if (h < 76) c.copy(grass).lerp(ridge, (h - 6.2) / 69.8);
    else if (h < 178) c.copy(ridge).lerp(rock, (h - 76) / 102);
    else c.copy(rock).lerp(peak, Math.min(1, (h - 178) / 115));

    const tint = 0.9 + 0.18 * fbm2D(x * 0.015, z * 0.015, 7, 2);
    c.multiplyScalar(tint);
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  return new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0.05, flatShading: true })
  );
}

function createTreesAndStacks(seed) {
  const rng = createRng(seed + 404);
  const group = new THREE.Group();

  // Instanced coastal pines across islands
  const spots = [];
  for (const isl of ISLANDS) {
    const count = isl.flatRunway ? 58 : isl.lighthouse ? 18 : 74;
    for (let i = 0; i < count; i++) {
      const ang = rng() * Math.PI * 2;
      const rad = 0.15 + Math.pow(rng(), 0.72) * 0.72;
      const x = isl.x + Math.cos(ang) * isl.rx * rad;
      const z = isl.z + Math.sin(ang) * isl.rz * rad;
      if (isl.flatRunway && Math.abs(x - RUNWAY.centerX) < 330 && Math.abs(z - RUNWAY.centerZ) < 88) continue;
      if (isl.lighthouse && Math.hypot(x - LIGHTHOUSE_POS.x, z - LIGHTHOUSE_POS.z) < 36) continue;
      const h = getTerrainHeight(x, z);
      if (h < 5.5 || h > 132) continue;
      spots.push({ x, y: h, z, s: 0.75 + rng() * 0.95, rot: rng() * Math.PI * 2 });
    }
  }

  const trunkGeo = new THREE.CylinderGeometry(0.6, 1.0, 6.2, 5);
  trunkGeo.translate(0, 3.1, 0);
  const crownGeo = new THREE.ConeGeometry(4.8, 13.5, 6);
  crownGeo.translate(0, 10.6, 0);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4b382a, roughness: 0.95 });
  const crownMat = new THREE.MeshStandardMaterial({ color: 0x2d5a3b, roughness: 0.85, flatShading: true });

  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, spots.length);
  const crowns = new THREE.InstancedMesh(crownGeo, crownMat, spots.length);
  const dummy = new THREE.Object3D();
  const cTmp = new THREE.Color();
  spots.forEach((p, idx) => {
    dummy.position.set(p.x, p.y - 0.5, p.z);
    dummy.rotation.set(0, p.rot, 0);
    dummy.scale.set(p.s, p.s * (0.9 + (idx % 3) * 0.14), p.s);
    dummy.updateMatrix();
    trunks.setMatrixAt(idx, dummy.matrix);
    crowns.setMatrixAt(idx, dummy.matrix);
    cTmp.setHex(idx % 3 === 0 ? 0x2c5c3c : idx % 3 === 1 ? 0x3a6c40 : 0x284e38);
    crowns.setColorAt(idx, cTmp);
  });
  trunks.instanceMatrix.needsUpdate = true;
  crowns.instanceMatrix.needsUpdate = true;
  if (crowns.instanceColor) crowns.instanceColor.needsUpdate = true;
  group.add(trunks, crowns);

  // Iconic coastal sea stacks in the channel
  const stackMat = new THREE.MeshStandardMaterial({ color: 0x5c5055, roughness: 0.9, flatShading: true });
  const stacks = [
    { x: -160, z: -265, r: 22, h: 48 },
    { x: 185, z: -310, r: 28, h: 66 },
    { x: 760, z: -290, r: 24, h: 52 },
    { x: 1080, z: -560, r: 19, h: 42 },
  ];
  for (const st of stacks) {
    const m = new THREE.Mesh(new THREE.ConeGeometry(st.r, st.h, 7), stackMat);
    m.position.set(st.x, st.h * 0.36 - 4, st.z);
    m.rotation.y = st.r;
    group.add(m);
  }

  return group;
}

function createRunwayTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#242832';
  ctx.fillRect(0, 0, 1024, 128);

  for (let i = 0; i < 800; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect((i * 73) % 1024, (i * 29) % 128, 8, 2);
  }

  // Edge stripes
  ctx.fillStyle = '#f5f0e2';
  ctx.fillRect(8, 6, 1008, 4);
  ctx.fillRect(8, 118, 1008, 4);

  // Threshold piano keys
  for (let y = 16; y <= 104; y += 16) {
    ctx.fillRect(18, y, 38, 8);
    ctx.fillRect(968, y, 38, 8);
  }

  // Aiming point blocks (1000ft markers)
  ctx.fillRect(185, 22, 56, 18);
  ctx.fillRect(185, 88, 56, 18);
  ctx.fillRect(783, 22, 56, 18);
  ctx.fillRect(783, 88, 56, 18);

  // Tire rubber skid marks in touchdown zones
  ctx.fillStyle = 'rgba(10,12,16,0.45)';
  ctx.fillRect(140, 42, 160, 12);
  ctx.fillRect(140, 74, 160, 12);
  ctx.fillRect(724, 42, 160, 12);
  ctx.fillRect(724, 74, 160, 12);

  // Centerline dashes
  ctx.fillStyle = '#f5f0e2';
  for (let x = 138; x < 890; x += 48) {
    ctx.fillRect(x, 61, 26, 6);
  }

  ctx.font = 'bold 42px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.save();
  ctx.translate(94, 64);
  ctx.rotate(Math.PI / 2);
  ctx.fillText('09', 0, 0);
  ctx.restore();

  ctx.save();
  ctx.translate(930, 64);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText('27', 0, 0);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 4;
  return tex;
}

function createRunwayAndAirport(papiLights) {
  const group = new THREE.Group();
  const y = RUNWAY.elevation + 0.08;

  // Taxiway apron beside hangar
  const apron = new THREE.Mesh(
    new THREE.PlaneGeometry(140, 56),
    new THREE.MeshStandardMaterial({ color: 0x2c313b, roughness: 0.85 })
  );
  apron.rotation.x = -Math.PI / 2;
  apron.position.set(RUNWAY.centerX - 30, y - 0.02, RUNWAY.centerZ - 42);
  group.add(apron);

  const stripGeo = new THREE.PlaneGeometry(RUNWAY.length, RUNWAY.width);
  stripGeo.rotateX(-Math.PI / 2);
  const strip = new THREE.Mesh(
    stripGeo,
    new THREE.MeshStandardMaterial({ map: createRunwayTexture(), roughness: 0.76, metalness: 0.12 })
  );
  strip.position.set(RUNWAY.centerX, y, RUNWAY.centerZ);
  group.add(strip);

  const edgeGeo = new THREE.SphereGeometry(0.68, 8, 8);
  const amberMat = new THREE.MeshBasicMaterial({ color: 0xffb83d });
  const whiteMat = new THREE.MeshBasicMaterial({ color: 0xfff5d9 });
  const greenMat = new THREE.MeshBasicMaterial({ color: 0x4df28b });
  const redMat = new THREE.MeshBasicMaterial({ color: 0xff4c4c });

  for (let x = -RUNWAY.length / 2; x <= RUNWAY.length / 2; x += 32) {
    const useAmber = Math.abs(x) > RUNWAY.length / 2 - 90;
    for (const side of [-1, 1]) {
      const bulb = new THREE.Mesh(edgeGeo, useAmber ? amberMat : whiteMat);
      bulb.position.set(RUNWAY.centerX + x, y + 0.55, RUNWAY.centerZ + side * (RUNWAY.width * 0.5 + 1.8));
      group.add(bulb);
    }
  }

  for (let z = -14; z <= 14; z += 7) {
    const westThr = new THREE.Mesh(edgeGeo, greenMat);
    westThr.position.set(RUNWAY.centerX - RUNWAY.length / 2 - 2, y + 0.6, RUNWAY.centerZ + z);
    group.add(westThr);
    const eastThr = new THREE.Mesh(edgeGeo, redMat);
    eastThr.position.set(RUNWAY.centerX + RUNWAY.length / 2 + 2, y + 0.6, RUNWAY.centerZ + z);
    group.add(eastThr);
  }

  // Approach strobe lead-in lights west of Runway 09
  const leadLights = [];
  for (let i = 1; i <= 6; i++) {
    const m = new THREE.MeshBasicMaterial({ color: 0xffc65a });
    const lead = new THREE.Mesh(new THREE.SphereGeometry(1.05, 8, 8), m);
    lead.position.set(RUNWAY.centerX - RUNWAY.length / 2 - i * 36, y + 0.9, RUNWAY.centerZ);
    group.add(lead);
    leadLights.push(m);
  }

  // 4-light PAPI beside Runway 09 touchdown zone
  for (let i = 0; i < 4; i++) {
    const px = RUNWAY.centerX - RUNWAY.length / 2 + 78;
    const pz = RUNWAY.centerZ - RUNWAY.width * 0.5 - 9 - i * 3.8;
    const housing = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, 0.95, 1.9),
      new THREE.MeshStandardMaterial({ color: 0x222833, roughness: 0.6 })
    );
    housing.position.set(px, y + 0.45, pz);
    group.add(housing);

    const lampMat = new THREE.MeshBasicMaterial({ color: i < 2 ? 0xff4444 : 0xffffff });
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.9, 8, 8), lampMat);
    lamp.position.set(px - 0.55, y + 0.92, pz);
    group.add(lamp);
    papiLights.push(lampMat);
  }

  // Hangar with warm illuminated open doorway facing runway
  const hangar = new THREE.Mesh(
    new THREE.BoxGeometry(44, 14, 28),
    new THREE.MeshStandardMaterial({ color: 0x3b4858, roughness: 0.72, metalness: 0.25 })
  );
  hangar.position.set(RUNWAY.centerX - 65, y + 7, RUNWAY.centerZ - 64);
  group.add(hangar);

  const hangarBay = new THREE.Mesh(
    new THREE.PlaneGeometry(32, 9.5),
    new THREE.MeshBasicMaterial({ color: 0xffd185 })
  );
  hangarBay.position.set(RUNWAY.centerX - 65, y + 4.8, RUNWAY.centerZ - 49.9);
  group.add(hangarBay);

  const hangarRoof = new THREE.Mesh(
    new THREE.CylinderGeometry(14.6, 14.6, 46, 16, 1, false, -Math.PI / 2, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0xb0623e, roughness: 0.62 })
  );
  hangarRoof.rotation.z = Math.PI / 2;
  hangarRoof.position.set(RUNWAY.centerX - 65, y + 13.8, RUNWAY.centerZ - 64);
  group.add(hangarRoof);

  // Control tower with glowing cab and spinning radar dish
  const towerBase = new THREE.Mesh(
    new THREE.CylinderGeometry(3.2, 4.4, 24, 8),
    new THREE.MeshStandardMaterial({ color: 0xe3dacb, roughness: 0.78 })
  );
  towerBase.position.set(RUNWAY.centerX + 34, y + 12, RUNWAY.centerZ - 64);
  group.add(towerBase);

  const towerCab = new THREE.Mesh(
    new THREE.CylinderGeometry(6.4, 4.6, 5.5, 8),
    new THREE.MeshBasicMaterial({ color: 0x76f0d8 })
  );
  towerCab.position.set(RUNWAY.centerX + 34, y + 26.5, RUNWAY.centerZ - 64);
  group.add(towerCab);

  const towerCap = new THREE.Mesh(
    new THREE.ConeGeometry(7.6, 3.0, 8),
    new THREE.MeshStandardMaterial({ color: 0x263142, roughness: 0.55 })
  );
  towerCap.position.set(RUNWAY.centerX + 34, y + 30.8, RUNWAY.centerZ - 64);
  group.add(towerCap);

  const radarDish = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 1.3, 0.5),
    new THREE.MeshBasicMaterial({ color: 0xffd585 })
  );
  radarDish.position.set(RUNWAY.centerX + 34, y + 33.4, RUNWAY.centerZ - 64);
  group.add(radarDish);

  // Windsock
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.28, 12, 6),
    new THREE.MeshStandardMaterial({ color: 0xdad5cc })
  );
  pole.position.set(RUNWAY.centerX - 180, y + 6, RUNWAY.centerZ + 28);
  group.add(pole);

  const sock = new THREE.Mesh(
    new THREE.ConeGeometry(1.15, 6.8, 8),
    new THREE.MeshBasicMaterial({ color: 0xff7729 })
  );
  sock.rotation.z = -Math.PI / 2;
  sock.position.set(RUNWAY.centerX - 177, y + 11.4, RUNWAY.centerZ + 28);
  group.add(sock);

  // Seaplane wooden dock + small moored sailboat south of Solstice Airfield
  const pier = new THREE.Mesh(
    new THREE.BoxGeometry(6, 0.9, 54),
    new THREE.MeshStandardMaterial({ color: 0x6b4c32, roughness: 0.9 })
  );
  pier.position.set(RUNWAY.centerX + 60, 1.4, RUNWAY.centerZ + 178);
  group.add(pier);

  const boat = new THREE.Group();
  const hull = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 1.2, 8.8),
    new THREE.MeshStandardMaterial({ color: 0xf4ecdc, roughness: 0.45 })
  );
  const sail = new THREE.Mesh(
    new THREE.ConeGeometry(2.6, 8.2, 3),
    new THREE.MeshStandardMaterial({ color: 0xfff5e4, side: THREE.DoubleSide })
  );
  sail.position.set(0, 4.8, 0.4);
  sail.scale.set(0.18, 1, 1);
  boat.add(hull, sail);
  boat.position.set(RUNWAY.centerX + 76, 0.6, RUNWAY.centerZ + 206);
  group.add(boat);

  return { group, sock, radarDish, leadLights };
}

function createLighthouse() {
  const group = new THREE.Group();
  const baseH = getTerrainHeight(LIGHTHOUSE_POS.x, LIGHTHOUSE_POS.z);
  group.position.set(LIGHTHOUSE_POS.x, baseH - 1, LIGHTHOUSE_POS.z);

  const stripes = [0xf2ead9, 0xd44b34, 0xf2ead9, 0xd44b34, 0xf2ead9];
  for (let i = 0; i < stripes.length; i++) {
    const seg = new THREE.Mesh(
      new THREE.CylinderGeometry(5.6 - i * 0.45, 6.1 - i * 0.45, 8.2, 12),
      new THREE.MeshStandardMaterial({ color: stripes[i], roughness: 0.75 })
    );
    seg.position.y = 4 + i * 8;
    group.add(seg);
  }

  const lantern = new THREE.Mesh(
    new THREE.CylinderGeometry(3.8, 3.8, 5, 12),
    new THREE.MeshBasicMaterial({ color: 0xffe48c })
  );
  lantern.position.y = 45;
  group.add(lantern);

  const cap = new THREE.Mesh(
    new THREE.ConeGeometry(4.5, 4, 12),
    new THREE.MeshStandardMaterial({ color: 0x223044 })
  );
  cap.position.y = 49.5;
  group.add(cap);

  const beamPivot = new THREE.Group();
  beamPivot.position.y = 45;
  const beamGeo = new THREE.ConeGeometry(28, 250, 14, 1, true);
  beamGeo.translate(0, -125, 0);
  beamGeo.rotateX(Math.PI / 2);
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xffe599,
    transparent: true,
    opacity: 0.25,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const beam1 = new THREE.Mesh(beamGeo, beamMat);
  const beam2 = new THREE.Mesh(beamGeo, beamMat);
  beam2.rotation.y = Math.PI;
  beamPivot.add(beam1, beam2);
  group.add(beamPivot);

  return { group, beamPivot };
}

function createClouds(seed) {
  const rng = createRng(seed + 101);
  const group = new THREE.Group();
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xffdfc4,
    emissive: 0x9c5548,
    emissiveIntensity: 0.34,
    roughness: 0.96,
    flatShading: true,
    transparent: true,
    opacity: 0.84,
  });
  const puffGeo = new THREE.DodecahedronGeometry(1, 1);

  for (let i = 0; i < 32; i++) {
    const cluster = new THREE.Group();
    const cx = -2800 + rng() * 6800;
    const cz = -2400 + rng() * 4800;
    const cy = 500 + rng() * 440;
    // Keep clear overhead corridor directly behind cover heading tape
    if (cx > -400 && cx < 300 && cz > -620 && cz < -260) continue;

    const puffs = 3 + Math.floor(rng() * 4);
    for (let p = 0; p < puffs; p++) {
      const m = new THREE.Mesh(puffGeo, cloudMat);
      m.scale.set(60 + rng() * 90, 18 + rng() * 22, 48 + rng() * 78);
      m.position.set((rng() - 0.5) * 145, (rng() - 0.5) * 18, (rng() - 0.5) * 115);
      cluster.add(m);
    }
    cluster.position.set(cx, cy, cz);
    group.add(cluster);
  }
  return group;
}

export function createWorld(scene, seed = 1) {
  scene.background = new THREE.Color(PALETTE.fog);
  scene.fog = new THREE.FogExp2(0xd97d4d, 0.000165);

  const hemi = new THREE.HemisphereLight(0xffd5ad, 0x264163, 1.0);
  scene.add(hemi);

  const sunLight = new THREE.DirectionalLight(0xffd394, 2.35);
  sunLight.position.set(1800, 560, -820);
  scene.add(sunLight);

  const fillLight = new THREE.DirectionalLight(0x7896d6, 0.62);
  fillLight.position.set(-1200, 420, 900);
  scene.add(fillLight);

  scene.add(createSkyDome());
  scene.add(createSunDisc());

  const oceanGeo = new THREE.PlaneGeometry(18000, 18000, 52, 52);
  oceanGeo.rotateX(-Math.PI / 2);
  const oceanBaseY = new Float32Array(oceanGeo.attributes.position.count);
  const oceanMat = new THREE.MeshStandardMaterial({
    color: 0x215478,
    emissive: 0x17344f,
    emissiveIntensity: 0.45,
    roughness: 0.2,
    metalness: 0.78,
    flatShading: true,
  });
  scene.add(new THREE.Mesh(oceanGeo, oceanMat));

  scene.add(createTerrainMesh());
  scene.add(createTreesAndStacks(seed));

  const papiLights = [];
  const airport = createRunwayAndAirport(papiLights);
  scene.add(airport.group);

  const lighthouse = createLighthouse();
  scene.add(lighthouse.group);

  scene.add(createClouds(seed));

  function update(timeSec, windDirDeg, aircraftPos) {
    lighthouse.beamPivot.rotation.y = timeSec * 0.72;
    airport.radarDish.rotation.y = timeSec * 1.9;
    airport.sock.rotation.y = THREE.MathUtils.degToRad(90 - windDirDeg) + Math.sin(timeSec * 3.1) * 0.08;

    // Animated chase sequence on approach lead-in lights
    const strobeIdx = Math.floor(timeSec * 6) % airport.leadLights.length;
    for (let i = 0; i < airport.leadLights.length; i++) {
      airport.leadLights[i].color.setHex(i === airport.leadLights.length - 1 - strobeIdx ? 0xffffff : 0xffb338);
    }

    const pos = oceanGeo.attributes.position;
    for (let i = 0; i < pos.count; i += 2) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      pos.setY(i, oceanBaseY[i] + Math.sin(vx * 0.008 + timeSec * 1.4) * 0.9 + Math.cos(vz * 0.011 - timeSec * 1.1) * 0.7);
    }
    pos.needsUpdate = true;

    if (aircraftPos) {
      const touchX = RUNWAY.centerX - RUNWAY.length * 0.5 + 78;
      const dist = Math.max(40, touchX - aircraftPos.x);
      const altAboveRwy = Math.max(0, aircraftPos.y - RUNWAY.elevation);
      const slopeDeg = THREE.MathUtils.radToDeg(Math.atan2(altAboveRwy, dist));
      const whiteCount = slopeDeg < 2.4 ? 0 : slopeDeg < 3.2 ? 1 : slopeDeg < 4.3 ? 2 : slopeDeg < 5.3 ? 3 : 4;
      for (let i = 0; i < 4; i++) {
        papiLights[i].color.setHex(i < whiteCount ? 0xffffff : 0xff3b3b);
      }
    }
  }

  return { update, getTerrainHeight, isOnRunway };
}
