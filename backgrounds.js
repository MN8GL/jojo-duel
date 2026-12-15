window.BACKGROUNDS = {
  current: 'prison',
  caches: {},
  customImages: {},

  pickRandom() {
    const arenas = ['prison', 'morioh'];
    this.current = arenas[Math.floor(Math.random() * arenas.length)];
    this.caches = {};
  },

  // Поддержка пользовательских PNG/JPG/WEBP задников из папки images/ (images/prison.png, images/morioh.png)
  getCustomImage(arenaName) {
    if (this.customImages[arenaName] !== undefined) return this.customImages[arenaName];
    this.customImages[arenaName] = null;
    const exts = ['png', 'jpg', 'webp'];
    let idx = 0;
    const tryNext = () => {
      if (idx >= exts.length) return;
      const img = new Image();
      img.onload = () => {
        this.customImages[arenaName] = img;
      };
      img.onerror = () => {
        idx++;
        tryNext();
      };
      img.src = `images/${arenaName}.${exts[idx]}`;
    };
    tryNext();
    return null;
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

    // Если игрок положил свой арт images/prison.png или images/morioh.png — рисуем его с лёгким параллаксом
    const customImg = !isMihAccel ? this.getCustomImage(this.current) : null;
    if (customImg && customImg.complete && customImg.naturalWidth > 0) {
      const camX = G.p1 ? ((G.p1.x / W) - 0.5) * -28 : 0;
      const scale = Math.max((W + 80) / customImg.naturalWidth, (groundY + 40) / customImg.naturalHeight);
      const dw = customImg.naturalWidth * scale;
      const dh = customImg.naturalHeight * scale;
      ctx.fillStyle = '#070b19';
      ctx.fillRect(-pad, -pad, W + pad * 2, H + pad * 2);
      ctx.drawImage(customImg, (W - dw) * 0.5 + camX, groundY - dh + 15, dw, dh);
      this.drawFloorStrip(ctx, W, H, groundY, pad, this.current === 'morioh');
      this.drawAnimeAtmosphere(ctx, W, H, groundY, G);
      this.drawSideWalls(ctx, W, H, groundY, G.gravityDir || 0);
      return;
    }

    const cached = this.ensureCache(W, H, groundY, isMihAccel, isNightMih);
    ctx.drawImage(cached, -pad, -pad);

    if (this.current === 'prison' && !isMihAccel) {
      this.drawPrisonDynamic(ctx, W, H, groundY);
    }

    if (isMihAccel) {
      this.drawMihWind(ctx, W, H, groundY);
    } else {
      this.drawAnimeAtmosphere(ctx, W, H, groundY, G);
    }

    this.drawSideWalls(ctx, W, H, groundY, G.gravityDir || 0);
  },

  // Аниме-атмосфера: парящие пылинки света, контровой свет под бойцами и JoJo-цветокор при призыве стенда/ульте
  drawAnimeAtmosphere(ctx, W, H, groundY, G) {
    const t = Date.now() * 0.001;
    const isMorioh = this.current === 'morioh';

    // 1. Парящие световые частицы в воздухе
    ctx.save();
    ctx.fillStyle = isMorioh ? 'rgba(254, 240, 138, 0.35)' : 'rgba(186, 230, 253, 0.28)';
    for (let i = 0; i < 14; i++) {
      const px = ((i * 173 + t * (12 + (i % 4) * 5)) % (W + 40)) - 20;
      const py = ((i * 97 + Math.sin(t * 1.4 + i) * 18) % Math.max(80, groundY - 30)) + 20;
      const r = 1.3 + (i % 3) * 0.7;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Мягкие световые пятна на земле под бойцами и стендами
    [G.p1, G.enemy].forEach((f) => {
      if (!f || f.hp <= 0) return;
      const col = f.charId === 'kira'
        ? 'rgba(255, 112, 166, 0.22)'
        : (f.charId === 'pucci' ? 'rgba(253, 224, 71, 0.2)' : 'rgba(56, 189, 248, 0.22)');
      const g = ctx.createRadialGradient(f.x, groundY + 4, 4, f.x, groundY + 4, f.stand && f.stand.active ? 95 : 55);
      g.addColorStop(0, col);
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(f.x, groundY + 4, f.stand && f.stand.active ? 95 : 55, 14, 0, 0, Math.PI * 2);
      ctx.fill();
    });

    // 3. Фирменная JoJo-виньетка и лучи скорости при ульте или призыве стенда
    const ultActive = (G.p1 && (G.p1.oraTimer > 0 || G.p1.choke > 0)) ||
                      (G.enemy && (G.enemy.oraTimer > 0 || G.enemy.choke > 0));
    if (ultActive) {
      ctx.fillStyle = 'rgba(88, 28, 135, 0.16)';
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
      ctx.lineWidth = 2;
      const cx = W * 0.5;
      const cy = groundY * 0.45;
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2 + t * 0.6;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * 260, cy + Math.sin(a) * 260);
        ctx.lineTo(cx + Math.cos(a) * 650, cy + Math.sin(a) * 650);
        ctx.stroke();
      }
    }
    ctx.restore();
  },

  drawFloorStrip(ctx, W, H, groundY, pad, isMorioh) {
    const floorGrad = ctx.createLinearGradient(0, groundY, 0, H + pad);
    floorGrad.addColorStop(0, isMorioh ? '#334155' : '#1e293b');
    floorGrad.addColorStop(0.25, isMorioh ? '#1e293b' : '#0f172a');
    floorGrad.addColorStop(1, '#070b19');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(-pad, groundY, W + pad * 2, H - groundY + pad);

    ctx.strokeStyle = isMorioh ? '#f59e0b' : '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-pad, groundY);
    ctx.lineTo(W + pad, groundY);
    ctx.stroke();
  },

  drawMihAwakenBackground(ctx, W, H, groundY) {
    const pad = Math.max(W, H);
    const t = Date.now() * 0.004;
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.2);

    const sky = ctx.createRadialGradient(W * 0.5, groundY * 0.35, 30, W * 0.5, groundY * 0.45, Math.max(W, H) * 0.85);
    sky.addColorStop(0, '#ffffff');
    sky.addColorStop(0.35, pulse > 0.5 ? '#fef9c3' : '#f0f9ff');
    sky.addColorStop(0.75, '#fde68a');
    sky.addColorStop(1, '#bae6fd');
    ctx.fillStyle = sky;
    ctx.fillRect(-pad, -pad, W + pad * 2, H + pad * 2);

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
    const tiltAbs = (window.G && window.G.currentTilt) ? Math.abs(Math.sin(window.G.currentTilt)) : 0;
    const wallAlpha = Math.max(0, 1 - tiltAbs * 1.45);
    if (wallAlpha <= 0.01) return;
    const wallW = 48;
    const ext = Math.max(W, H);
    ctx.save();
    ctx.globalAlpha = wallAlpha;
    if (this.current === 'morioh') {
      const wGradL = ctx.createLinearGradient(0, 0, wallW, 0);
      wGradL.addColorStop(0, '#2e1065');
      wGradL.addColorStop(1, '#581c87');
      ctx.fillStyle = wGradL;
      ctx.fillRect(-ext, -ext, wallW + ext, H + ext * 2);

      const wGradR = ctx.createLinearGradient(W - wallW, 0, W, 0);
      wGradR.addColorStop(0, '#581c87');
      wGradR.addColorStop(1, '#2e1065');
      ctx.fillStyle = wGradR;
      ctx.fillRect(W - wallW, -ext, wallW + ext, H + ext * 2);

      ctx.fillStyle = '#fde047';
      for (let wy = -ext + 40; wy < H + ext - 40; wy += 75) {
        ctx.fillRect(10, wy, 20, 26);
        ctx.fillRect(W - 30, wy, 20, 26);
      }
      ctx.fillStyle = '#a855f7';
      ctx.fillRect(wallW - 3, -ext, 3, H + ext * 2);
      ctx.fillRect(W - wallW, -ext, 3, H + ext * 2);
    } else {
      const wGradL = ctx.createLinearGradient(0, 0, wallW, 0);
      wGradL.addColorStop(0, '#0f172a');
      wGradL.addColorStop(1, '#1e293b');
      ctx.fillStyle = wGradL;
      ctx.fillRect(-ext, -ext, wallW + ext, H + ext * 2);

      const wGradR = ctx.createLinearGradient(W - wallW, 0, W, 0);
      wGradR.addColorStop(0, '#1e293b');
      wGradR.addColorStop(1, '#0f172a');
      ctx.fillStyle = wGradR;
      ctx.fillRect(W - wallW, -ext, wallW + ext, H + ext * 2);

      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let wy = -ext + 20; wy < H + ext - 20; wy += 45) {
        ctx.moveTo(0, wy); ctx.lineTo(wallW, wy);
        ctx.moveTo(W - wallW, wy); ctx.lineTo(W, wy);
      }
      ctx.stroke();
      ctx.fillStyle = '#38bdf8';
      ctx.globalAlpha = 0.45 * wallAlpha;
      ctx.fillRect(wallW - 3, -ext, 3, H + ext * 2);
      ctx.fillRect(W - wallW, -ext, 3, H + ext * 2);
      ctx.globalAlpha = wallAlpha;
    }

    if (gravityDir === -1) {
      ctx.fillStyle = 'rgba(74, 222, 128, 0.45)';
      ctx.fillRect(wallW - 5, -ext, 6, H + ext * 2);
    } else if (gravityDir === 1) {
      ctx.fillStyle = 'rgba(74, 222, 128, 0.45)';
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
    ctx.fillStyle = '#050814';
    ctx.fillRect(-pad, -pad, W + pad * 2, H + pad * 2);

    const sky = ctx.createLinearGradient(0, -pad, 0, groundY);
    if (isMihAccel && !isNightMih) {
      sky.addColorStop(0, '#7dd3fc');
      sky.addColorStop(0.65, '#fef08a');
      sky.addColorStop(1, '#fb923c');
    } else {
      sky.addColorStop(0, '#040712');
      sky.addColorStop(0.55, '#0f172a');
      sky.addColorStop(0.85, '#1e293b');
      sky.addColorStop(1, '#0c4a6e');
    }
    ctx.fillStyle = sky;
    ctx.fillRect(-pad, -pad, W + pad * 2, groundY + pad);

    if (!isMihAccel || isNightMih) {
      // Звёзды и туманность
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 85; i++) {
        const sx = ((i * 197) % (W + pad)) - pad * 0.5;
        const sy = ((i * 89) % Math.max(60, groundY + pad * 0.5 - 140)) - pad * 0.5;
        const r = (i % 4 === 0) ? 1.8 : 1.0;
        ctx.globalAlpha = 0.35 + (i % 5) * 0.13;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Крупная атмосфера луны с кратерами
      const moonX = W * 0.78;
      const moonY = Math.max(85, groundY * 0.24);
      const moonGlow = ctx.createRadialGradient(moonX, moonY, 18, moonX, moonY, 135);
      moonGlow.addColorStop(0, 'rgba(224, 242, 254, 0.45)');
      moonGlow.addColorStop(0.5, 'rgba(56, 189, 248, 0.14)');
      moonGlow.addColorStop(1, 'rgba(224, 242, 254, 0)');
      ctx.fillStyle = moonGlow;
      ctx.beginPath();
      ctx.arc(moonX, moonY, 135, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(moonX, moonY, 36, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(148, 163, 184, 0.28)';
      ctx.beginPath();
      ctx.arc(moonX - 10, moonY - 6, 8, 0, Math.PI * 2);
      ctx.arc(moonX + 12, moonY + 8, 6, 0, Math.PI * 2);
      ctx.arc(moonX + 4, moonY - 14, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Океан у тюрьмы Green Dolphin Street с лунной дорожкой
    const seaY = groundY - 98;
    const seaGrad = ctx.createLinearGradient(0, seaY, 0, seaY + 36);
    seaGrad.addColorStop(0, (isMihAccel && !isNightMih) ? '#0284c7' : '#0c4a6e');
    seaGrad.addColorStop(1, '#082f49');
    ctx.fillStyle = seaGrad;
    ctx.fillRect(-pad, seaY, W + pad * 2, 36);

    ctx.fillStyle = 'rgba(224, 242, 254, 0.22)';
    for (let wy = seaY + 5; wy < seaY + 30; wy += 6) {
      const rw = 55 - (wy - seaY);
      ctx.fillRect(W * 0.78 - rw * 0.5, wy, rw, 2);
    }

    // Многослойные тюремные корпуса с объёмной тенью и окнами
    const drawBlock = (bx, bw, bh, winCol) => {
      const g = ctx.createLinearGradient(bx, groundY - bh, bx + bw, groundY);
      g.addColorStop(0, '#1e293b');
      g.addColorStop(1, '#090d16');
      ctx.fillStyle = g;
      ctx.fillRect(bx, groundY - bh, bw, bh);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(bx, groundY - bh, bw, bh);

      ctx.fillStyle = winCol;
      ctx.globalAlpha = 0.42;
      for (let r = 16; r < bh - 26; r += 26) {
        for (let c = 14; c < bw - 18; c += 22) {
          ctx.fillRect(bx + c, groundY - bh + r, 10, 14);
        }
      }
      ctx.globalAlpha = 1;
    };

    drawBlock(W * 0.07, 155, 165, '#38bdf8');
    drawBlock(W * 0.58, 210, 130, '#7dd3fc');

    // Сторожевая вышка
    const tx = W * 0.28;
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(tx - 18, groundY);
    ctx.lineTo(tx - 6, groundY - 205);
    ctx.moveTo(tx + 18, groundY);
    ctx.lineTo(tx + 6, groundY - 205);
    ctx.moveTo(tx - 13, groundY - 80);
    ctx.lineTo(tx + 11, groundY - 135);
    ctx.moveTo(tx + 13, groundY - 80);
    ctx.lineTo(tx - 11, groundY - 135);
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.fillRect(tx - 20, groundY - 228, 40, 24);
    ctx.strokeRect(tx - 20, groundY - 228, 40, 24);
    ctx.fillStyle = '#bae6fd';
    ctx.fillRect(tx - 14, groundY - 222, 28, 9);

    // Забор с колючей проволокой
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    const fenceY = groundY - 52;
    ctx.beginPath();
    ctx.moveTo(-pad, fenceY);
    ctx.lineTo(W + pad, fenceY);
    for (let x = -pad; x < W + pad; x += 24) {
      ctx.moveTo(x, fenceY);
      ctx.lineTo(x, groundY);
    }
    ctx.stroke();

    // Колючая проволока сверху забора
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    for (let x = -pad; x < W + pad; x += 14) {
      ctx.arc(x + 7, fenceY - 4, 5, 0, Math.PI * 2);
    }
    ctx.stroke();

    // Пол двора тюрьмы с перспективой и неоновой кромкой
    const floorGrad = ctx.createLinearGradient(0, groundY, 0, H + pad);
    floorGrad.addColorStop(0, '#1e293b');
    floorGrad.addColorStop(0.22, '#0f172a');
    floorGrad.addColorStop(1, '#040712');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(-pad, groundY, W + pad * 2, H - groundY + pad);

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let x = -pad; x < W + pad; x += 75) {
      ctx.moveTo(x, groundY);
      ctx.lineTo(x - 32, groundY + 190);
    }
    ctx.stroke();

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(-pad, groundY);
    ctx.lineTo(W + pad, groundY);
    ctx.stroke();
  },

  drawPrisonDynamic(ctx, W, H, groundY) {
    const t = Date.now() * 0.0011;
    const tx = W * 0.28;
    const beamAngle = Math.sin(t) * 0.48 + 0.32;
    ctx.save();
    ctx.translate(tx, groundY - 216);
    ctx.rotate(beamAngle);
    const beam = ctx.createLinearGradient(0, 0, 0, 290);
    beam.addColorStop(0, 'rgba(186, 230, 253, 0.38)');
    beam.addColorStop(0.6, 'rgba(56, 189, 248, 0.12)');
    beam.addColorStop(1, 'rgba(186, 230, 253, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(-9, 0);
    ctx.lineTo(9, 0);
    ctx.lineTo(88, 290);
    ctx.lineTo(-88, 290);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  },

  buildMoriohStatic(ctx, W, H, groundY, pad, isMihAccel = false, isNightMih = false) {
    ctx.fillStyle = (isMihAccel && isNightMih) ? '#090d16' : '#2e1065';
    ctx.fillRect(-pad, -pad, W + pad * 2, H + pad * 2);

    // Каноничное золотисто-розовое небо Морио с солнечным диском
    const sky = ctx.createLinearGradient(0, -pad, 0, groundY);
    if (isMihAccel && isNightMih) {
      sky.addColorStop(0, '#090d16');
      sky.addColorStop(0.65, '#1e1b4b');
      sky.addColorStop(1, '#4c1d95');
    } else {
      sky.addColorStop(0, '#d97706');
      sky.addColorStop(0.45, '#f59e0b');
      sky.addColorStop(0.78, '#fbbf24');
      sky.addColorStop(1, '#fef08a');
    }
    ctx.fillStyle = sky;
    ctx.fillRect(-pad, -pad, W + pad * 2, groundY + pad);

    if (!isMihAccel || !isNightMih) {
      const sunX = W * 0.5;
      const sunY = groundY * 0.34;
      const sunGlow = ctx.createRadialGradient(sunX, sunY, 20, sunX, sunY, 220);
      sunGlow.addColorStop(0, 'rgba(255, 255, 255, 0.75)');
      sunGlow.addColorStop(0.35, 'rgba(254, 240, 138, 0.42)');
      sunGlow.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = sunGlow;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 220, 0, Math.PI * 2);
      ctx.fill();
    }

    // Стилизованные облака JoJo
    ctx.fillStyle = (isMihAccel && isNightMih) ? 'rgba(129, 140, 248, 0.25)' : 'rgba(244, 114, 182, 0.38)';
    const clouds = [
      [W * 0.16, groundY * 0.2, 85, 22],
      [W * 0.52, groundY * 0.14, 110, 26],
      [W * 0.84, groundY * 0.24, 80, 20]
    ];
    for (const [cx, cy, rx, ry] of clouds) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.ellipse(cx - rx * 0.45, cy + 5, rx * 0.55, ry * 0.75, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + rx * 0.45, cy + 5, rx * 0.55, ry * 0.75, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Фиолетовые холмы Морио
    const hillGrad = ctx.createLinearGradient(0, groundY - 175, 0, groundY);
    hillGrad.addColorStop(0, (isMihAccel && isNightMih) ? '#312e81' : '#9333ea');
    hillGrad.addColorStop(1, (isMihAccel && isNightMih) ? '#1e1b4b' : '#581c87');
    ctx.fillStyle = hillGrad;
    ctx.beginPath();
    ctx.moveTo(-pad, groundY);
    ctx.lineTo(-pad, groundY - 105);
    ctx.lineTo(0, groundY - 105);
    ctx.quadraticCurveTo(W * 0.25, groundY - 175, W * 0.5, groundY - 95);
    ctx.quadraticCurveTo(W * 0.78, groundY - 160, W, groundY - 90);
    ctx.lineTo(W + pad, groundY - 90);
    ctx.lineTo(W + pad, groundY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = (isMihAccel && isNightMih) ? '#14532d' : '#4d7c0f';
    ctx.fillRect(-pad, groundY - 62, W + pad * 2, 62);

    // Дома Морио с тенями и деталями
    const houses = [
      { x: W * 0.09, w: 96, h: 74, roof: '#7e22ce' },
      { x: W * 0.34, w: 118, h: 86, roof: '#be185d' },
      { x: W * 0.67, w: 102, h: 78, roof: '#6d28d9' },
      { x: W * 0.84, w: 88, h: 68, roof: '#9333ea' }
    ];
    for (const hs of houses) {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(hs.x, groundY - hs.h, hs.w, hs.h);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
      ctx.fillRect(hs.x + hs.w * 0.65, groundY - hs.h, hs.w * 0.35, hs.h);

      ctx.fillStyle = hs.roof;
      ctx.beginPath();
      ctx.moveTo(hs.x - 9, groundY - hs.h);
      ctx.lineTo(hs.x + hs.w * 0.5, groundY - hs.h - 28);
      ctx.lineTo(hs.x + hs.w + 9, groundY - hs.h);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(hs.x + 16, groundY - hs.h + 18, 18, 20);
      ctx.fillRect(hs.x + hs.w - 34, groundY - hs.h + 18, 18, 20);
    }

    // Линии электропередач (культовый силуэт Diamond is Unbreakable)
    ctx.strokeStyle = '#27272a';
    ctx.lineWidth = 4.5;
    const poles = [W * 0.22, W * 0.78];
    for (const px of poles) {
      ctx.beginPath();
      ctx.moveTo(px, groundY);
      ctx.lineTo(px, groundY - 178);
      ctx.moveTo(px - 16, groundY - 162);
      ctx.lineTo(px + 16, groundY - 162);
      ctx.moveTo(px - 12, groundY - 146);
      ctx.lineTo(px + 12, groundY - 146);
      ctx.stroke();
    }
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-pad, groundY - 156);
    ctx.quadraticCurveTo(poles[0] * 0.5, groundY - 138, poles[0], groundY - 162);
    ctx.quadraticCurveTo((poles[0] + poles[1]) * 0.5, groundY - 132, poles[1], groundY - 162);
    ctx.quadraticCurveTo((poles[1] + W) * 0.5, groundY - 140, W + pad, groundY - 156);
    ctx.stroke();

    // Асфальтовая дорога Морио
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
    ctx.lineWidth = 2.8;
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
