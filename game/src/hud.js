import { M_TO_FT, MS_TO_FPM, MS_TO_KT, RUNWAY, SORTIES } from './config.js';

export function createHud(canvas) {
  const ctx = canvas.getContext('2d');
  const hitBoxes = [];

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function fillGlassPanel(x, y, w, h, r = 10, border = 'rgba(255, 198, 112, 0.35)') {
    roundRect(x, y, w, h, r);
    ctx.fillStyle = 'rgba(11, 16, 28, 0.72)';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = border;
    ctx.stroke();
  }

  function drawHeadingTape(w, hdgDeg, targetBearingDeg) {
    const tapeW = 360;
    const x0 = w * 0.5 - tapeW * 0.5;
    const y0 = 14;
    fillGlassPanel(x0, y0, tapeW, 44, 8);

    ctx.save();
    roundRect(x0 + 4, y0 + 2, tapeW - 8, 40, 6);
    ctx.clip();

    const pxPerDeg = 3.2;
    const center = w * 0.5;
    const startDeg = Math.floor(hdgDeg - 55);
    const endDeg = Math.ceil(hdgDeg + 55);

    ctx.textAlign = 'center';
    ctx.font = 'bold 13px monospace';
    for (let d = startDeg; d <= endDeg; d++) {
      if (d % 5 !== 0) continue;
      const dx = (d - hdgDeg) * pxPerDeg;
      const px = center + dx;
      const norm = ((d % 360) + 360) % 360;
      const major = norm % 30 === 0;
      ctx.strokeStyle = major ? '#ffdf9e' : 'rgba(190, 212, 236, 0.45)';
      ctx.lineWidth = major ? 2 : 1.2;
      ctx.beginPath();
      ctx.moveTo(px, y0 + 42);
      ctx.lineTo(px, y0 + (major ? 28 : 34));
      ctx.stroke();

      if (major) {
        const label = norm === 0 ? 'N' : norm === 90 ? 'E' : norm === 180 ? 'S' : norm === 270 ? 'W' : String(norm / 10).padStart(2, '0');
        ctx.fillStyle = '#e7eff8';
        ctx.fillText(label, px, y0 + 20);
      }
    }

    // Target bearing bug
    let diff = ((targetBearingDeg - hdgDeg + 540) % 360) - 180;
    const bugX = Math.max(x0 + 14, Math.min(x0 + tapeW - 14, center + diff * pxPerDeg));
    ctx.fillStyle = '#5be6d8';
    ctx.beginPath();
    ctx.moveTo(bugX, y0 + 42);
    ctx.lineTo(bugX - 7, y0 + 31);
    ctx.lineTo(bugX + 7, y0 + 31);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Digital HDG box centered
    fillGlassPanel(center - 44, y0 + 4, 88, 36, 6, '#ffb845');
    ctx.fillStyle = '#ffe6a8';
    ctx.font = 'bold 21px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${String(Math.round(hdgDeg) % 360).padStart(3, '0')}°`, center, y0 + 23);
  }

  function drawSpeedTape(h, kts, throttle, flaps, brake) {
    const x0 = 18;
    const y0 = h * 0.5 - 115;
    fillGlassPanel(x0, y0, 128, 210, 10);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#8fb3d4';
    ctx.font = 'bold 13px monospace';
    ctx.fillText('AIRSPEED', x0 + 12, y0 + 22);

    ctx.fillStyle = kts < 48 ? '#ff645c' : '#63f0e0';
    ctx.font = 'bold 34px monospace';
    ctx.fillText(String(kts).padStart(3, ' '), x0 + 12, y0 + 60);
    ctx.font = 'bold 15px monospace';
    ctx.fillStyle = '#b9d1e8';
    ctx.fillText('KT', x0 + 84, y0 + 60);

    // Speed bar & PFD tick ladder
    const barX = x0 + 12;
    const barY = y0 + 78;
    ctx.fillStyle = '#182438';
    ctx.fillRect(barX, barY, 104, 12);
    ctx.fillStyle = kts < 48 ? '#ff5555' : '#5be6d8';
    ctx.fillRect(barX, barY, 104 * Math.min(1, kts / 190), 12);
    for (let i = 1; i <= 4; i++) {
      const tx = barX + (i / 5) * 104;
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.fillRect(tx, barY - 2, 1.5, 16);
    }

    // Throttle gauge
    ctx.fillStyle = '#9bb7d4';
    ctx.font = 'bold 13px monospace';
    ctx.fillText(`THR ${Math.round(throttle * 100)}%`, x0 + 12, y0 + 122);
    ctx.fillStyle = '#182438';
    ctx.fillRect(x0 + 12, y0 + 132, 104, 14);
    ctx.fillStyle = '#ffae38';
    ctx.fillRect(x0 + 12, y0 + 132, 104 * throttle, 14);

    // Flaps / Brake status
    ctx.fillStyle = flaps ? '#5be6d8' : '#344459';
    ctx.fillRect(x0 + 12, y0 + 164, 48, 26);
    ctx.fillStyle = flaps ? '#09131d' : '#7f93ab';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('FLAP', x0 + 36, y0 + 181);

    ctx.fillStyle = brake ? '#ffb845' : '#344459';
    ctx.fillRect(x0 + 68, y0 + 164, 48, 26);
    ctx.fillStyle = brake ? '#09131d' : '#7f93ab';
    ctx.fillText('BRK', x0 + 92, y0 + 181);
  }

  function drawAltTape(w, h, altFt, fpm, aglFt) {
    const x0 = w - 154;
    const y0 = h * 0.5 - 115;
    fillGlassPanel(x0, y0, 136, 210, 10);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#8fb3d4';
    ctx.font = 'bold 13px monospace';
    ctx.fillText('ALTITUDE', x0 + 12, y0 + 22);

    ctx.fillStyle = '#ffe5a3';
    ctx.font = 'bold 34px monospace';
    ctx.fillText(String(Math.max(0, altFt)).padStart(4, ' '), x0 + 10, y0 + 60);
    ctx.font = 'bold 14px monospace';
    ctx.fillStyle = '#b9d1e8';
    ctx.fillText('FT', x0 + 100, y0 + 60);

    ctx.fillStyle = '#9bb7d4';
    ctx.font = 'bold 13px monospace';
    ctx.fillText(`AGL ${Math.max(0, aglFt)} FT`, x0 + 12, y0 + 95);

    ctx.fillStyle = '#8fb3d4';
    ctx.fillText('VERT SPD', x0 + 12, y0 + 132);
    ctx.fillStyle = fpm >= 0 ? '#62f295' : fpm < -450 ? '#ff5f56' : '#ffd26b';
    ctx.font = 'bold 20px monospace';
    ctx.fillText(`${fpm >= 0 ? '+' : ''}${fpm}`, x0 + 12, y0 + 160);
    ctx.font = 'bold 12px monospace';
    ctx.fillStyle = '#8fb3d4';
    ctx.fillText('FPM', x0 + 94, y0 + 160);

    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.font = '11px monospace';
    ctx.fillText('[C] VIEW  [F] FLAP', x0 + 10, y0 + 194);
  }

  function drawAttitudeMini(cx, cy, r, pitchRad, rollRad) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();

    ctx.translate(cx, cy);
    ctx.rotate(-rollRad);
    const py = (pitchRad / (Math.PI / 4)) * (r * 0.72);
    ctx.fillStyle = '#1b5f8e';
    ctx.fillRect(-r * 2, -r * 2 + py, r * 4, r * 2);
    ctx.fillStyle = '#7e4726';
    ctx.fillRect(-r * 2, py, r * 4, r * 2);
    ctx.strokeStyle = '#ffdf91';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-r, py);
    ctx.lineTo(r, py);
    ctx.stroke();
    ctx.restore();

    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#4a6684';
    ctx.stroke();

    ctx.strokeStyle = '#ffb845';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 18, cy);
    ctx.lineTo(cx - 6, cy);
    ctx.lineTo(cx, cy + 5);
    ctx.lineTo(cx + 6, cy);
    ctx.lineTo(cx + 18, cy);
    ctx.stroke();

    // Slip-skid inclinometer tube below attitude ball
    ctx.fillStyle = 'rgba(10, 17, 29, 0.9)';
    roundRect(cx - 16, cy + r + 4, 32, 11, 4);
    ctx.fill();
    ctx.strokeStyle = '#4f6c88';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = Math.abs(rollRad) < 0.08 ? '#62f295' : '#ffd166';
    ctx.beginPath();
    ctx.arc(cx, cy + r + 9.5, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawArcMeter(cx, cy, r, label, pct, color) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, Math.PI * 0.75, Math.PI * 2.25);
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#1d293b';
    ctx.stroke();

    const end = Math.PI * 0.75 + Math.max(0, Math.min(1, pct / 100)) * Math.PI * 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r, Math.PI * 0.75, end);
    ctx.lineWidth = 7;
    ctx.strokeStyle = color;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#97b5d4';
    ctx.font = 'bold 11px monospace';
    ctx.fillText(label, cx, cy - 6);
    ctx.fillStyle = '#f8f2e4';
    ctx.font = 'bold 16px monospace';
    ctx.fillText(`${Math.round(pct)}%`, cx, cy + 13);
  }

  function drawMiniRadar(cx, cy, r, sim, targetInfo) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = '#0a1522';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#3a5875';
    ctx.stroke();
    ctx.clip();

    const scale = r / 2600;
    ctx.translate(cx, cy);
    ctx.rotate(-sim.headingRad);

    // Runway marker
    const rdx = (RUNWAY.centerX - sim.x) * scale;
    const rdz = (RUNWAY.centerZ - sim.z) * scale;
    ctx.strokeStyle = '#62f295';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(rdx - 6, rdz);
    ctx.lineTo(rdx + 6, rdz);
    ctx.stroke();

    if (targetInfo) {
      for (const ring of targetInfo.rings) {
        if (ring.cleared) continue;
        const rx = (ring.x - sim.x) * scale;
        const rz = (ring.z - sim.z) * scale;
        ctx.fillStyle = '#ffae38';
        ctx.beginPath();
        ctx.arc(rx, rz, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      const tx = (targetInfo.targetPos.x - sim.x) * scale;
      const tz = (targetInfo.targetPos.z - sim.z) * scale;
      ctx.strokeStyle = '#5be6d8';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(tx, tz, 5.5, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // Own aircraft triangle
    ctx.fillStyle = '#fff5dc';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 6);
    ctx.lineTo(cx - 4.5, cy + 5);
    ctx.lineTo(cx + 4.5, cy + 5);
    ctx.closePath();
    ctx.fill();
  }

  function drawInstrumentPod(w, h, sim, targetInfo) {
    const podW = 474;
    const podH = 104;
    const x0 = w * 0.5 - podW * 0.5;
    const y0 = h - podH - 12;
    fillGlassPanel(x0, y0, podW, podH, 14, 'rgba(255, 198, 112, 0.45)');

    drawAttitudeMini(x0 + 60, y0 + 52, 40, sim.pitch, sim.roll);
    drawArcMeter(x0 + 154, y0 + 54, 33, 'FUEL', sim.fuel, sim.fuel < 25 ? '#ff5555' : '#5be6d8');
    drawArcMeter(x0 + 242, y0 + 54, 33, 'HULL', sim.hull, sim.hull < 40 ? '#ff5555' : '#62f295');
    drawMiniRadar(x0 + 334, y0 + 52, 40, sim, targetInfo);

    // Annunciator lamps
    const lamps = [
      { txt: 'NAV', on: true, col: '#62f295' },
      { txt: 'APPR', on: Boolean(targetInfo && targetInfo.allCleared), col: '#ffae38' },
      { txt: 'STALL', on: sim.stallWarning, col: '#ff4d4d' },
    ];
    lamps.forEach((l, idx) => {
      const lx = x0 + 392;
      const ly = y0 + 16 + idx * 26;
      ctx.fillStyle = l.on ? l.col : '#1a2535';
      ctx.fillRect(lx, ly, 66, 20);
      ctx.fillStyle = l.on ? '#081018' : '#566d85';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(l.txt, lx + 33, ly + 14);
    });
  }

  function drawTitleOverlay(w, h, selectedIdx) {
    hitBoxes.length = 0;

    // Left hero title card keeping aircraft & runway clear on the right
    const cardW = 470;
    const x0 = 28;
    const y0 = 28;
    fillGlassPanel(x0, y0, cardW, h - 56, 16, 'rgba(255, 190, 96, 0.52)');

    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffba4d';
    ctx.font = 'bold 13px monospace';
    ctx.fillText('ARCHIPELAGO SHORT-TAKEOFF AVIATION', x0 + 26, y0 + 38);

    ctx.fillStyle = '#fff5e0';
    ctx.font = 'bold 40px system-ui, sans-serif';
    ctx.fillText('SOLSTICE WING', x0 + 24, y0 + 82);

    ctx.fillStyle = '#9fd7e8';
    ctx.font = '600 18px system-ui, sans-serif';
    ctx.fillText('ARCHIPELAGO RUN', x0 + 26, y0 + 109);

    ctx.fillStyle = '#cfdbe8';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText('5 sorties · 28 rings · thermals · drops · crosswind ILS', x0 + 26, y0 + 134);

    // 5 Sortie Cards
    SORTIES.forEach((s, idx) => {
      const cy = y0 + 152 + idx * 82;
      const cw = cardW - 52;
      const ch = 72;
      const active = idx === selectedIdx;
      roundRect(x0 + 26, cy, cw, ch, 9);
      ctx.fillStyle = active ? 'rgba(255, 174, 56, 0.22)' : 'rgba(20, 29, 46, 0.74)';
      ctx.fill();
      ctx.lineWidth = active ? 2.2 : 1.2;
      ctx.strokeStyle = active ? '#ffb845' : 'rgba(130, 165, 198, 0.32)';
      ctx.stroke();

      hitBoxes.push({ action: 'selectSortie', payload: idx, x: x0 + 26, y: cy, w: cw, h: ch });

      ctx.fillStyle = active ? '#ffcb6b' : '#8cb0d4';
      ctx.font = 'bold 11px monospace';
      ctx.fillText(`${s.code} · WIND ${s.windKnots} KT · FUEL ${s.startFuel}% · ${s.rings.length} RINGS`, x0 + 42, cy + 19);

      ctx.fillStyle = '#fff5e0';
      ctx.font = 'bold 18px system-ui, sans-serif';
      ctx.fillText(s.name, x0 + 42, cy + 41);

      ctx.fillStyle = '#c0d1e2';
      ctx.font = '12px system-ui, sans-serif';
      ctx.fillText(s.subtitle, x0 + 42, cy + 60);
    });

    // Fly button
    const btnY = h - 114;
    const btnW = cardW - 52;
    roundRect(x0 + 26, btnY, btnW, 48, 10);
    ctx.fillStyle = '#f59e28';
    ctx.fill();
    hitBoxes.push({ action: 'confirm', x: x0 + 26, y: btnY, w: btnW, h: 48 });

    ctx.fillStyle = '#121622';
    ctx.font = 'bold 19px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('LAUNCH SORTIE  [ ENTER ]', x0 + 26 + btnW * 0.5, btnY + 30);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#9bb5cf';
    ctx.font = 'bold 11px monospace';
    ctx.fillText('W/S Pitch · A/D Roll · Shift/Ctrl Thr · G Drop · C View', x0 + 26, h - 46);
  }

  function drawResultOverlay(w, h, gameState, sim, sortie, targetInfo) {
    hitBoxes.length = 0;
    const cw = 520;
    const ch = 318;
    const x0 = w * 0.5 - cw * 0.5;
    const y0 = 38;
    const ok = gameState === 'complete';

    fillGlassPanel(x0, y0, cw, ch, 16, ok ? '#62f295' : '#ff5555');

    ctx.textAlign = 'center';
    ctx.fillStyle = ok ? '#62f295' : '#ff6b63';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(ok ? `${sortie.code} · SAFE TOUCHDOWN` : `${sortie.code} · AIRCRAFT LOST`, w * 0.5, y0 + 34);

    ctx.fillStyle = '#fff5e0';
    ctx.font = 'bold 32px system-ui, sans-serif';
    ctx.fillText(ok ? 'SORTIE COMPLETE' : sim.crashReason || 'CRASH LANDING', w * 0.5, y0 + 72);

    if (ok) {
      const stars =
        sim.touchdownFpm <= 220 && sim.hull >= 95 ? 3 : sim.touchdownFpm <= 360 && sim.hull >= 75 ? 2 : 1;
      ctx.fillStyle = '#ffcb47';
      ctx.font = 'bold 26px sans-serif';
      ctx.fillText('★'.repeat(stars) + '☆'.repeat(3 - stars), w * 0.5, y0 + 108);
      if (stars === 3) {
        fillGlassPanel(w * 0.5 + 72, y0 + 88, 86, 24, 6, '#62f295');
        ctx.fillStyle = '#62f295';
        ctx.font = 'bold 12px monospace';
        ctx.fillText('S-GRADE', w * 0.5 + 115, y0 + 104);
      }
    } else {
      ctx.fillStyle = '#d3b6b2';
      ctx.font = '15px system-ui, sans-serif';
      ctx.fillText('Control airspeed above stall and flare gently onto the runway.', w * 0.5, y0 + 106);
    }

    const stats = [
      { k: 'SCORE', v: String(sim.score || 0) },
      { k: 'TOUCHDOWN', v: ok ? `-${sim.touchdownFpm} FPM` : 'IMPACT' },
      { k: 'RINGS', v: `${targetInfo ? targetInfo.cleared : 0} / ${sortie.rings.length}` },
      { k: 'FUEL LEFT', v: `${Math.round(sim.fuel)}%` },
      { k: 'HULL', v: `${Math.round(sim.hull)}%` },
    ];
    const colW = (cw - 56) / stats.length;
    stats.forEach((st, i) => {
      const sx = x0 + 28 + colW * (i + 0.5);
      fillGlassPanel(x0 + 28 + colW * i + 3, y0 + 132, colW - 6, 82, 8, 'rgba(130,165,198,0.28)');
      ctx.fillStyle = '#8eb0d1';
      ctx.font = 'bold 11px monospace';
      ctx.fillText(st.k, sx, y0 + 158);
      ctx.fillStyle = '#fff5e0';
      ctx.font = 'bold 17px monospace';
      ctx.fillText(st.v, sx, y0 + 192);
    });

    // Buttons
    const b1x = x0 + 36;
    const b2x = x0 + cw * 0.5 + 10;
    const bw = cw * 0.5 - 46;
    const by = y0 + 240;

    roundRect(b1x, by, bw, 50, 10);
    ctx.fillStyle = '#f59e28';
    ctx.fill();
    hitBoxes.push({ action: 'restart', x: b1x, y: by, w: bw, h: 50 });

    ctx.fillStyle = '#101521';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('FLY AGAIN [R]', b1x + bw * 0.5, by + 31);

    roundRect(b2x, by, bw, 50, 10);
    ctx.fillStyle = '#253954';
    ctx.fill();
    ctx.strokeStyle = '#62a4d8';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    hitBoxes.push({ action: 'nextSortie', x: b2x, y: by, w: bw, h: 50 });

    ctx.fillStyle = '#eef5fc';
    ctx.fillText('NEXT SORTIE [TAB]', b2x + bw * 0.5, by + 31);
  }

  function drawWaypointMarker(w, h, targetScreen, targetInfo) {
    if (!targetScreen || !targetInfo || targetScreen.behind) return;
    const x = targetScreen.x;
    const y = targetScreen.y;
    const pad = 42;
    const clampedX = Math.max(pad, Math.min(w - pad, x));
    const clampedY = Math.max(108, Math.min(h - 135, y));
    const onScreen = x >= pad && x <= w - pad && y >= 108 && y <= h - 135;

    ctx.save();
    ctx.translate(clampedX, clampedY);
    const col = targetInfo.allCleared ? '#62f295' : '#ffcf61';
    ctx.strokeStyle = col;
    ctx.lineWidth = 2;

    if (onScreen) {
      // Subtle floating reticle brackets outside ring
      const s = 44;
      const b = 11;
      ctx.beginPath();
      ctx.moveTo(-s, -s + b); ctx.lineTo(-s, -s); ctx.lineTo(-s + b, -s);
      ctx.moveTo(s - b, -s); ctx.lineTo(s, -s); ctx.lineTo(s, -s + b);
      ctx.moveTo(-s, s - b); ctx.lineTo(-s, s); ctx.lineTo(-s + b, s);
      ctx.moveTo(s - b, s); ctx.lineTo(s, s); ctx.lineTo(s, s - b);
      ctx.stroke();

      ctx.fillStyle = 'rgba(10, 16, 28, 0.72)';
      roundRect(-52, s + 6, 104, 20, 5);
      ctx.fill();
      ctx.fillStyle = col;
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${targetInfo.distMeters}M`, 0, s + 20);
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = col;
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${targetInfo.distMeters}M`, 0, 26);
    }
    ctx.restore();
  }

  function drawIlsOverlay(w, h, sim) {
    // Crisp ILS Localizer (horizontal) & Glideslope (vertical) indicators flanking forward windshield
    const cx = w * 0.5;
    const cy = h * 0.34;
    const dist = Math.max(60, RUNWAY.centerX - RUNWAY.length * 0.5 + 78 - sim.x);
    const slope = (Math.atan2(sim.y - RUNWAY.elevation, dist) * 180) / Math.PI;
    const gsErr = Math.max(-1, Math.min(1, (slope - 3.6) / 2.2));
    const locErr = Math.max(-1, Math.min(1, (sim.z - RUNWAY.centerZ) / 65));

    // Vertical glideslope bar (right of center)
    const gx = cx + 178;
    ctx.strokeStyle = 'rgba(255, 224, 150, 0.72)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(gx, cy - 62);
    ctx.lineTo(gx, cy + 62);
    ctx.stroke();
    ctx.fillStyle = '#ffbe42';
    ctx.beginPath();
    const gy = cy + gsErr * 48;
    ctx.moveTo(gx, gy - 8); ctx.lineTo(gx + 8, gy); ctx.lineTo(gx, gy + 8); ctx.lineTo(gx - 8, gy);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5be6d8';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('GS', gx + 13, cy + 4);

    // Horizontal localizer bar (below center horizon above glare shield)
    const ly = h * 0.5 - 30;
    ctx.strokeStyle = 'rgba(255, 224, 150, 0.72)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(cx - 80, ly);
    ctx.lineTo(cx + 80, ly);
    ctx.stroke();
    const lx = cx - locErr * 64;
    ctx.fillStyle = '#62f295';
    ctx.beginPath();
    ctx.moveTo(lx, ly - 8); ctx.lineTo(lx + 8, ly); ctx.lineTo(lx, ly + 8); ctx.lineTo(lx - 8, ly);
    ctx.closePath();
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillText('ILS LOC', cx, ly - 13);
  }

  function render({ sim, sortie, targetInfo, gameState, cameraMode, selectedSortieIdx, bannerText, paused, braking, targetScreen, rivalInfo }) {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = canvas.clientWidth || 1280;
    const h = canvas.clientHeight || 720;
    const targetW = Math.round(w * dpr);
    const targetH = Math.round(h * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    if (gameState === 'title') {
      drawTitleOverlay(w, h, selectedSortieIdx);
      return;
    }

    if (gameState === 'complete' || gameState === 'crash') {
      drawResultOverlay(w, h, gameState, sim, sortie, targetInfo);
      return;
    }

    hitBoxes.length = 0;

    const kts = Math.round(sim.speed * MS_TO_KT);
    const altFt = Math.round(sim.y * M_TO_FT);
    const aglFt = Math.round(sim.altitudeAgl * M_TO_FT);
    const hdgDeg = ((Math.round((sim.headingRad * 180) / Math.PI) % 360) + 360) % 360;
    const fpm = Math.round(sim.vy * MS_TO_FPM);

    // Score, Chain & Rival pill top-right
    fillGlassPanel(w - 196, 16, 178, 74, 8, 'rgba(255, 198, 112, 0.45)');
    ctx.textAlign = 'right';
    ctx.fillStyle = '#9bb5d1';
    ctx.font = 'bold 11px monospace';
    ctx.fillText(sim.combo > 1 ? `SCORE  ×${sim.combo} CHAIN` : 'SCORE', w - 30, 32);
    ctx.fillStyle = '#ffe28f';
    ctx.font = 'bold 21px monospace';
    ctx.fillText(String(sim.score || 0).padStart(4, '0'), w - 30, 54);
    if (rivalInfo && cameraMode !== 'cockpit') {
      ctx.fillStyle = '#ffb39e';
      ctx.font = 'bold 11px monospace';
      ctx.fillText(`RIVAL ${rivalInfo.distToPlayer}M AHEAD`, w - 30, 71);
      ctx.fillStyle = '#5be6d8';
      ctx.fillText(`WIND ${String(sortie.windKnots || 0).padStart(2, '0')}KT · ${sortie.code}`, w - 30, 84);
    }

    if (sortie.id === 'lighthouse' || sortie.id === 'relay') {
      fillGlassPanel(18, 16, 176, 36, 8, '#5be6d8');
      ctx.textAlign = 'center';
      ctx.fillStyle = '#5be6d8';
      ctx.font = 'bold 12px monospace';
      ctx.fillText('SUPPLY DROP  [ G ]', 106, 38);
    }

    // Real-time G-load & bank angle telemetry badge top-left below drop badge
    const gLoad = (1 + Math.max(0, Math.sin(Math.abs(sim.roll)) * 0.85) * Math.min(1.2, sim.speed / 44)).toFixed(1);
    const bankDeg = Math.round((sim.roll * 180) / Math.PI);
    fillGlassPanel(18, sortie.id === 'lighthouse' || sortie.id === 'relay' ? 58 : 16, 176, 32, 8, 'rgba(130, 190, 235, 0.35)');
    ctx.textAlign = 'center';
    ctx.fillStyle = '#b9d9f6';
    ctx.font = 'bold 12px monospace';
    ctx.fillText(`BNK ${bankDeg >= 0 ? '+' : ''}${bankDeg}°  G ${gLoad}  ${sim.inThermal ? 'THERMAL ↑' : 'AIR'}`,
      106, sortie.id === 'lighthouse' || sortie.id === 'relay' ? 79 : 37);

    drawHeadingTape(w, hdgDeg, targetInfo ? targetInfo.bearingDeg : hdgDeg);

    // Objective pill beneath heading tape (with wind badge)
    if (targetInfo) {
      const objW = 486;
      const ox = w * 0.5 - objW * 0.5;
      fillGlassPanel(ox, 64, objW, 32, 8, targetInfo.allCleared ? '#62f295' : 'rgba(91, 230, 216, 0.45)');
      ctx.textAlign = 'center';
      ctx.fillStyle = targetInfo.allCleared ? '#62f295' : '#e8f6ff';
      ctx.font = 'bold 13px monospace';
      const windStr = `WIND ${String(sortie.windKnots || 0).padStart(2, '0')}KT`;
      const ringProgress = targetInfo.allCleared
        ? `${sortie.name} · LAND RWY · ${targetInfo.distMeters}M · ${windStr}`
        : `${sortie.name} · RING ${targetInfo.cleared + 1}/${targetInfo.total} · ${targetInfo.label} · ${targetInfo.distMeters}M · ${windStr}`;
      ctx.fillText(ringProgress, w * 0.5, 85);
    }

    drawWaypointMarker(w, h, targetScreen, targetInfo);

    drawSpeedTape(h, kts, sim.throttle, sim.flaps, Boolean(braking));
    drawAltTape(w, h, altFt, fpm, aglFt);

    // In chase mode show full bottom-center glass instrument pod; in cockpit mode show ILS needles over windshield
    if (cameraMode !== 'cockpit') {
      drawInstrumentPod(w, h, sim, targetInfo);
    } else if (sortie.id === 'crosswind' || (targetInfo && targetInfo.allCleared)) {
      drawIlsOverlay(w, h, sim);
    }

    if (bannerText) {
      fillGlassPanel(w * 0.5 - 190, 108, 380, 36, 8, '#ffbe55');
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffe9b3';
      ctx.font = 'bold 16px monospace';
      ctx.fillText(bannerText, w * 0.5, 131);
    }

    if (paused) {
      fillGlassPanel(w * 0.5 - 170, h * 0.5 - 64, 340, 128, 14, '#ffb845');
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff5e0';
      ctx.font = 'bold 28px monospace';
      ctx.fillText('PAUSED', w * 0.5, h * 0.5 - 10);
      ctx.fillStyle = '#a8c2dc';
      ctx.font = '14px monospace';
      ctx.fillText('Press P/ESC to resume · R to restart', w * 0.5, h * 0.5 + 26);
    }
  }

  function hitTest(x, y) {
    for (const box of hitBoxes) {
      if (x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h) {
        return box;
      }
    }
    return null;
  }

  return { render, hitTest };
}
