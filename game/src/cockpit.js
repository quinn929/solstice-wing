import * as THREE from 'three';
import { M_TO_FT, MS_TO_FPM, MS_TO_KT } from './config.js';

export function createCockpit(scene) {
  const root = new THREE.Group();
  root.rotation.order = 'YXZ';
  root.visible = false;

  const panelCanvas = document.createElement('canvas');
  panelCanvas.width = 1024;
  panelCanvas.height = 384;
  const ctx = panelCanvas.getContext('2d');
  const panelTex = new THREE.CanvasTexture(panelCanvas);
  panelTex.anisotropy = 4;

  const matteDash = new THREE.MeshStandardMaterial({ color: 0x151922, roughness: 0.94, metalness: 0.12 });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x1e2430, roughness: 0.58, metalness: 0.52 });
  const dashMat = new THREE.MeshBasicMaterial({ map: panelTex });

  // Matte anti-glare shield (no distracting specular bar)
  const glareShield = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.042, 0.42), matteDash);
  glareShield.position.set(0, -0.04, -0.88);
  glareShield.rotation.x = 0.08;
  root.add(glareShield);

  const instrumentBoard = new THREE.Mesh(new THREE.PlaneGeometry(1.44, 0.46), dashMat);
  instrumentBoard.position.set(0, -0.28, -0.92);
  instrumentBoard.rotation.x = -0.14;
  root.add(instrumentBoard);

  const lowerConsole = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.22, 0.44), matteDash);
  lowerConsole.position.set(0, -0.7, -0.82);
  root.add(lowerConsole);

  // Canopy framing posts + top windscreen arch + whiskey compass pod
  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.9, 0.06), frameMat);
    post.position.set(side * 0.87, 0.28, -0.78);
    post.rotation.z = side * 0.22;
    post.rotation.x = -0.2;
    root.add(post);
  }
  const topArch = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.045, 0.06), frameMat);
  topArch.position.set(0, 0.64, -0.64);
  root.add(topArch);

  const compassPod = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.065, 0.08), matteDash);
  compassPod.position.set(0, 0.56, -0.68);
  root.add(compassPod);

  // Subtle nose cowling visible beyond glare shield + front prop blur ring
  const noseHood = new THREE.Mesh(
    new THREE.BoxGeometry(0.74, 0.14, 1.2),
    new THREE.MeshStandardMaterial({ color: 0xc98226, roughness: 0.55, metalness: 0.18 })
  );
  noseHood.position.set(0, -0.24, -1.72);
  noseHood.rotation.x = 0.08;
  root.add(noseHood);

  // Hero prop blur arcs peeking past nose hood (-3.55m ahead of cockpit eye)
  const propBlurA = new THREE.Mesh(
    new THREE.TorusGeometry(0.72, 0.045, 6, 20, Math.PI * 1.15),
    new THREE.MeshBasicMaterial({ color: 0xffe6b8, transparent: true, opacity: 0.42, depthWrite: false })
  );
  propBlurA.position.set(0, 0.02, -3.1);
  propBlurA.rotation.z = 0.5;
  const propBlurB = propBlurA.clone();
  propBlurB.rotation.z = 2.6;
  root.add(propBlurA, propBlurB);

  // Throttle lever handle
  const leverStem = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.15, 8), frameMat);
  leverStem.position.set(0.46, -0.56, -0.78);
  const leverKnob = new THREE.Mesh(
    new THREE.SphereGeometry(0.032, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0xff9a2e })
  );
  leverKnob.position.set(0.46, -0.49, -0.78);
  root.add(leverStem, leverKnob);

  // Dynamic control yoke peeking softly at lower center
  const yokeGroup = new THREE.Group();
  yokeGroup.position.set(0, -0.6, -0.62);
  const yokeBar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.032, 0.03), frameMat);
  const yokeLeft = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.14, 0.036), matteDash);
  yokeLeft.position.set(-0.15, 0.055, 0);
  const yokeRight = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.14, 0.036), matteDash);
  yokeRight.position.set(0.15, 0.055, 0);
  yokeGroup.add(yokeBar, yokeLeft, yokeRight);
  root.add(yokeGroup);

  scene.add(root);

  function drawScrews(cx, cy, r) {
    ctx.fillStyle = '#3a4659';
    for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      ctx.beginPath();
      ctx.arc(cx + dx * (r + 1), cy + dy * (r + 1), 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawAirspeedDial(cx, cy, r, kts) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = '#090f1a';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#39495e';
    ctx.stroke();

    const startA = Math.PI * 0.72;
    const span = Math.PI * 1.56;
    // Aviation speed arcs (white flap, green normal, yellow caution, red Vne)
    const arcs = [
      { a0: 0.2, a1: 0.42, col: '#dce8f5', w: 5 },
      { a0: 0.26, a1: 0.72, col: '#45d483', w: 8 },
      { a0: 0.72, a1: 0.9, col: '#f2c144', w: 8 },
      { a0: 0.9, a1: 1.0, col: '#f04f4f', w: 9 },
    ];
    for (const arc of arcs) {
      ctx.beginPath();
      ctx.arc(cx, cy, r - 12, startA + arc.a0 * span, startA + arc.a1 * span);
      ctx.strokeStyle = arc.col;
      ctx.lineWidth = arc.w;
      ctx.stroke();
    }

    for (let i = 0; i <= 10; i++) {
      const a = startA + (i / 10) * span;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (r - 22), cy + Math.sin(a) * (r - 22));
      ctx.lineTo(cx + Math.cos(a) * (r - 12), cy + Math.sin(a) * (r - 12));
      ctx.strokeStyle = '#c8daee';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    const needleA = startA + Math.max(0, Math.min(1, kts / 195)) * span;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(needleA) * (r - 20), cy + Math.sin(needleA) * (r - 20));
    ctx.strokeStyle = '#fff5dc';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.fillStyle = '#d4e2f0';
    ctx.fill();

    ctx.fillStyle = '#8aa8c7';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('AIRSPEED', cx, cy - r * 0.34);
    ctx.fillStyle = '#6cf0e2';
    ctx.font = 'bold 25px monospace';
    ctx.fillText(`${kts} KT`, cx, cy + r * 0.48);
    ctx.restore();
    drawScrews(cx, cy, r * 0.84);
  }

  function drawHorizon(cx, cy, r, pitchRad, rollRad) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();

    ctx.translate(cx, cy);
    ctx.rotate(-rollRad);
    const pitchOffset = (pitchRad / (Math.PI / 4)) * (r * 0.78);

    ctx.fillStyle = '#1b5d8c';
    ctx.fillRect(-r * 2, -r * 2 + pitchOffset, r * 4, r * 2);
    ctx.fillStyle = '#734224';
    ctx.fillRect(-r * 2, pitchOffset, r * 4, r * 2);

    ctx.strokeStyle = '#ffe9a6';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-r, pitchOffset);
    ctx.lineTo(r, pitchOffset);
    ctx.stroke();

    for (const deg of [-20, -10, 10, 20]) {
      const py = pitchOffset - (deg / 45) * (r * 0.78);
      ctx.strokeStyle = '#e6f2ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-26, py);
      ctx.lineTo(26, py);
      ctx.stroke();
      ctx.fillStyle = '#e6f2ff';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(String(Math.abs(deg)), 30, py + 4);
    }

    // Bank angle arc
    for (const deg of [-45, -30, -20, -10, 0, 10, 20, 30, 45]) {
      const a = -Math.PI / 2 + (deg * Math.PI) / 180;
      const len = deg % 30 === 0 ? 12 : 7;
      ctx.strokeStyle = '#ffdf96';
      ctx.lineWidth = deg === 0 ? 3 : 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (r - 4), Math.sin(a) * (r - 4));
      ctx.lineTo(Math.cos(a) * (r - 4 - len), Math.sin(a) * (r - 4 - len));
      ctx.stroke();
    }
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#475970';
    ctx.stroke();

    // Fixed wings reference
    ctx.strokeStyle = '#ffb838';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx - 38, cy);
    ctx.lineTo(cx - 12, cy);
    ctx.lineTo(cx, cy + 10);
    ctx.lineTo(cx + 12, cy);
    ctx.lineTo(cx + 38, cy);
    ctx.stroke();
    ctx.restore();
    drawScrews(cx, cy, r * 0.84);
  }

  function drawAltimeter(cx, cy, r, altFt) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = '#090f1a';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#39495e';
    ctx.stroke();

    for (let i = 0; i < 20; i++) {
      const a = -Math.PI / 2 + (i / 20) * Math.PI * 2;
      ctx.strokeStyle = i % 2 === 0 ? '#d8e6f5' : '#586e87';
      ctx.lineWidth = i % 2 === 0 ? 2.5 : 1.5;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (r - 16), cy + Math.sin(a) * (r - 16));
      ctx.lineTo(cx + Math.cos(a) * (r - 6), cy + Math.sin(a) * (r - 6));
      ctx.stroke();
    }

    // Baro window
    ctx.fillStyle = '#182436';
    ctx.fillRect(cx + r * 0.24, cy - 11, 52, 22);
    ctx.fillStyle = '#e8f0f8';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('29.92', cx + r * 0.24 + 26, cy + 4);

    const needleA = -Math.PI / 2 + ((altFt % 1000) / 1000) * Math.PI * 2;
    ctx.strokeStyle = '#ffbe4a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(needleA) * (r - 18), cy + Math.sin(needleA) * (r - 18));
    ctx.stroke();

    ctx.fillStyle = '#8aa8c7';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('ALTITUDE', cx, cy - r * 0.34);
    ctx.fillStyle = '#ffeaad';
    ctx.font = 'bold 25px monospace';
    ctx.fillText(`${altFt} FT`, cx, cy + r * 0.48);
    ctx.restore();
    drawScrews(cx, cy, r * 0.84);
  }

  function drawHsiCompass(cx, cy, r, hdgDeg) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = '#090f1a';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#39495e';
    ctx.stroke();

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((-hdgDeg * Math.PI) / 180);
    for (let d = 0; d < 360; d += 15) {
      const a = ((d - 90) * Math.PI) / 180;
      const card = d % 90 === 0;
      ctx.strokeStyle = card ? '#ffca61' : '#6c87a3';
      ctx.lineWidth = card ? 3 : 1.5;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (r - (card ? 18 : 11)), Math.sin(a) * (r - (card ? 18 : 11)));
      ctx.lineTo(Math.cos(a) * (r - 5), Math.sin(a) * (r - 5));
      ctx.stroke();
      if (card) {
        const lbl = d === 0 ? 'N' : d === 90 ? 'E' : d === 180 ? 'S' : 'W';
        const lx = Math.cos(a) * (r - 30);
        const ly = Math.sin(a) * (r - 30);
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate((hdgDeg * Math.PI) / 180);
        ctx.fillStyle = '#fff0d0';
        ctx.font = 'bold 15px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(lbl, 0, 0);
        ctx.restore();
      }
    }
    ctx.restore();

    // Lubber triangle & aircraft center icon
    ctx.fillStyle = '#ff9f2e';
    ctx.beginPath();
    ctx.moveTo(cx, cy - r + 4);
    ctx.lineTo(cx - 7, cy - r + 17);
    ctx.lineTo(cx + 7, cy - r + 17);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#6cf0e2';
    ctx.font = 'bold 23px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${String(hdgDeg).padStart(3, '0')}°`, cx, cy + 44);
    ctx.fillStyle = '#ffdf9e';
    ctx.font = 'bold 13px monospace';
    ctx.fillText('HDG / HSI', cx, cy - 34);
    ctx.restore();
    drawScrews(cx, cy, r * 0.84);
  }

  function updatePanel(sim) {
    // Dark brushed anodized aluminum backdrop
    const grad = ctx.createLinearGradient(0, 0, 0, 384);
    grad.addColorStop(0, '#1e2531');
    grad.addColorStop(1, '#12161f');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 384);

    ctx.strokeStyle = '#334054';
    ctx.lineWidth = 6;
    ctx.strokeRect(5, 5, 1014, 374);

    const kts = Math.round(sim.speed * MS_TO_KT);
    const altFt = Math.round(sim.y * M_TO_FT);
    const hdgDeg = ((Math.round((sim.headingRad * 180) / Math.PI) % 360) + 360) % 360;
    const fpm = Math.round(sim.vy * MS_TO_FPM);

    drawAirspeedDial(136, 158, 102, kts);
    drawHorizon(372, 158, 114, sim.pitch, sim.roll);
    drawAltimeter(608, 158, 102, altFt);
    drawHsiCompass(840, 158, 102, hdgDeg);

    // Bottom avionics & engine status strip
    ctx.fillStyle = '#090e17';
    ctx.fillRect(24, 290, 976, 72);
    ctx.strokeStyle = '#2d3d52';
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 290, 976, 72);

    const bars = [
      { label: 'THR', val: `${Math.round(sim.throttle * 100)}%`, frac: sim.throttle, col: '#ffae38', x: 42 },
      { label: 'FUEL', val: `${Math.round(sim.fuel)}%`, frac: sim.fuel / 100, col: sim.fuel < 25 ? '#ff5555' : '#5ce6d6', x: 242 },
      { label: 'HULL', val: `${Math.round(sim.hull)}%`, frac: sim.hull / 100, col: sim.hull < 40 ? '#ff5555' : '#62f295', x: 442 },
    ];
    for (const b of bars) {
      ctx.fillStyle = '#97b2ce';
      ctx.font = 'bold 16px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`${b.label} ${b.val}`, b.x, 318);
      ctx.fillStyle = '#1b2636';
      ctx.fillRect(b.x, 329, 168, 16);
      ctx.fillStyle = b.col;
      ctx.fillRect(b.x, 329, 168 * Math.max(0, Math.min(1, b.frac)), 16);
    }

    // Radio stack & VSI
    ctx.fillStyle = '#73b3e8';
    ctx.font = 'bold 13px monospace';
    ctx.fillText('COM1 118.45  NAV1 109.70', 642, 316);
    ctx.fillStyle = fpm >= 0 ? '#62f295' : fpm < -500 ? '#ff6259' : '#ffcf66';
    ctx.font = 'bold 21px monospace';
    ctx.fillText(`VS ${fpm >= 0 ? '+' : ''}${fpm} FPM`, 642, 346);

    const lamps = [
      { txt: 'STALL', on: sim.stallWarning, col: '#ff4444', x: 874, y: 312 },
      { txt: 'FLAP', on: sim.flaps, col: '#5ce6d6', x: 874, y: 344 },
    ];
    for (const l of lamps) {
      ctx.fillStyle = l.on ? l.col : '#1a2330';
      ctx.fillRect(l.x, l.y - 16, 102, 24);
      ctx.fillStyle = l.on ? '#081018' : '#526880';
      ctx.font = 'bold 14px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(l.txt, l.x + 51, l.y + 1);
    }

    panelTex.needsUpdate = true;
  }

  function update(sim, active) {
    root.visible = active;
    if (!active) return;
    root.position.set(sim.x, sim.y, sim.z);
    root.rotation.set(sim.pitch, -sim.headingRad, -sim.roll, 'YXZ');
    leverStem.rotation.x = -0.35 + sim.throttle * 0.7;
    leverKnob.position.z = -0.78 + sim.throttle * 0.1;
    yokeGroup.rotation.z = -sim.rollInput * 0.42;
    yokeGroup.position.z = -0.62 - sim.pitchInput * 0.04;
    updatePanel(sim);
  }

  return { root, update };
}
