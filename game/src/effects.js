import * as THREE from 'three';

function createRibbonMesh(scene, colorHex) {
  const maxSeg = 34;
  const positions = new Float32Array((maxSeg + 1) * 2 * 3);
  const alphas = new Float32Array((maxSeg + 1) * 2 * 3);
  const indices = [];
  for (let i = 0; i < maxSeg; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    indices.push(a, b, c, b, d, c);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(alphas, 3));
  geo.setIndex(indices);
  geo.setDrawRange(0, 0);

  const mat = new THREE.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.36,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  scene.add(mesh);

  const baseColor = new THREE.Color(colorHex);
  const points = [];

  function sync() {
    const n = Math.min(points.length, maxSeg + 1);
    if (n < 2) {
      geo.setDrawRange(0, 0);
      return;
    }
    const posArr = geo.attributes.position.array;
    const colArr = geo.attributes.color.array;
    for (let i = 0; i < n; i++) {
      const p = points[points.length - n + i];
      const t = i / (n - 1);
      const halfW = 0.03 + t * 0.13;
      const vi = i * 6;
      posArr[vi] = p.x - halfW;
      posArr[vi + 1] = p.y;
      posArr[vi + 2] = p.z - halfW * 0.4;
      posArr[vi + 3] = p.x + halfW;
      posArr[vi + 4] = p.y;
      posArr[vi + 5] = p.z + halfW * 0.4;

      const fade = Math.pow(t, 1.4);
      colArr[vi] = baseColor.r * fade;
      colArr[vi + 1] = baseColor.g * fade;
      colArr[vi + 2] = baseColor.b * fade;
      colArr[vi + 3] = baseColor.r * fade;
      colArr[vi + 4] = baseColor.g * fade;
      colArr[vi + 5] = baseColor.b * fade;
    }
    geo.attributes.position.needsUpdate = true;
    geo.attributes.color.needsUpdate = true;
    geo.setDrawRange(0, (n - 1) * 6);
  }

  function push(v) {
    points.push(v.clone());
    if (points.length > maxSeg + 1) points.shift();
    sync();
  }

  function clear() {
    points.length = 0;
    geo.setDrawRange(0, 0);
  }

  function seed(tip, backVec) {
    points.length = 0;
    for (let i = 26; i >= 0; i--) {
      points.push(tip.clone().addScaledVector(backVec, i * 2.8));
    }
    sync();
  }

  return { mesh, push, clear, seed };
}

export function createEffects(scene) {
  const leftRibbon = createRibbonMesh(scene, 0xffe8bd);
  const rightRibbon = createRibbonMesh(scene, 0xffe8bd);

  const particles = [];
  const pGeo = new THREE.DodecahedronGeometry(0.95, 0);

  function spawnBurst(pos, colorHex, count = 14, speed = 16, life = 0.9) {
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.92,
      });
      const mesh = new THREE.Mesh(pGeo, mat);
      mesh.position.set(pos.x, pos.y, pos.z);
      const theta = (i / count) * Math.PI * 2;
      const up = 0.25 + ((i * 7) % 10) * 0.1;
      const vx = Math.cos(theta) * speed * (0.5 + (i % 3) * 0.25);
      const vy = up * speed;
      const vz = Math.sin(theta) * speed * (0.5 + (i % 3) * 0.25);
      scene.add(mesh);
      particles.push({ mesh, mat, vx, vy, vz, age: 0, life });
    }
  }

  function clearTrails() {
    leftRibbon.clear();
    rightRibbon.clear();
  }

  function seedStraightTrail(leftTip, rightTip, backVec) {
    leftRibbon.seed(leftTip, backVec);
    rightRibbon.seed(rightTip, backVec);
  }

  function update(sim, tips, showTrails, dt) {
    leftRibbon.mesh.visible = showTrails;
    rightRibbon.mesh.visible = showTrails;

    if (showTrails && sim.speed > 26 && !sim.onGround) {
      leftRibbon.push(tips.left);
      rightRibbon.push(tips.right);
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.age += dt;
      if (p.age >= p.life) {
        scene.remove(p.mesh);
        p.mat.dispose();
        particles.splice(i, 1);
        continue;
      }
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.vy -= 9.5 * dt;
      const t = p.age / p.life;
      p.mat.opacity = 0.92 * (1 - t);
      p.mesh.scale.setScalar(1 + t * 1.45);
    }
  }

  return { spawnBurst, clearTrails, seedStraightTrail, update };
}
