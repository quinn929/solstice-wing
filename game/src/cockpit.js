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

  const frameMat = new THREE.MeshStandardMaterial({ color: 0x1e2430, roughness: 0.55, metalness: 0.5 });
  const dashMat = new THREE.MeshBasicMaterial({ map: panelTex });

  // Glare shield & cockpit canopy struts (calibrated for 62° FOV cockpit sightline)
  const glareShield = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.045, 0.42), frameMat);
  glareShield.position.set(0, -0.04, -0.88);
  glareShield.rotation.x = 0.08;
  root.add(glareShield);

  const instrumentBoard = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.44), dashMat);
  instrumentBoard.position.set(0, -0.27, -0.92);
  instrumentBoard.rotation.x = -0.14;
  root.add(instrumentBoard);

  const lowerConsole = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.24, 0.44), frameMat);
  lowerConsole.position.set(0, -0.68, -0.82);
  root.add(lowerConsole);

  // Canopy framing posts (kept toward outer edges so runway & ring stay clear)
  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.88, 0.06), frameMat);
    post.position.set(side * 0.86, 0.28, -0.78);
    post.rotation.z = side * 0.22;
    post.rotation.x = -0.2;
    root.add(post);
  }
  const topArch = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.045, 0.06), frameMat);
  topArch.position.set(0, 0.64, -0.64);
  root.add(topArch);

  // Nose cowling visible just past the glare shield
  const noseHood = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.16, 1.25),
    new THREE.MeshStandardMaterial({ color: 0xeba134, roughness: 0.45, metalness: 0.2 })
  );
  noseHood.position.set(0, -0.24, -1.68);
  noseHood.rotation.x = 0.07;
  root.add(noseHood);

  // Throttle lever handle
  const leverStem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.16, 8), frameMat);
  leverStem.position.set(0.42, -0.52, -0.76);
  const leverKnob = new THREE.Mesh(
    new THREE.SphereGeometry(0.034, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0xff9a2e })
  );
  leverKnob.position.set(0.42, -0.44, -0.76);
  root.add(leverStem, leverKnob);

  scene.add(root);

  function drawDial(cx, cy, r, label, valueText, frac, color) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = '#0e1522';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#33465e';
    ctx.stroke();

    // Ticks
    for (let i = 0; i <= 10; i++) {
      const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (r - 12), cy + Math.sin(a) * (r - 12));
      ctx.lineTo(cx + Math.cos(a) * (r - 4), cy + Math.sin(a) * (r - 4));
      ctx.strokeStyle = i % 2 === 0 ? '#9ab6d4' : '#4a627d';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    // Lit arc
    const startA = Math.PI * 0.75;
    const endA = startA + Math.max(0, Math.min(1, frac)) * Math.PI * 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 18, startA, endA);
    ctx.strokeStyle = color;
    ctx.lineWidth = 7;
    ctx.stroke();

    // Needle
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(endA) * (r - 22), cy + Math.sin(endA) * (r - 22));
    ctx.strokeStyle = '#fff5dc';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = '#8faac8';
    ctx.font = 'bold 16px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(label, cx, cy - r * 0.34);

    ctx.fillStyle = '#ffefcc';
    ctx.font = 'bold 26px monospace';
    ctx.fillText(valueText, cx, cy + r * 0.44);
    ctx.restore();
  }

  function drawHorizon(cx, cy, r, pitchRad, rollRad) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();

    ctx.translate(cx, cy);
    ctx.rotate(-rollRad);
    const pitchOffset = (pitchRad / (Math.PI / 4)) * (r * 0.75);

    ctx.fillStyle = '#1f5e8a';
    ctx.fillRect(-r * 2, -r * 2 + pitchOffset, r * 4, r * 2);
    ctx.fillStyle = '#734224';
    ctx.fillRect(-r * 2, pitchOffset, r * 4, r * 2);

    ctx.strokeStyle = '#ffe599';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-r, pitchOffset);
    ctx.lineTo(r, pitchOffset);
    ctx.stroke();

    for (const deg of [-20, -10, 10, 20]) {
      const py = pitchOffset - (deg / 45) * (r * 0.75);
      ctx.strokeStyle = '#d7ecff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-26, py);
      ctx.lineTo(26, py);
      ctx.stroke();
    }
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#48627c';
    ctx.stroke();

    // Fixed aircraft symbol
    ctx.strokeStyle = '#ffb838';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx - 34, cy);
    ctx.lineTo(cx - 12, cy);
    ctx.lineTo(cx, cy + 10);
    ctx.lineTo(cx + 12, cy);
    ctx.lineTo(cx + 34, cy);
    ctx.stroke();
    ctx.restore();
  }

  function updatePanel(sim) {
    ctx.fillStyle = '#121822';
    ctx.fillRect(0, 0, 1024, 384);

    // Subtle bezel border
    ctx.strokeStyle = '#2d3b4e';
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, 1012, 372);

    const kts = Math.round(sim.speed * MS_TO_KT);
    const altFt = Math.round(sim.y * M_TO_FT);
    const hdgDeg = ((Math.round((sim.headingRad * 180) / Math.PI) % 360) + 360) % 360;
    const fpm = Math.round(sim.vy * MS_TO_FPM);

    drawDial(142, 162, 104, 'AIRSPEED', `${kts} KT`, kts / 190, '#5ce6d6');
    drawHorizon(378, 162, 114, sim.pitch, sim.roll);
    drawDial(614, 162, 104, 'ALTITUDE', `${altFt} FT`, (altFt % 2000) / 2000, '#ffba42');
    drawDial(848, 162, 104, 'HEADING', `${String(hdgDeg).padStart(3, '0')}°`, hdgDeg / 360, '#62f295');

    // Bottom status bar (Fuel, Hull, Throttle, VSI, Warnings)
    ctx.fillStyle = '#0b1019';
    ctx.fillRect(28, 294, 968, 66);
    ctx.strokeStyle = '#2a394c';
    ctx.lineWidth = 2;
    ctx.strokeRect(28, 294, 968, 66);

    const bars = [
      { label: 'THR', val: `${Math.round(sim.throttle * 100)}%`, frac: sim.throttle, col: '#ffae38', x: 52 },
      { label: 'FUEL', val: `${Math.round(sim.fuel)}%`, frac: sim.fuel / 100, col: sim.fuel < 25 ? '#ff5555' : '#5ce6d6', x: 268 },
      { label: 'HULL', val: `${Math.round(sim.hull)}%`, frac: sim.hull / 100, col: sim.hull < 40 ? '#ff5555' : '#62f295', x: 484 },
    ];
    for (const b of bars) {
      ctx.fillStyle = '#97b2ce';
      ctx.font = 'bold 17px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`${b.label} ${b.val}`, b.x, 320);
      ctx.fillStyle = '#1b2636';
      ctx.fillRect(b.x, 330, 178, 16);
      ctx.fillStyle = b.col;
      ctx.fillRect(b.x, 330, 178 * Math.max(0, Math.min(1, b.frac)), 16);
    }

    ctx.fillStyle = fpm >= 0 ? '#62f295' : fpm < -500 ? '#ff6259' : '#ffcf66';
    ctx.font = 'bold 21px monospace';
    ctx.fillText(`VS ${fpm >= 0 ? '+' : ''}${fpm} FPM`, 700, 334);

    // Annunciators
    const lamps = [
      { txt: 'STALL', on: sim.stallWarning, col: '#ff4444', x: 874, y: 314 },
      { txt: 'FLAP', on: sim.flaps, col: '#5ce6d6', x: 874, y: 344 },
    ];
    for (const l of lamps) {
      ctx.fillStyle = l.on ? l.col : '#1d2734';
      ctx.fillRect(l.x, l.y - 16, 98, 24);
      ctx.fillStyle = l.on ? '#081018' : '#55687e';
      ctx.font = 'bold 15px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(l.txt, l.x + 49, l.y + 1);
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
    updatePanel(sim);
  }

  return { root, update };
}
