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
      if (rx < 380 && rz < 120) {
        const blendX = Math.max(0, Math.min(1, (380 - rx) / 90));
        const blendZ = Math.max(0, Math.min(1, (120 - rz) / 48));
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
  const geo = new THREE.SphereGeometry(9500, 32, 24);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const zenith = new THREE.Color(PALETTE.zenith);
  const mid = new THREE.Color(PALETTE.midSky);
  const horizon = new THREE.Color(PALETTE.horizon);
  const c = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const ny = Math.max(-0.2, Math.min(1, pos.getY(i) / 9500));
    if (ny < 0.24) {
      const t = Math.max(0, ny / 0.24);
      c.copy(horizon).lerp(mid, Math.pow(t, 0.75));
    } else {
      const t = (ny - 0.24) / 0.76;
      c.copy(mid).lerp(zenith, Math.pow(t, 0.8));
    }
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false });
  return new THREE.Mesh(geo, mat);
}

function createSunDisc() {
  const group = new THREE.Group();
  const sunGeo = new THREE.CircleGeometry(430, 32);
  const sunMat = new THREE.MeshBasicMaterial({ color: 0xfff0be, fog: false });
  const sun = new THREE.Mesh(sunGeo, sunMat);
  group.add(sun);

  const haloCanvas = document.createElement('canvas');
  haloCanvas.width = 256;
  haloCanvas.height = 256;
  const ctx = haloCanvas.getContext('2d');
  const grad = ctx.createRadialGradient(128, 128, 14, 128, 128, 126);
  grad.addColorStop(0, 'rgba(255, 232, 165, 0.85)');
  grad.addColorStop(0.38, 'rgba(255, 166, 86, 0.36)');
  grad.addColorStop(1, 'rgba(255, 120, 60, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const haloTex = new THREE.CanvasTexture(haloCanvas);
  const haloMat = new THREE.SpriteMaterial({ map: haloTex, transparent: true, fog: false, depthWrite: false });
  const halo = new THREE.Sprite(haloMat);
  halo.scale.set(2700, 2700, 1);
  group.add(halo);

  group.position.set(5600, 1180, -2550);
  group.lookAt(0, 200, 0);
  return group;
}

function createTerrainMesh() {
  const width = 6800;
  const depth = 4600;
  const segX = 160;
  const segZ = 112;
  const geo = new THREE.PlaneGeometry(width, depth, segX, segZ);
  geo.rotateX(-Math.PI / 2);
  geo.translate(450, 0, 120);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const sand = new THREE.Color(PALETTE.sand);
  const grass = new THREE.Color(PALETTE.grass);
  const ridge = new THREE.Color(0x576749);
  const rock = new THREE.Color(PALETTE.rock);
  const peak = new THREE.Color(PALETTE.peak);
  const c = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const h = getTerrainHeight(x, z);
    pos.setY(i, h);

    if (h < 5.5) {
      c.copy(sand).lerp(grass, Math.max(0, (h - 1.5) / 4));
    } else if (h < 78) {
      c.copy(grass).lerp(ridge, (h - 5.5) / 72.5);
    } else if (h < 185) {
      c.copy(ridge).lerp(rock, (h - 78) / 107);
    } else {
      c.copy(rock).lerp(peak, Math.min(1, (h - 185) / 115));
    }
    const tint = 0.92 + 0.14 * fbm2D(x * 0.015, z * 0.015, 7, 2);
    c.multiplyScalar(tint);
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.9,
    metalness: 0.04,
    flatShading: true,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return mesh;
}

function createRunwayTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#262930';
  ctx.fillRect(0, 0, 1024, 128);

  for (let i = 0; i < 650; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.05)';
    ctx.fillRect((i * 73) % 1024, (i * 29) % 128, 8, 2);
  }

  ctx.fillStyle = '#f2ede0';
  ctx.fillRect(8, 6, 1008, 4);
  ctx.fillRect(8, 118, 1008, 4);

  for (let y = 16; y <= 104; y += 16) {
    ctx.fillRect(18, y, 36, 8);
    ctx.fillRect(970, y, 36, 8);
  }

  for (let x = 135; x < 890; x += 48) {
    ctx.fillRect(x, 61, 26, 6);
  }

  ctx.font = 'bold 42px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.save();
  ctx.translate(92, 64);
  ctx.rotate(Math.PI / 2);
  ctx.fillText('09', 0, 0);
  ctx.restore();

  ctx.save();
  ctx.translate(932, 64);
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

  const stripGeo = new THREE.PlaneGeometry(RUNWAY.length, RUNWAY.width);
  stripGeo.rotateX(-Math.PI / 2);
  const stripMat = new THREE.MeshStandardMaterial({
    map: createRunwayTexture(),
    roughness: 0.78,
    metalness: 0.1,
  });
  const strip = new THREE.Mesh(stripGeo, stripMat);
  strip.position.set(RUNWAY.centerX, y, RUNWAY.centerZ);
  group.add(strip);

  const edgeGeo = new THREE.SphereGeometry(0.65, 8, 8);
  const amberMat = new THREE.MeshBasicMaterial({ color: 0xffb83d });
  const whiteMat = new THREE.MeshBasicMaterial({ color: 0xfff5d9 });
  const greenMat = new THREE.MeshBasicMaterial({ color: 0x4df28b });
  const redMat = new THREE.MeshBasicMaterial({ color: 0xff4c4c });

  for (let x = -RUNWAY.length / 2; x <= RUNWAY.length / 2; x += 36) {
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
  for (let i = 1; i <= 5; i++) {
    const lead = new THREE.Mesh(new THREE.SphereGeometry(0.95, 8, 8), amberMat);
    lead.position.set(RUNWAY.centerX - RUNWAY.length / 2 - i * 38, y + 0.8, RUNWAY.centerZ);
    group.add(lead);
  }

  // 4-light PAPI beside Runway 09 touchdown zone
  for (let i = 0; i < 4; i++) {
    const housing = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 0.9, 1.8),
      new THREE.MeshStandardMaterial({ color: 0x2a2f3a, roughness: 0.6 })
    );
    const px = RUNWAY.centerX - RUNWAY.length / 2 + 78;
    const pz = RUNWAY.centerZ - RUNWAY.width * 0.5 - 9 - i * 3.8;
    housing.position.set(px, y + 0.45, pz);
    group.add(housing);

    const lampMat = new THREE.MeshBasicMaterial({ color: i < 2 ? 0xff4444 : 0xffffff });
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.85, 8, 8), lampMat);
    lamp.position.set(px - 0.5, y + 0.9, pz);
    group.add(lamp);
    papiLights.push(lampMat);
  }

  // Hangar
  const hangar = new THREE.Mesh(
    new THREE.BoxGeometry(44, 15, 30),
    new THREE.MeshStandardMaterial({ color: 0x3b4858, roughness: 0.72, metalness: 0.25 })
  );
  hangar.position.set(RUNWAY.centerX - 65, y + 7.5, RUNWAY.centerZ - 48);
  group.add(hangar);

  const hangarRoof = new THREE.Mesh(
    new THREE.CylinderGeometry(15.5, 15.5, 46, 14, 1, false, -Math.PI / 2, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0xa65f3c, roughness: 0.65 })
  );
  hangarRoof.rotation.z = Math.PI / 2;
  hangarRoof.position.set(RUNWAY.centerX - 65, y + 14.5, RUNWAY.centerZ - 48);
  group.add(hangarRoof);

  // Control tower
  const towerBase = new THREE.Mesh(
    new THREE.CylinderGeometry(3.2, 4.4, 24, 8),
    new THREE.MeshStandardMaterial({ color: 0xd9d2c5, roughness: 0.8 })
  );
  towerBase.position.set(RUNWAY.centerX + 32, y + 12, RUNWAY.centerZ - 58);
  group.add(towerBase);

  const towerCab = new THREE.Mesh(
    new THREE.CylinderGeometry(6.2, 4.6, 5.5, 8),
    new THREE.MeshBasicMaterial({ color: 0x76f0d8 })
  );
  towerCab.position.set(RUNWAY.centerX + 32, y + 26.5, RUNWAY.centerZ - 58);
  group.add(towerCab);

  const towerCap = new THREE.Mesh(
    new THREE.ConeGeometry(7.4, 3.0, 8),
    new THREE.MeshStandardMaterial({ color: 0x263142, roughness: 0.6 })
  );
  towerCap.position.set(RUNWAY.centerX + 32, y + 30.8, RUNWAY.centerZ - 58);
  group.add(towerCap);

  // Windsock pole
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.25, 0.3, 12, 6),
    new THREE.MeshStandardMaterial({ color: 0xdad5cc })
  );
  pole.position.set(RUNWAY.centerX - 180, y + 6, RUNWAY.centerZ + 28);
  group.add(pole);

  const sock = new THREE.Mesh(
    new THREE.ConeGeometry(1.1, 6.5, 8),
    new THREE.MeshBasicMaterial({ color: 0xff7729 })
  );
  sock.rotation.z = -Math.PI / 2;
  sock.position.set(RUNWAY.centerX - 177, y + 11.4, RUNWAY.centerZ + 28);
  group.add(sock);

  return { group, sock };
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
  const beamGeo = new THREE.ConeGeometry(28, 220, 14, 1, true);
  beamGeo.translate(0, -110, 0);
  beamGeo.rotateX(Math.PI / 2);
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xffe08c,
    transparent: true,
    opacity: 0.22,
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
    color: 0xffd7b8,
    emissive: 0x743c44,
    emissiveIntensity: 0.26,
    roughness: 0.95,
    flatShading: true,
    transparent: true,
    opacity: 0.88,
  });
  const puffGeo = new THREE.DodecahedronGeometry(1, 1);

  for (let i = 0; i < 34; i++) {
    const cluster = new THREE.Group();
    const cx = -2800 + rng() * 6800;
    const cz = -2400 + rng() * 4800;
    const cy = 420 + rng() * 460;
    const puffs = 3 + Math.floor(rng() * 4);
    for (let p = 0; p < puffs; p++) {
      const m = new THREE.Mesh(puffGeo, cloudMat);
      const sx = 55 + rng() * 85;
      const sy = 22 + rng() * 28;
      const sz = 45 + rng() * 75;
      m.scale.set(sx, sy, sz);
      m.position.set((rng() - 0.5) * 140, (rng() - 0.5) * 26, (rng() - 0.5) * 110);
      cluster.add(m);
    }
    cluster.position.set(cx, cy, cz);
    group.add(cluster);
  }
  return group;
}

