import * as THREE from 'three';

export function createEffects(scene) {
  const MAX_TRAIL = 48;
  const leftPoints = [];
  const rightPoints = [];

  const leftGeo = new THREE.BufferGeometry();
  const rightGeo = new THREE.BufferGeometry();
  const trailMat = new THREE.LineBasicMaterial({
    color: 0xfff0d4,
    transparent: true,
    opacity: 0.55,
  });

  const leftLine = new THREE.Line(leftGeo, trailMat);
  const rightLine = new THREE.Line(rightGeo, trailMat);
  leftLine.frustumCulled = false;
  rightLine.frustumCulled = false;
  scene.add(leftLine, rightLine);

  const particles = [];
  const pGeo = new THREE.DodecahedronGeometry(0.9, 0);

  function spawnBurst(pos, colorHex, count = 14, speed = 16, life = 0.9) {
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.9,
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
    leftPoints.length = 0;
    rightPoints.length = 0;
    leftGeo.setFromPoints([]);
    rightGeo.setFromPoints([]);
  }

  function seedStraightTrail(leftTip, rightTip, backVec) {
    leftPoints.length = 0;
    rightPoints.length = 0;
    for (let i = 22; i >= 0; i--) {
      leftPoints.push(leftTip.clone().addScaledVector(backVec, i * 3.2));
      rightPoints.push(rightTip.clone().addScaledVector(backVec, i * 3.2));
    }
    leftGeo.setFromPoints(leftPoints);
    rightGeo.setFromPoints(rightPoints);
  }

  function update(sim, tips, showTrails, dt) {
    leftLine.visible = showTrails;
    rightLine.visible = showTrails;

    if (showTrails && sim.speed > 26 && !sim.onGround) {
      leftPoints.push(tips.left.clone());
      rightPoints.push(tips.right.clone());
      if (leftPoints.length > MAX_TRAIL) leftPoints.shift();
      if (rightPoints.length > MAX_TRAIL) rightPoints.shift();
      leftGeo.setFromPoints(leftPoints);
      rightGeo.setFromPoints(rightPoints);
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
      p.mat.opacity = 0.9 * (1 - t);
      p.mesh.scale.setScalar(1 + t * 1.4);
    }
  }

  return { spawnBurst, clearTrails, seedStraightTrail, update };
}
