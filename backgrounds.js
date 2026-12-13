window.BACKGROUNDS = {
  current: 'prison',
  caches: {},

  pickRandom() {
    const arenas = ['prison', 'morioh'];
    this.current = arenas[Math.floor(Math.random() * arenas.length)];
    this.caches = {};
  },

  ensureCache(W, H, groundY, isMihAccel = false, isNightMih = false) {
    const pad = Math.max(W, H);
    const totalW = W + pad * 2;
    const totalH = H + pad * 2;
    const modeTag = isMihAccel ? (isNightMih ? 'mihN' : 'mihD') : 'norm';
    const key = `${this.current}_${W}_${H}_${groundY}_${modeTag}`;

    if (this.caches[key]) return this.caches[key];

    const cnv = document.createElement('canvas');
    cnv.width = totalW;
    cnv.height = totalH;
    const c = cnv.getContext('2d');
    c.save();
    c.translate(pad, pad);

    if (this.current === 'morioh') {
      this.buildMoriohStatic(c, W, H, groundY, pad, isMihAccel, isNightMih);
    } else {
      this.buildPrisonStatic(c, W, H, groundY, pad, isMihAccel, isNightMih);
    }

    c.restore();
    this.caches[key] = cnv;
    return cnv;
  },

  draw(ctx, W, H, G) {
    if (!this.current) this.pickRandom();
    const groundY = G.groundY || Math.round(H * 0.82);

    const btdActive =
      (G.p1 && G.p1.stand && G.p1.stand.btdPhase === 1) ||
      (G.enemy && G.enemy.stand && G.enemy.stand.btdPhase === 1);

    if (btdActive) {
      this.drawBtdBackground(ctx, W, H, groundY);
      return;
    }

    const mihAwakenActive =
      (G.p1 && G.p1.charId === 'pucci' && (G.p1.mihAwakenTimer || 0) > 0) ||
      (G.enemy && G.enemy.charId === 'pucci' && (G.enemy.mihAwakenTimer || 0) > 0);

    if (mihAwakenActive) {
      this.drawMihAwakenBackground(ctx, W, H, groundY);
      return;
    }

    let mihFighter = null;
    if (G.p1 && G.p1.charId === 'pucci' && (G.p1.pucciStage || 1) === 3 && (G.p1.mihTime || 0) >= 14) {
      mihFighter = G.p1;
    } else if (G.enemy && G.enemy.charId === 'pucci' && (G.enemy.pucciStage || 1) === 3 && (G.enemy.mihTime || 0) >= 14) {
      mihFighter = G.enemy;
    }

    const isMihAccel = Boolean(mihFighter);
    const isNightMih = isMihAccel ? Math.floor(Date.now() * 0.0014) % 2 === 1 : false;

    const pad = Math.max(W, H);
    const cached = this.ensureCache(W, H, groundY, isMihAccel, isNightMih);
    ctx.drawImage(cached, -pad, -pad);

    if (this.current === 'prison' && !isMihAccel) {
      this.drawPrisonDynamic(ctx, W, H, groundY);
    }

    if (isMihAccel) {
      this.drawMihWind(ctx, W, H, groundY);
    }

    this.drawSideWalls(ctx, W, H, groundY, G.gravityDir || 0);
  },

  drawMihAwakenBackground(ctx, W, H, groundY) {
    const pad = Math.max(W, H);
    const t = Date.now() * 0.004;
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.2);

    // Сияющий небесный бело-золотой градиент по всей арене
    const sky = ctx.createRadialGradient(W * 0.5, groundY * 0.35, 30, W * 0.5, groundY * 0.45, Math.max(W, H) * 0.85);
    sky.addColorStop(0, '#ffffff');
    sky.addColorStop(0.35, pulse > 0.5 ? '#fef9c3' : '#f0f9ff');
    sky.addColorStop(0.75, '#fde68a');
    sky.addColorStop(1, '#bae6fd');
    ctx.fillStyle = sky;
    ctx.fillRect(-pad, -pad, W + pad * 2, H + pad * 2);

    // Расходящиеся небесные лучи света из центра
    ctx.save();
    ctx.translate(W * 0.5, groundY * 0.32);
    ctx.rotate(t * 0.25);
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI * 2) / 16;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 255, 255, 0.42)' : 'rgba(253, 224, 71, 0.24)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a - 0.08) * pad * 1.4, Math.sin(a - 0.08) * pad * 1.4);
      ctx.lineTo(Math.cos(a + 0.08) * pad * 1.4, Math.sin(a + 0.08) * pad * 1.4);
      ctx.closePath();
      ctx.fill();
    }

    // Гигантский вращающийся циферблат ускорения времени на заднем плане
    const radius = Math.min(W, H) * 0.36;
    ctx.strokeStyle = 'rgba(202, 138, 4, 0.42)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.88, 0, Math.PI * 2);
    ctx.stroke();

    const fastHand = t * 5.5;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(fastHand) * radius * 0.84, Math.sin(fastHand) * radius * 0.84);
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(fastHand * 0.18) * radius * 0.56, Math.sin(fastHand * 0.18) * radius * 0.56);
    ctx.stroke();
    ctx.restore();

    // Светящийся пол арены
    const floorGrad = ctx.createLinearGradient(0, groundY, 0, H + pad);
    floorGrad.addColorStop(0, 'rgba(248, 250, 252, 0.92)');
    floorGrad.addColorStop(1, 'rgba(226, 232, 240, 0.98)');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(-pad, groundY, W + pad * 2, H - groundY + pad);

    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-pad, groundY);
    ctx.lineTo(W + pad, groundY);
    ctx.stroke();
  },

  drawSideWalls(ctx, W, H, groundY, gravityDir) {
    const wallW = 48;
    const ext = Math.max(W, H);
    ctx.save();
    if (this.current === 'morioh') {
      ctx.fillStyle = '#3b0764';
      ctx.fillRect(-ext, -ext, wallW + ext, H + ext * 2);
      ctx.fillRect(W - wallW, -ext, wallW + ext, H + ext * 2);

      ctx.fillStyle = '#fde047';
      for (let wy = -ext + 40; wy < H + ext - 40; wy += 75) {
        ctx.fillRect(10, wy, 20, 26);
        ctx.fillRect(W - 30, wy, 20, 26);
      }
      ctx.fillStyle = '#581c87';
      ctx.fillRect(wallW - 4, -ext, 4, H + ext * 2);
      ctx.fillRect(W - wallW, -ext, 4, H + ext * 2);
    } else {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-ext, -ext, wallW + ext, H + ext * 2);
      ctx.fillRect(W - wallW, -ext, wallW + ext, H + ext * 2);

      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let wy = -ext + 20; wy < H + ext - 20; wy += 45) {
        ctx.moveTo(0, wy); ctx.lineTo(wallW, wy);
        ctx.moveTo(W - wallW, wy); ctx.lineTo(W, wy);
      }
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(wallW - 4, -ext, 4, H + ext * 2);
      ctx.fillRect(W - wallW, -ext, 4, H + ext * 2);
    }

    if (gravityDir === -1) {
      ctx.fillStyle = 'rgba(74, 222, 128, 0.38)';
      ctx.fillRect(wallW - 5, -ext, 6, H + ext * 2);
    } else if (gravityDir === 1) {
      ctx.fillStyle = 'rgba(74, 222, 128, 0.38)';
      ctx.fillRect(W - wallW - 1, -ext, 6, H + ext * 2);
    }
    ctx.restore();
  },

  drawMihWind(ctx, W, H, groundY) {
    const t = Date.now() * 0.025;
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const y = ((i * 53 + t * 14) % (groundY - 20)) + 10;
      const x = W - ((t * 95 + i * 190) % (W + 240)) + 120;
      ctx.moveTo(x, y);
      ctx.lineTo(x + 95, y);
    }
    ctx.stroke();
    ctx.restore();
  },

  buildPrisonStatic(ctx, W, H, groundY, pad, isMihAccel = false, isNightMih = false) {
    ctx.fillStyle = '#070b19';
    ctx.fillRect(-pad, -pad, W + pad * 2, H + pad * 2);

    const sky = ctx.createLinearGradient(0, -pad, 0, groundY);
    if (isMihAccel && !isNightMih) {
      sky.addColorStop(0, '#bae6fd');
      sky.addColorStop(0.7, '#fef08a');
      sky.addColorStop(1, '#fdba74');
    } else {
      sky.addColorStop(0, '#070b19');
      sky.addColorStop(0.7, '#111b36');
      sky.addColorStop(1, '#1d2d50');
    }
    ctx.fillStyle = sky;
    ctx.fillRect(-pad, -pad, W + pad * 2, groundY + pad);

    if (!isMihAccel || isNightMih) {
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 65; i++) {
        const sx = ((i * 197) % (W + pad)) - pad * 0.5;
        const sy = ((i * 89) % Math.max(60, groundY + pad * 0.5 - 140)) - pad * 0.5;
        const r = (i % 3 === 0) ? 1.7 : 1.0;
        ctx.globalAlpha = 0.4 + (i % 5) * 0.12;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      const moonX = W * 0.8;
      const moonY = Math.max(75, groundY * 0.22);
      const moonGlow = ctx.createRadialGradient(moonX, moonY, 15, moonX, moonY, 90);
      moonGlow.addColorStop(0, 'rgba(224, 242, 254, 0.38)');
      moonGlow.addColorStop(1, 'rgba(224, 242, 254, 0)');
      ctx.fillStyle = moonGlow;
      ctx.beginPath();
      ctx.arc(moonX, moonY, 90, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(moonX, moonY, 32, 0, Math.PI * 2);
      ctx.fill();
    }

    const seaY = groundY - 95;
    ctx.fillStyle = (isMihAccel && !isNightMih) ? '#0284c7' : '#0f294a';
    ctx.fillRect(-pad, seaY, W + pad * 2, 30);

    ctx.fillStyle = '#0b132b';
    ctx.fillRect(W * 0.08, groundY - 140, 140, 140);
    ctx.fillRect(W * 0.62, groundY - 115, 190, 115);

    ctx.fillStyle = '#38bdf8';
    ctx.globalAlpha = 0.45;
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 5; col++) {
        ctx.fillRect(W * 0.08 + 16 + col * 24, groundY - 125 + row * 28, 12, 16);
      }
    }
    ctx.globalAlpha = 1;

    const tx = W * 0.28;
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(tx - 16, groundY);
    ctx.lineTo(tx - 6, groundY - 190);
    ctx.moveTo(tx + 16, groundY);
    ctx.lineTo(tx + 6, groundY - 190);
    ctx.stroke();

    ctx.fillStyle = '#1e293b';
    ctx.fillRect(tx - 18, groundY - 212, 36, 22);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(tx - 12, groundY - 206, 24, 8);

    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    const fenceY = groundY - 46;
    ctx.beginPath();
    ctx.moveTo(-pad, fenceY);
    ctx.lineTo(W + pad, fenceY);
    ctx.stroke();
    ctx.beginPath();
    for (let x = -pad; x < W + pad; x += 26) {
      ctx.moveTo(x, fenceY);
      ctx.lineTo(x, groundY);
    }
    ctx.stroke();

    const floorGrad = ctx.createLinearGradient(0, groundY, 0, H + pad);
    floorGrad.addColorStop(0, '#1e293b');
    floorGrad.addColorStop(0.25, '#0f172a');
    floorGrad.addColorStop(1, '#070b19');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(-pad, groundY, W + pad * 2, H - groundY + pad);

    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let x = -pad; x < W + pad; x += 70) {
      ctx.moveTo(x, groundY);
      ctx.lineTo(x - 25, groundY + 180);
    }
    ctx.stroke();

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-pad, groundY);
    ctx.lineTo(W + pad, groundY);
    ctx.stroke();
  },

  drawPrisonDynamic(ctx, W, H, groundY) {
    const t = Date.now() * 0.0012;
    const tx = W * 0.28;
    const beamAngle = Math.sin(t) * 0.45 + 0.35;
    ctx.save();
    ctx.translate(tx, groundY - 202);
    ctx.rotate(beamAngle);
    const beam = ctx.createLinearGradient(0, 0, 0, 260);
    beam.addColorStop(0, 'rgba(186, 230, 253, 0.32)');
    beam.addColorStop(1, 'rgba(186, 230, 253, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(-8, 0);
    ctx.lineTo(8, 0);
    ctx.lineTo(75, 260);
    ctx.lineTo(-75, 260);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  },

  buildMoriohStatic(ctx, W, H, groundY, pad, isMihAccel = false, isNightMih = false) {
    ctx.fillStyle = (isMihAccel && isNightMih) ? '#090d16' : '#1e1b4b';
    ctx.fillRect(-pad, -pad, W + pad * 2, H + pad * 2);

    const sky = ctx.createLinearGradient(0, -pad, 0, groundY);
    if (isMihAccel && isNightMih) {
      sky.addColorStop(0, '#090d16');
      sky.addColorStop(0.7, '#1e1b4b');
      sky.addColorStop(1, '#312e81');
    } else {
      sky.addColorStop(0, '#f59e0b');
      sky.addColorStop(0.7, '#fbbf24');
      sky.addColorStop(1, '#fde68a');
    }
    ctx.fillStyle = sky;
    ctx.fillRect(-pad, -pad, W + pad * 2, groundY + pad);

    ctx.fillStyle = (isMihAccel && isNightMih) ? 'rgba(99, 102, 241, 0.25)' : 'rgba(244, 114, 182, 0.32)';
    const clouds = [
      [W * 0.16, groundY * 0.22, 75, 22],
      [W * 0.52, groundY * 0.16, 95, 26],
      [W * 0.84, groundY * 0.26, 70, 20]
    ];
    for (const [cx, cy, rx, ry] of clouds) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = (isMihAccel && isNightMih) ? '#312e81' : '#a855f7';
    ctx.beginPath();
    ctx.moveTo(-pad, groundY);
    ctx.lineTo(-pad, groundY - 95);
    ctx.lineTo(0, groundY - 95);
    ctx.quadraticCurveTo(W * 0.25, groundY - 165, W * 0.5, groundY - 90);
    ctx.quadraticCurveTo(W * 0.78, groundY - 150, W, groundY - 85);
    ctx.lineTo(W + pad, groundY - 85);
    ctx.lineTo(W + pad, groundY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = (isMihAccel && isNightMih) ? '#14532d' : '#65a30d';
    ctx.fillRect(-pad, groundY - 58, W + pad * 2, 58);

    const houses = [
      { x: W * 0.1, w: 92, h: 68, roof: '#7e22ce' },
      { x: W * 0.34, w: 110, h: 78, roof: '#be185d' },
      { x: W * 0.68, w: 96, h: 72, roof: '#6d28d9' },
      { x: W * 0.85, w: 84, h: 64, roof: '#9333ea' }
    ];
    for (const hs of houses) {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(hs.x, groundY - hs.h, hs.w, hs.h);
      ctx.fillStyle = hs.roof;
      ctx.beginPath();
      ctx.moveTo(hs.x - 8, groundY - hs.h);
      ctx.lineTo(hs.x + hs.w * 0.5, groundY - hs.h - 26);
      ctx.lineTo(hs.x + hs.w + 8, groundY - hs.h);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(hs.x + 16, groundY - hs.h + 18, 18, 18);
      ctx.fillRect(hs.x + hs.w - 34, groundY - hs.h + 18, 18, 18);
    }

    ctx.strokeStyle = '#3f3f46';
    ctx.lineWidth = 4;
    const poles = [W * 0.22, W * 0.78];
    for (const px of poles) {
      ctx.beginPath();
      ctx.moveTo(px, groundY);
      ctx.lineTo(px, groundY - 165);
      ctx.moveTo(px - 14, groundY - 150);
      ctx.lineTo(px + 14, groundY - 150);
      ctx.stroke();
    }
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-pad, groundY - 145);
    ctx.quadraticCurveTo(poles[0] * 0.5, groundY - 130, poles[0], groundY - 150);
    ctx.quadraticCurveTo((poles[0] + poles[1]) * 0.5, groundY - 125, poles[1], groundY - 150);
    ctx.quadraticCurveTo((poles[1] + W) * 0.5, groundY - 132, W + pad, groundY - 145);
    ctx.stroke();

    const roadGrad = ctx.createLinearGradient(0, groundY, 0, H + pad);
    roadGrad.addColorStop(0, '#334155');
    roadGrad.addColorStop(0.25, '#1e293b');
    roadGrad.addColorStop(1, '#090d16');
    ctx.fillStyle = roadGrad;
    ctx.fillRect(-pad, groundY, W + pad * 2, H - groundY + pad);

    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([28, 22]);
    ctx.beginPath();
    ctx.moveTo(-pad, groundY + (H - groundY) * 0.48);
    ctx.lineTo(W + pad, groundY + (H - groundY) * 0.48);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-pad, groundY);
    ctx.lineTo(W + pad, groundY);
    ctx.stroke();
  },

  drawBtdBackground(ctx, W, H, groundY) {
    const pad = Math.max(W, H);
    const t = Date.now();
    const h = (t * 0.25) % 360;
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, `hsl(${h}, 85%, 35%)`);
    g.addColorStop(0.5, `hsl(${(h + 120) % 360}, 85%, 35%)`);
    g.addColorStop(1, `hsl(${(h + 240) % 360}, 85%, 35%)`);
    ctx.fillStyle = g;
    ctx.fillRect(-pad, -pad, W + pad * 2, H + pad * 2);

    ctx.save();
    ctx.translate(W * 0.5, groundY * 0.48);
    ctx.strokeStyle = 'rgba(255, 225, 105, 0.28)';
    ctx.lineWidth = 3;
    const radius = Math.min(W, H) * 0.34;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();

    const revAngle = -(t * 0.014);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(revAngle) * (radius * 0.85), Math.sin(revAngle) * (radius * 0.85));
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(revAngle * 0.25) * (radius * 0.55), Math.sin(revAngle * 0.25) * (radius * 0.55));
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.fillRect(-pad, groundY, W + pad * 2, H - groundY + pad);
    ctx.strokeStyle = '#ffbe0b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-pad, groundY);
    ctx.lineTo(W + pad, groundY);
    ctx.stroke();
  }
};