export function createWorld(scene, seed = 1) {
  scene.background = new THREE.Color(PALETTE.fog);
  scene.fog = new THREE.FogExp2(PALETTE.fog, 0.00018);

  const hemi = new THREE.HemisphereLight(0xffcda3, 0x243b59, 0.92);
  scene.add(hemi);

  const sunLight = new THREE.DirectionalLight(0xffd08e, 2.25);
  sunLight.position.set(1800, 560, -820);
  scene.add(sunLight);

  const fillLight = new THREE.DirectionalLight(0x6b88c9, 0.55);
  fillLight.position.set(-1200, 400, 900);
  scene.add(fillLight);

  scene.add(createSkyDome());
  scene.add(createSunDisc());

  // Ocean plane with gentle vertex wave shimmer
  const oceanGeo = new THREE.PlaneGeometry(18000, 18000, 96, 96);
  oceanGeo.rotateX(-Math.PI / 2);
  const oceanBaseY = new Float32Array(oceanGeo.attributes.position.count);
  const oceanMat = new THREE.MeshStandardMaterial({
    color: 0x1d4b6e,
    emissive: 0x142c44,
    emissiveIntensity: 0.42,
    roughness: 0.22,
    metalness: 0.74,
    flatShading: true,
  });
  const ocean = new THREE.Mesh(oceanGeo, oceanMat);
  scene.add(ocean);

  scene.add(createTerrainMesh());

  const papiLights = [];
  const airport = createRunwayAndAirport(papiLights);
  scene.add(airport.group);

  const lighthouse = createLighthouse();
  scene.add(lighthouse.group);

  const clouds = createClouds(seed);
  scene.add(clouds);

  function update(timeSec, windDirDeg, aircraftPos) {
    lighthouse.beamPivot.rotation.y = timeSec * 0.72;
    airport.sock.rotation.y = THREE.MathUtils.degToRad(90 - windDirDeg) + Math.sin(timeSec * 3.1) * 0.08;

    // Gentle ocean wave shimmer
    const pos = oceanGeo.attributes.position;
    for (let i = 0; i < pos.count; i += 2) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      const wave = Math.sin(vx * 0.008 + timeSec * 1.4) * 0.85 + Math.cos(vz * 0.011 - timeSec * 1.1) * 0.65;
      pos.setY(i, oceanBaseY[i] + wave);
    }
    pos.needsUpdate = true;

    // Update PAPI lights relative to Runway 09 glide slope (3.5 degrees)
    if (aircraftPos) {
      const touchX = RUNWAY.centerX - RUNWAY.length * 0.5 + 78;
      const dist = Math.max(40, touchX - aircraftPos.x);
      const altAboveRwy = Math.max(0, aircraftPos.y - RUNWAY.elevation);
      const slopeDeg = THREE.MathUtils.radToDeg(Math.atan2(altAboveRwy, dist));
      // 4 lights left-to-right: too low = 4 red, on slope (3.5..4.5) = 2 red 2 white, too high = 4 white
      const whiteCount = slopeDeg < 2.4 ? 0 : slopeDeg < 3.2 ? 1 : slopeDeg < 4.3 ? 2 : slopeDeg < 5.3 ? 3 : 4;
      for (let i = 0; i < 4; i++) {
        papiLights[i].color.setHex(i < whiteCount ? 0xffffff : 0xff3b3b);
      }
    }
  }

  return { update, getTerrainHeight, isOnRunway };
}
