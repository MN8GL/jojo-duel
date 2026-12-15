window.FIGHTERS = {
  getMoveSpeed(p) {
    const now = performance.now();
    if (p._lx === undefined) {
      p._lx = p.x;
      p._ly = p.y;
      p._lt = now;
      p._cvx = 0;
      p._cvy = 0;
      p._wc = p.walkCycle || 0;
      p._lw = p.walkCycle || 0;
    }
    const dt = Math.min(0.05, (now - p._lt) / 1000);
    if (dt >= 0.012) {
      p._cvx = (p.x - p._lx) / dt;
      p._cvy = (p.y - p._ly) / dt;
      p._lx = p.x;
      p._ly = p.y;
      p._lt = now;
    }
    const speedMag = Math.hypot(p.vx || 0, p.vy || 0) + Math.hypot(p._cvx || 0, p._cvy || 0);
    const moving = p.onGround && speedMag > 12;
    if (moving) {
      const wcChanged = Math.abs((p.walkCycle || 0) - p._lw) > 0.001;
      p._lw = p.walkCycle || 0;
      p._wc += (wcChanged ? Math.min(0.18, Math.abs(p.walkCycle - (p._prevRaw || p.walkCycle))) : dt * 9.5);
      p._prevRaw = p.walkCycle || 0;
    }
    return { isMoving: moving, walkPhase: p._wc };
  },

  smoothstep(t) {
    const x = Math.max(0, Math.min(1, t));
    return x * x * (3 - 2 * x);
  },

  // Универсальная 3-фазная кривая для плавных анимаций способностей (подготовка -> активная фаза -> возврат)
  animPhase(timer, dur) {
    const d = Math.max(0.05, dur || 0.25);
    const p = Math.max(0, Math.min(1, 1 - (timer || 0) / d));
    const prep = p < 0.25 ? this.smoothstep(p / 0.25) : 1;
    const active = p < 0.20 ? 0 : (p < 0.72 ? this.smoothstep((p - 0.20) / 0.22) : Math.max(0, 1 - this.smoothstep((p - 0.72) / 0.28)));
    const swing = Math.sin(this.smoothstep(p) * Math.PI);
    return { p, prep, active, swing };
  },

  // Единая физическая система вторичной подвижности (волосы, плащи, одежда, аксессуары, плавное следование стенда)
  updateSecondaryMotion(p, targetLean = 0) {
    const now = performance.now();
    if (!p._dyn) {
      p._dyn = {
        lt: now,
        prevX: p.x,
        prevY: p.y,
        prevVx: 0,
        prevFacing: p.facing || 1,
        wasOnGround: Boolean(p.onGround),
        lean: targetLean,
        dragX: 0,
        dragXV: 0,
        dragY: 0,
        dragYV: 0,
        accSway: 0,
        accSwayV: 0,
        landSquash: 0,
        standX: p.x + (p.facing || 1) * 46,
        standY: p.y - 10,
        standLean: 0
      };
    }
    const d = p._dyn;
    const rawDt = (now - d.lt) / 1000;
    const dt = rawDt > 0.0005 ? Math.min(0.05, rawDt) : (1 / 60);
    d.lt = now;

    // Реальная скорость перемещения (работает одинаково для игрока, бота и сети)
    const obsVx = rawDt > 0.002 ? (p.x - d.prevX) / dt : (p.vx || 0);
    const obsVy = rawDt > 0.002 ? (p.y - d.prevY) / dt : (p.vy || 0);
    const effVx = Math.abs(p.vx || 0) > 5 ? (p.vx || 0) : obsVx;
    const effVy = Math.abs(p.vy || 0) > 5 ? (p.vy || 0) : obsVy;
    const accelX = Math.max(-2400, Math.min(2400, (effVx - d.prevVx) / Math.max(0.016, dt)));

    const facing = p.facing || 1;
    const turnImpulse = (facing !== d.prevFacing) ? -10 : 0;
    const justLanded = !d.wasOnGround && Boolean(p.onGround);

    d.prevX = p.x;
    d.prevY = p.y;
    d.prevVx = effVx;
    d.prevFacing = facing;
    d.wasOnGround = Boolean(p.onGround);

    // Плавный переход наклона корпуса (убирает резкие скачки между стойкой/ходьбой/прыжком/ударами)
    d.lean += (targetLean - d.lean) * Math.min(1, dt * 15);

    // Горизонтальная инерция (положительное значение = отклонение назад за спину в локальных координатах)
    const localForwardSpeed = effVx * facing;
    const localAccel = accelX * facing;
    const targetDragX = Math.max(-14, Math.min(22, localForwardSpeed * 0.042 + localAccel * 0.0045));
    d.dragXV += ((targetDragX - d.dragX) * 58 - d.dragXV * 9.5 + turnImpulse * 14) * dt;
    d.dragX = Math.max(-16, Math.min(24, d.dragX + d.dragXV * dt));

    // Вертикальная инерция (взлёт -> тянется вниз; падение -> приподнимается вверх; приземление -> импульс)
    const targetDragY = p.onGround ? 0 : Math.max(-13, Math.min(13, -effVy * 0.018));
    if (justLanded) {
      d.dragYV += 85;
      d.landSquash = 0.11;
    }
    d.dragYV += ((targetDragY - d.dragY) * 64 - d.dragYV * 10.2) * dt;
    d.dragY = Math.max(-14, Math.min(14, d.dragY + d.dragYV * dt));

    // Лёгкая физика аксессуаров (галстук, крест, ленты пояса) — затухает в покое
    const targetAcc = Math.max(-6, Math.min(6, localForwardSpeed * 0.014 + localAccel * 0.002));
    d.accSwayV += ((targetAcc - d.accSway) * 50 - d.accSwayV * 8.5 + (justLanded ? 22 : 0)) * dt;
    d.accSway = Math.max(-7, Math.min(7, d.accSway + d.accSwayV * dt));

    // Амортизация приземления
    if (d.landSquash > 0.001) {
      d.landSquash = Math.max(0, d.landSquash - dt * 0.55);
    } else {
      d.landSquash = 0;
    }

    // При полном покое обнуляем микрошум, чтобы элементы естественно останавливались
    if (Math.abs(effVx) < 3 && Math.abs(effVy) < 3 && p.onGround) {
      if (Math.abs(d.dragX) < 0.08 && Math.abs(d.dragXV) < 0.4) { d.dragX = 0; d.dragXV = 0; }
      if (Math.abs(d.dragY) < 0.08 && Math.abs(d.dragYV) < 0.4) { d.dragY = 0; d.dragYV = 0; }
      if (Math.abs(d.accSway) < 0.05 && Math.abs(d.accSwayV) < 0.3) { d.accSway = 0; d.accSwayV = 0; }
    }

    return d;
  },

  updateStandFollow(p, desiredX, desiredY, desiredLean = 0, rate = 13) {
    const d = p._dyn || this.updateSecondaryMotion(p, 0);
    const dt = 1 / 60;
    const dist = Math.hypot(desiredX - d.standX, desiredY - d.standY);
    if (dist > 460) {
      d.standX = desiredX;
      d.standY = desiredY;
    } else {
      const k = Math.min(1, dt * rate);
      d.standX += (desiredX - d.standX) * k;
      d.standY += (desiredY - d.standY) * k;
    }
    d.standLean += (desiredLean - d.standLean) * Math.min(1, dt * 12);
    return d;
  },

  seg(ctx, x1, y1, x2, y2, w1, w2, fill, stroke = '#140e1f', hl = null) {
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy);
    if (len < 0.5) return;
    const a = Math.atan2(dy, dx), nx = -Math.sin(a), ny = Math.cos(a);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x1 + nx * w1 * 0.5, y1 + ny * w1 * 0.5);
    ctx.lineTo(x2 + nx * w2 * 0.5, y2 + ny * w2 * 0.5);
    ctx.arc(x2, y2, w2 * 0.5, a + Math.PI * 0.5, a - Math.PI * 0.5, true);
    ctx.lineTo(x1 - nx * w1 * 0.5, y1 - ny * w1 * 0.5);
    ctx.arc(x1, y1, w1 * 0.5, a - Math.PI * 0.5, a + Math.PI * 0.5, true);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (hl) {
      ctx.strokeStyle = hl;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x1 + nx * w1 * 0.24, y1 + ny * w1 * 0.24);
      ctx.lineTo(x2 + nx * w2 * 0.24, y2 + ny * w2 * 0.24);
      ctx.stroke();
    }
    ctx.lineWidth = 1.65;
    ctx.strokeStyle = stroke;
    ctx.stroke();
    ctx.restore();
  },

  drawLeg(ctx, hx, hy, tAng, kBend, tLen, sLen, wT, wS, col, boot, cuff, hl = null) {
    const kx = hx + Math.sin(tAng) * tLen, ky = hy + Math.cos(tAng) * tLen;
    const sAng = tAng - Math.max(0.05, Math.min(2.1, kBend));
    const ax = kx + Math.sin(sAng) * sLen, ay = ky + Math.cos(sAng) * sLen;
    this.seg(ctx, hx, hy, kx, ky, wT, wS, col, '#140e1f', hl);
    this.seg(ctx, kx, ky, ax, ay, wS, wS * 0.8, col, '#140e1f', hl);

    ctx.save();
    ctx.translate(kx + Math.sin(tAng) * 2.2, ky + Math.cos(tAng) * 2.2);
    ctx.rotate(-tAng);
    ctx.strokeStyle = '#140e1f';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(0, 0, wS * 0.34, -0.8, 0.8);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(-sAng);
    if (cuff) {
      ctx.fillStyle = cuff;
      ctx.strokeStyle = '#140e1f';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.roundRect(-wS * 0.52, -7.5, wS * 1.04, 6.5, 2.5);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = boot;
    ctx.strokeStyle = '#140e1f';
    ctx.lineWidth = 1.65;
    ctx.beginPath();
    ctx.roundRect(-wS * 0.5, -2, wS * 0.96 + 12, 11, [2, 7, 3, 2]);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#09070d';
    ctx.fillRect(-wS * 0.46, 6.4, wS * 0.92 + 11, 2.6);
    if (hl) {
      ctx.strokeStyle = hl;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(1, 0.5);
      ctx.lineTo(wS * 0.5 + 6, 2.5);
      ctx.stroke();
    }
    ctx.restore();
  },

  drawArm(ctx, sx, sy, uAng, eBend, uLen, fLen, wU, wF, sleeve, skin, cuff, punch = false) {
    const ex = sx + Math.sin(uAng) * uLen, ey = sy + Math.cos(uAng) * uLen;
    const fAng = uAng + Math.max(0.1, Math.min(2.15, eBend));
    const wx = ex + Math.sin(fAng) * fLen, wy = ey + Math.cos(fAng) * fLen;
    this.seg(ctx, sx, sy, ex, ey, wU, wF, sleeve, '#140e1f', 'rgba(255,255,255,0.26)');
    this.seg(ctx, ex, ey, wx, wy, wF, wF * 0.84, skin, '#140e1f', 'rgba(255,255,255,0.26)');

    ctx.fillStyle = 'rgba(20,14,31,0.45)';
    ctx.beginPath();
    ctx.arc(ex - Math.sin(uAng) * 1.5, ey - Math.cos(uAng) * 1.5, 1.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(wx, wy);
    ctx.rotate(-fAng);
    if (cuff) {
      ctx.fillStyle = cuff;
      ctx.strokeStyle = '#140e1f';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.roundRect(-wF * 0.52, -6.5, wF * 1.04, 5.5, 2.5);
      ctx.fill();
      ctx.stroke();
    }
    const r = punch ? wF * 0.68 : wF * 0.52;
    ctx.fillStyle = skin;
    ctx.strokeStyle = '#140e1f';
    ctx.lineWidth = 1.55;
    ctx.beginPath();
    ctx.roundRect(-r * 0.85, -r * 0.35, r * 1.95, r * 1.65, 4.5);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(20,14,31,0.6)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(0.5, r * 0.25); ctx.lineTo(r * 0.9, r * 0.25);
    ctx.moveTo(0.5, r * 0.65); ctx.lineTo(r * 0.9, r * 0.65);
    ctx.moveTo(0.5, r * 1.02); ctx.lineTo(r * 0.8, r * 1.02);
    ctx.stroke();
    ctx.restore();
  },

  drawArakiFace(ctx, rx, ry, skinColor, shadeColor) {
    const g = ctx.createLinearGradient(-rx, -ry, rx, ry);
    g.addColorStop(0, shadeColor);
    g.addColorStop(0.45, skinColor);
    g.addColorStop(1, skinColor);
    ctx.fillStyle = g;
    ctx.strokeStyle = '#140e1f';
    ctx.lineWidth = 1.65;

    ctx.beginPath();
    ctx.moveTo(-rx * 0.85, -ry * 0.72);
    ctx.quadraticCurveTo(0, -ry * 1.12, rx * 0.86, -ry * 0.68);
    ctx.quadraticCurveTo(rx * 1.08, -ry * 0.1, rx * 0.92, ry * 0.42);
    ctx.lineTo(rx * 0.36, ry * 0.98);
    ctx.quadraticCurveTo(0, ry * 1.06, -rx * 0.42, ry * 0.85);
    ctx.quadraticCurveTo(-rx * 1.05, ry * 0.35, -rx * 0.85, -ry * 0.72);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(72, 38, 22, 0.58)';
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(rx * 0.12, ry * 0.16);
    ctx.lineTo(rx * 0.48, ry * 0.48);
    ctx.moveTo(-rx * 0.28, ry * 0.08);
    ctx.lineTo(-rx * 0.05, ry * 0.42);
    ctx.moveTo(-rx * 0.45, ry * 0.22);
    ctx.lineTo(-rx * 0.25, ry * 0.52);
    ctx.stroke();
  },

  drawShadow(ctx, rx = 28) {
    if (!this._shadowGrads) this._shadowGrads = {};
    let g = this._shadowGrads[rx];
    if (!g) {
      g = ctx.createRadialGradient(0, 2, 2, 0, 2, rx);
      g.addColorStop(0, 'rgba(0,0,0,0.52)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      this._shadowGrads[rx] = g;
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, 2, rx, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  },

  drawGrid(ctx, pathFn, col) {
    ctx.save();
    pathFn();
    ctx.clip();
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.1;
    for (let i = -60; i < 60; i += 5.5) {
      ctx.beginPath();
      ctx.moveTo(i, -115);
      ctx.lineTo(i - 40, -45);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(i - 40, -115);
      ctx.lineTo(i, -45);
      ctx.stroke();
    }
    ctx.restore();
  },

  drawSkull(ctx, x, y, r, fill = '#ffbe0b') {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = fill;
    ctx.strokeStyle = '#1b1124';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(-r * 0.55, r * 0.4, r * 1.1, r * 0.52);
    ctx.fillStyle = '#1b1124';
    ctx.beginPath();
    ctx.arc(-r * 0.35, -r * 0.1, r * 0.24, 0, Math.PI * 2);
    ctx.arc(r * 0.35, -r * 0.1, r * 0.24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-r * 0.3, r * 0.55, r * 0.16, r * 0.32);
    ctx.fillRect(r * 0.14, r * 0.55, r * 0.16, r * 0.32);
    ctx.restore();
  },

  drawJolyne(ctx, p) {
    const unravelVal = p.unravel || 0;
    // Плавный вход/выход расщепления в нити (вместо резкой мгновенной подмены модели)
    const unravelBlend = unravelVal > 0
      ? Math.min(1, Math.min(unravelVal / 0.28, (2.2 - unravelVal) / 0.22 + 0.15))
      : 0;

    if (unravelVal > 0.02) {
      const t = Date.now() * 0.011;
      const mv = this.getMoveSpeed(p);
      const dynU = this.updateSecondaryMotion(p, mv.isMoving ? 0.10 : 0.02);
      const walkSwing = mv.isMoving ? Math.sin(mv.walkPhase) * 7 : 0;
      const breath = Math.sin(t * 0.8) * 1.5;

      ctx.save();
      ctx.globalAlpha = Math.max(0.25, Math.min(1, unravelBlend));
      ctx.translate(p.x, p.y);
      if (p.onGround) this.drawShadow(ctx, 26);

      // Оптимизированная аура расщепления в нити
      ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
      ctx.beginPath(); ctx.arc(0, -72, 70, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(14, 165, 233, 0.12)';
      ctx.beginPath(); ctx.arc(0, -72, 46, 0, Math.PI * 2); ctx.fill();

      // Поднимающиеся частицы-ниточки вокруг тела
      for (let i = 0; i < 6; i++) {
        const py = -12 - ((t * 28 + i * 21) % 125);
        const px = Math.sin(t * 1.4 + i * 2.1) * 24 - dynU.dragX * 0.4 * (p.facing || 1);
        ctx.strokeStyle = i % 2 === 0 ? 'rgba(186, 230, 253, 0.85)' : 'rgba(56, 189, 248, 0.75)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.quadraticCurveTo(px + 5, py - 6, px - 3, py - 12);
        ctx.stroke();
      }

      ctx.scale(p.facing, 1);

      // Двойная объемная спираль-нить для частей тела
      const drawThreadLimb = (x1, y1, x2, y2, w1, w2, turns, phase) => {
        const dx = x2 - x1, dy = y2 - y1;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len, ny = dx / len;
        const steps = Math.max(14, Math.floor(turns * 10));

        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
          const u = i / steps;
          const r = (w1 * (1 - u) + w2 * u) * 0.5;
          const wave = Math.sin(u * turns * Math.PI * 2 + phase) * r;
          const px = x1 + dx * u + nx * wave;
          const py = y1 + dy * u + ny * wave;
          i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
        }
        ctx.strokeStyle = '#0369a1';
        ctx.lineWidth = 3.4;
        ctx.stroke();

        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
          const u = i / steps;
          const r = (w1 * (1 - u) + w2 * u) * 0.52;
          const wave = Math.sin(u * turns * Math.PI * 2 + phase + 0.5) * r;
          const px = x1 + dx * u + nx * wave;
          const py = y1 + dy * u + ny * wave;
          i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
        }
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.1;
        ctx.stroke();

        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
          const u = i / steps;
          const r = (w1 * (1 - u) + w2 * u) * 0.44;
          const wave = Math.sin(u * turns * Math.PI * 2 + phase + Math.PI) * r;
          const px = x1 + dx * u + nx * wave;
          const py = y1 + dy * u + ny * wave;
          i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
        }
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 1.25;
        ctx.stroke();
      };

      const drawThreadSphere = (cx, cy, r, rings, phase) => {
        for (let i = 0; i < rings; i++) {
          const a = phase + (i * Math.PI) / rings;
          ctx.beginPath();
          ctx.ellipse(cx, cy, r, r * 0.52, a, 0, Math.PI * 2);
          ctx.strokeStyle = i % 2 === 0 ? '#38bdf8' : '#bae6fd';
          ctx.lineWidth = i % 2 === 0 ? 2.0 : 1.4;
          ctx.stroke();
        }
      };

      drawThreadLimb(-5, -56, -8 - walkSwing, -3, 13, 8.5, 6.5, t);
      drawThreadLimb(5, -56, 9 + walkSwing, -3, 13, 8.5, 6.5, -t * 1.1);
      drawThreadLimb(-7, -101 + breath, -19 - walkSwing * 0.5, -72 + breath, 9.5, 6.5, 4.5, t * 1.25);
      drawThreadLimb(0, -56, 0, -82 + breath, 23, 18, 4.5, -t * 0.95);
      drawThreadLimb(0, -82 + breath, 0, -105 + breath, 18, 26, 4.5, t * 1.15);
      drawThreadLimb(7, -101 + breath, 22 + walkSwing * 0.5, -76 + breath, 9.5, 6.5, 4.5, -t * 1.25);
      drawThreadLimb(0, -105 + breath, 0, -114 + breath, 9, 8, 2.5, t);
      drawThreadSphere(0, -122 + breath, 11, 6, t * 0.75);
      drawThreadSphere(-8, -132 + breath, 5.2, 4, -t * 1.5);
      drawThreadSphere(8, -132 + breath, 5.2, 4, t * 1.5);

      // Свободные ленты нитей реагируют на инерцию движения
      for (let i = 0; i < 6; i++) {
        const yStart = -28 - i * 18 + breath;
        const dir = i % 2 === 0 ? 1 : -1;
        const wave1 = Math.sin(t * 1.6 + i) * 6;
        const drag = -dynU.dragX * 0.85;
        ctx.strokeStyle = i % 2 === 0 ? '#7dd3fc' : '#38bdf8';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(dir * 8, yStart);
        ctx.bezierCurveTo(
          dir * 20 + drag * 0.5, yStart - 10 + wave1,
          dir * 32 + drag, yStart + 10 + dynU.dragY * 0.6,
          dir * 42 + drag * 1.2, yStart - 3 + wave1
        );
        ctx.stroke();
      }

      ctx.restore();
      if (unravelBlend > 0.85) return;
    }

    const mv = this.getMoveSpeed(p);
    const moving = mv.isMoving && p.anim !== 'kick';
    const walk = moving ? Math.sin(mv.walkPhase) * 0.56 : 0;
    const breath = Math.sin(Date.now() * 0.005);
    const pk = p.pickup;
    const pkP = pk ? Math.min(1, pk.elapsed / Math.max(0.05, pk.duration)) : 0;
    const isStringPull = Boolean(pk && pk.mode === 'string');
    const isHandLift = Boolean(pk && pk.mode === 'hand');
    const isThrow = p.anim === 'throw';
    const isChokeCast = p.anim === 'chokeCast' && (p.animTimer || 0) > 0;
    const isOra = (p.oraTimer || 0) > 0;
    const tP = isThrow ? this.animPhase(p.animTimer, p.animDur).swing : 0;
    const cP = isChokeCast ? this.animPhase(p.animTimer, p.animDur) : null;

    let targetLean = moving ? 0.11 : (p.anim === 'punch' ? 0.13 : (p.anim === 'kick' ? -0.16 : 0.02 + breath * 0.015));
    if (!p.onGround) targetLean = (p.vy || 0) < 0 ? -0.09 : 0.11;
    if (isStringPull) {
      if (pkP < 0.35) targetLean = 0.04 + (pkP / 0.35) * 0.14;
      else if (pkP < 0.90) targetLean = 0.16 - Math.sin(((pkP - 0.35) / 0.55) * Math.PI) * 0.30;
      else targetLean = 0.03 * (1 - (pkP - 0.90) / 0.10);
    } else if (isHandLift) {
      targetLean = pkP < 0.35 ? 0.34 : (0.34 * (1 - Math.min(1, (pkP - 0.35) / 0.55)));
    } else if (isChokeCast) {
      targetLean = -0.12 * (1 - cP.active) + 0.22 * cP.active;
    } else if (isOra) {
      const oraPrep = p.oraTimer > 2.15;
      targetLean = oraPrep ? 0.20 : (-0.08 + Math.sin(Date.now() * 0.018) * 0.04);
    } else if (isThrow) {
      targetLean = 0.16 * tP;
    }

    const dyn = this.updateSecondaryMotion(p, targetLean);
    const lean = dyn.lean;
    const bob = moving ? Math.abs(Math.cos(mv.walkPhase)) * 3.2 : (breath * 1.3 - dyn.landSquash * 45);

    ctx.save();
    ctx.translate(p.x, p.y);
    if (p.onGround) this.drawShadow(ctx, 28);
    if (dyn.landSquash > 0.002) {
      ctx.scale(1 + dyn.landSquash * 0.45, 1 - dyn.landSquash * 0.55);
    }
    ctx.translate(0, -bob);
    ctx.scale(p.facing, 1);

    const isKick = p.anim === 'kick', isPunch = p.anim === 'punch';
    const kP = isKick ? this.animPhase(p.animTimer, p.animDur).swing : 0;
    const pP = isPunch ? this.animPhase(p.animTimer, p.animDur).swing : 0;
    const bB = moving ? Math.max(0.18, -Math.sin(mv.walkPhase) * 0.5 + 0.32) : (p.onGround ? (0.14 + dyn.landSquash * 2.2) : 0.65);
    const bF = moving ? Math.max(0.18, Math.sin(mv.walkPhase) * 0.5 + 0.32) : (p.onGround ? (0.18 + dyn.landSquash * 2.2) : 0.45);

    this.drawLeg(ctx, -4, -55, moving ? -walk : -0.18, bB, 26, 26, 12.2, 10, '#193528', '#102118', '#d9ed92', 'rgba(217,237,146,0.38)');
    this.drawLeg(ctx, 4, -55, isKick ? 1.58 * kP : (moving ? walk : 0.22), isKick ? 0.12 * (1 - kP) : bF, 26, 27, 12.8, 10.5, '#2d5a44', '#1b4332', '#d9ed92', 'rgba(217,237,146,0.52)');

    ctx.save();
    ctx.translate(0, -56);
    ctx.rotate(lean);
    ctx.translate(0, 56);

    // Свисающие декоративные ленты-завязки на поясе Джолин (динамическая инерция движения/прыжка!)
    const ribbonLagX = -dyn.dragX * 0.72;
    const ribbonLagY = dyn.dragY * 0.55;
    ctx.save();
    ctx.strokeStyle = '#140e1f';
    ctx.lineWidth = 1.2;
    ctx.fillStyle = '#2d5a44';
    ctx.beginPath();
    ctx.moveTo(-10, -52);
    ctx.quadraticCurveTo(-14 + ribbonLagX * 0.6, -38 + ribbonLagY * 0.5, -13 + ribbonLagX, -25 + ribbonLagY);
    ctx.lineTo(-8 + ribbonLagX * 0.85, -27 + ribbonLagY);
    ctx.quadraticCurveTo(-9 + ribbonLagX * 0.45, -39 + ribbonLagY * 0.4, -6, -52);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#d9ed92';
    ctx.beginPath();
    ctx.moveTo(-8, -51);
    ctx.quadraticCurveTo(-11 + ribbonLagX * 0.5, -39 + ribbonLagY * 0.5, -10 + ribbonLagX * 0.9, -29 + ribbonLagY);
    ctx.lineTo(-7 + ribbonLagX * 0.8, -30 + ribbonLagY);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    if (isStringPull) {
      const braceAng = pkP < 0.35 ? -0.35 : (-0.52 - Math.sin(Math.min(1, (pkP - 0.35) / 0.55) * Math.PI) * 0.25);
      this.drawArm(ctx, -6, -101, braceAng, 1.15, 18.5, 18, 8.8, 7.8, '#e8b68e', '#f2c6a0', '#38bdf8');
    } else if (isChokeCast) {
      this.drawArm(ctx, -6, -101, -0.35 + 1.45 * cP.active, 1.1 - 0.65 * cP.active, 18.5, 18, 8.8, 7.8, '#e8b68e', '#f2c6a0', '#38bdf8');
    } else if (isOra && p.oraTimer > 2.15) {
      this.drawArm(ctx, -6, -101, 1.05, 0.35, 19, 18.5, 8.8, 7.8, '#e8b68e', '#f2c6a0', '#38bdf8');
    } else if (isHandLift) {
      const liftAng = pkP < 0.32 ? 0.45 : (0.45 + Math.min(1, (pkP - 0.32) / 0.56) * 0.55);
      this.drawArm(ctx, -6, -101, liftAng, 0.55, 18.5, 18, 8.8, 7.8, '#e8b68e', '#f2c6a0', '#2d5a44');
    } else {
      this.drawArm(ctx, -6, -101, moving ? -walk * 0.55 - 0.15 : -0.18 + breath * 0.04, 1.3, 18.5, 18, 8.8, 7.8, '#e8b68e', '#f2c6a0', '#2d5a44');
    }

    const sg = ctx.createLinearGradient(-10, -83, 10, -56);
    sg.addColorStop(0, '#dba074');
    sg.addColorStop(0.5, '#f2c6a0');
    sg.addColorStop(1, '#ffd7ba');
    ctx.fillStyle = sg;
    ctx.strokeStyle = '#140e1f';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-10.5, -83);
    ctx.lineTo(10.5, -83);
    ctx.lineTo(8.5, -69);
    ctx.lineTo(12, -56);
    ctx.lineTo(-12, -56);
    ctx.lineTo(-8.5, -69);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(120,72,44,0.55)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(1.5, -79); ctx.lineTo(1.5, -61);
    ctx.moveTo(-3.5, -74); ctx.quadraticCurveTo(1.5, -72.5, 6.5, -74);
    ctx.moveTo(-3.2, -68); ctx.quadraticCurveTo(1.5, -66.5, 6.2, -68);
    ctx.stroke();

    const hipPath = () => {
      ctx.beginPath();
      ctx.moveTo(-12.5, -60);
      ctx.lineTo(12.5, -60);
      ctx.lineTo(14.5, -45);
      ctx.lineTo(3, -47);
      ctx.lineTo(-3, -47);
      ctx.lineTo(-14.5, -45);
      ctx.closePath();
    };
    ctx.fillStyle = '#2d5a44';
    ctx.strokeStyle = '#140e1f';
    ctx.lineWidth = 1.65;
    hipPath();
    ctx.fill();
    ctx.stroke();
    this.drawGrid(ctx, hipPath, 'rgba(217,237,146,0.52)');

    // Золотая пряжка пояса со слабой реакцией на движение
    ctx.fillStyle = '#ffbe0b';
    ctx.strokeStyle = '#7209b7';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(3 - dyn.accSway * 0.15, -58, 9, 8.5, 2);
    ctx.fill();
    ctx.stroke();

    const topPath = () => {
      ctx.beginPath();
      ctx.moveTo(-14.5, -105);
      ctx.lineTo(14.5, -105);
      ctx.lineTo(11, -80);
      ctx.lineTo(-11, -80);
      ctx.closePath();
    };
    const tg = ctx.createLinearGradient(-14, -105, 14, -80);
    tg.addColorStop(0, '#3a6ea5');
    tg.addColorStop(0.4, '#2d5a44');
    tg.addColorStop(1, '#1b4332');
    ctx.fillStyle = tg;
    ctx.strokeStyle = '#140e1f';
    ctx.lineWidth = 1.65;
    topPath();
    ctx.fill();
    ctx.stroke();
    this.drawGrid(ctx, topPath, 'rgba(217,237,146,0.55)');

    ctx.strokeStyle = '#d9ed92';
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.moveTo(-9.5, -105); ctx.lineTo(-8, -112);
    ctx.moveTo(9.5, -105); ctx.lineTo(8, -112);
    ctx.stroke();

    // Объёмная бабочка-эмблема на груди Джолин
    ctx.fillStyle = '#9b5de5';
    ctx.strokeStyle = '#140e1f';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(1.5, -93, 5.5, 3.6, -0.35, 0, Math.PI * 2);
    ctx.ellipse(7.5, -93, 5.5, 3.6, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#00f5d4';
    ctx.beginPath();
    ctx.arc(4.5, -93, 2.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#dba074';
    ctx.strokeStyle = '#140e1f';
    ctx.lineWidth = 1.4;
    ctx.fillRect(-4.2, -112, 8.4, 8);
    ctx.strokeRect(-4.2, -112, 8.4, 8);

    ctx.save();
    ctx.translate(0, -120);
    this.drawArakiFace(ctx, 13, 13.5, '#f2c6a0', '#e0ac82');

    // Два фирменных пучка Джолин (слегка пружинят при прыжке/приземлении)
    const bunY = -13.5 + dyn.dragY * 0.14;
    const bunXOff = -dyn.dragX * 0.08;
    ctx.fillStyle = '#1b4332';
    ctx.strokeStyle = '#140e1f';
    ctx.lineWidth = 1.65;
    ctx.beginPath();
    ctx.arc(-6.8 + bunXOff, bunY, 7.8, 0, Math.PI * 2);
    ctx.arc(6.8 + bunXOff, bunY, 7.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#d9ed92';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.arc(-6.8 + bunXOff, bunY, 5.2, 0.2, Math.PI * 1.7);
    ctx.arc(6.8 + bunXOff, bunY, 5.2, 0.2, Math.PI * 1.7);
    ctx.stroke();

    ctx.fillStyle = '#d9ed92';
    ctx.strokeStyle = '#140e1f';
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.roundRect(-12, -8.5, 24, 4.4, 2);
    ctx.fill();
    ctx.stroke();

    // Подвижная салатовая чёлка (реагирует на скорость, торможение и прыжки)
    const bangLagX = -dyn.dragX * 0.22;
    const bangLagY = dyn.dragY * 0.20;
    ctx.beginPath();
    ctx.moveTo(-2, -5.5);
    ctx.lineTo(14.5 + bangLagX * 0.5, -2.5 + bangLagY * 0.5);
    ctx.lineTo(8 + bangLagX, 8.5 + bangLagY);
    ctx.lineTo(4 + bangLagX * 0.4, 1 + bangLagY * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Подвижная задняя коса Джолин с инерцией (разгон/торможение/прыжок/приземление, затухает в покое)
    const braidLagX = -dyn.dragX * 0.85;
    const braidLagY = dyn.dragY * 0.65;
    ctx.fillStyle = '#1b4332';
    ctx.beginPath();
    ctx.moveTo(-11.5, -4);
    ctx.quadraticCurveTo(-15 + braidLagX * 0.55, 11 + braidLagY * 0.5, -13 + braidLagX, 24 + braidLagY);
    ctx.lineTo(-7 + braidLagX * 0.88, 22 + braidLagY);
    ctx.quadraticCurveTo(-9 + braidLagX * 0.45, 9 + braidLagY * 0.4, -8, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Салатовая резинка на кончике косы
    ctx.fillStyle = '#d9ed92';
    ctx.beginPath();
    ctx.arc(-10 + braidLagX * 0.92, 22 + braidLagY, 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(4.2, -2.2, 6, 3.6);
    ctx.fillStyle = '#00bbf9';
    ctx.fillRect(6.5, -2.2, 3, 3.6);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(7.2, -1.8, 1.2, 1.2);
    ctx.strokeStyle = '#140e1f';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(3.5, -4.8);
    ctx.lineTo(11, -3.5);
    ctx.stroke();

    ctx.fillStyle = '#2d6a4f';
    ctx.beginPath();
    ctx.ellipse(7.5, 6.8, 3.2, 1.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (p.blocking) {
      this.drawArm(ctx, 6, -101, 0.25, 1.85, 18.5, 18, 9.2, 8, '#f2c6a0', '#f2c6a0', '#2d5a44');
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.6;
      ctx.strokeRect(8, -114, 12, 36);
    } else if (isChokeCast) {
      // Выразительный выброс нитей при Удушье
      this.drawArm(ctx, 6, -101, -0.2 + 1.65 * cP.active, 0.95 * (1 - cP.active) + 0.15, 20, 19.5, 9.4, 8.2, '#f2c6a0', '#f2c6a0', '#38bdf8');
    } else if (isOra) {
      // 3-фазная стойка ульты: захват кокона -> дирижирование шквалом -> плавный выход
      const oraPrep = p.oraTimer > 2.15;
      const oraEnd = p.oraTimer < 0.25 ? (p.oraTimer / 0.25) : 1;
      const weave = oraPrep ? 0.25 : (Math.sin(Date.now() * 0.025) * 0.14 * oraEnd);
      this.drawArm(ctx, 6, -101, (oraPrep ? 1.45 : 1.25) * oraEnd + weave, 0.35, 19, 18.5, 9.4, 8.2, '#f2c6a0', '#f2c6a0', '#38bdf8');
    } else if (isStringPull) {
      const dxLoc = (pk.curX - p.x) * (p.facing || 1) - 6;
      const dyLoc = (pk.curY - p.y) + 101;
      const aimAng = Math.atan2(dxLoc, dyLoc);
      const retractBend = pkP >= 0.38 ? (0.14 + Math.min(1, (pkP - 0.38) / 0.58) * 0.65) : 0.14;
      this.drawArm(ctx, 6, -101, aimAng - retractBend * 0.45, retractBend, 20, 19.5, 9.4, 8.2, '#f2c6a0', '#f2c6a0', '#38bdf8');
    } else if (isHandLift) {
      const liftAng = pkP < 0.32 ? 0.52 : (0.52 + Math.min(1, (pkP - 0.32) / 0.56) * 0.6);
      this.drawArm(ctx, 6, -101, liftAng, 0.48, 19, 18.5, 9.2, 8, '#f2c6a0', '#f2c6a0', '#2d5a44');
    } else if (isThrow) {
      this.drawArm(ctx, 6, -101, 0.2 + 1.55 * tP, 0.35, 20.5, 19.5, 9.4, 8.4, '#f2c6a0', '#f2c6a0', '#38bdf8');
    } else if (isPunch) {
      this.drawArm(ctx, 6, -100, -0.25 + 1.8 * pP, 1.35 * (1 - pP) + 0.1, 21.5, 21, 9.6, 8.6, '#f2c6a0', '#f2c6a0', '#38bdf8', true);
    } else if (p.item) {
      const holdAng = p.item.type === 'crate' ? 0.92 : 0.58;
      this.drawArm(ctx, 6, -101, holdAng, 0.68, 18.5, 18, 9.2, 8, '#f2c6a0', '#f2c6a0', '#2d5a44');
    } else {
      this.drawArm(ctx, 6, -101, moving ? walk * 0.55 - 0.1 : -0.1 - breath * 0.04, 1.3, 18.5, 18, 9.2, 8, '#f2c6a0', '#f2c6a0', '#2d5a44');
    }

    if (p.item) {
      if (window.RENDER && RENDER.drawItemModel) {
        const hx = p.item.type === 'crate' ? 28 : 24;
        const hy = p.item.type === 'crate' ? -84 : -80;
        RENDER.drawItemModel(ctx, p.item.type, hx, hy, { scale: p.item.type === 'crate' ? 0.92 : 0.95 });
      } else {
        ctx.fillStyle = p.item.type === 'brick' ? '#bc4749' : '#adb5bd';
        ctx.strokeStyle = '#140e1f';
        ctx.lineWidth = 1.3;
        ctx.fillRect(14, -86, 16, 11);
        ctx.strokeRect(14, -86, 16, 11);
      }
    }

    ctx.restore();
    ctx.restore();
  },

  drawStoneFree(ctx, p) {
    const s = p.stand;
    if (!s.active) return;

    const hover = Math.sin(Date.now() * 0.006) * 5.5;
    const ora = p.oraTimer > 0;
    const isChokeCast = s.anim === 'chokeCast' && (s.animTimer || 0) > 0;
    const isKick = s.anim === 'kick';
    const isPunch = s.anim === 'punch' || ora;
    const advX = (isPunch || isKick || isChokeCast) ? 58 : 46;
    const desiredLean = ora ? 0.16 : (isChokeCast ? 0.18 : ((p._dyn ? p._dyn.lean : 0) * 0.7));
    const dyn = this.updateStandFollow(p, p.x + p.facing * advX, p.y - 10, desiredLean, 14);

    ctx.save();
    ctx.translate(dyn.standX, dyn.standY + hover);
    ctx.scale(p.facing, 1);
    ctx.translate(0, -64);
    ctx.rotate(dyn.standLean);
    ctx.translate(0, 64);

    // Оптимизированная аура Stone Free (без per-frame createRadialGradient)
    ctx.fillStyle = 'rgba(56, 189, 248, 0.18)';
    ctx.beginPath(); ctx.arc(0, -76, 74, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(0, 180, 216, 0.14)';
    ctx.beginPath(); ctx.arc(0, -76, 48, 0, Math.PI * 2); ctx.fill();

    const kP = isKick ? this.animPhase(s.animTimer, s.animDur).swing : 0;
    const cP = isChokeCast ? this.animPhase(s.animTimer, s.animDur) : null;
    const oraActive = ora && p.oraTimer <= 2.15;
    const oraPrep = ora && p.oraTimer > 2.15;
    const pP = oraActive
      ? (0.5 + 0.5 * Math.sin(Date.now() * 0.068))
      : (s.anim === 'punch' ? this.animPhase(s.animTimer, s.animDur).swing : 0);

    this.drawLeg(ctx, -4, -52, -0.15, 0.25, 25, 25, 12, 10, '#0077b6', '#023e8a', '#90e0ef');
    this.drawLeg(ctx, 4, -52, isKick ? 1.55 * kP : 0.18, isKick ? 0.08 : 0.28, 25, 26, 12.5, 10.5, '#00b4d8', '#023e8a', '#90e0ef');

    if (oraActive) {
      const aP = 1 - pP;
      this.drawArm(ctx, -7, -100, -0.25 + 1.85 * aP, 1.25 * (1 - aP) + 0.1, 22, 22, 10, 8.8, '#0096c7', '#48cae4', '#ffbe0b', true);
    } else if (oraPrep || isChokeCast) {
      const ext = oraPrep ? 1.15 : (1.35 * cP.active);
      this.drawArm(ctx, -7, -100, -0.2 + ext, 0.65, 20.5, 20, 9.8, 8.6, '#0096c7', '#48cae4', '#ffbe0b');
    } else {
      this.drawArm(ctx, -7, -100, -0.12, 1.3, 19.5, 19.5, 9.6, 8.6, '#0096c7', '#48cae4', '#343a40');
    }

    const sg = ctx.createLinearGradient(-17, -105, 17, -52);
    sg.addColorStop(0, '#90e0ef');
    sg.addColorStop(0.45, '#00b4d8');
    sg.addColorStop(1, '#0077b6');
    ctx.fillStyle = sg;
    ctx.strokeStyle = '#023e8a';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(-17, -105);
    ctx.lineTo(17, -105);
    ctx.lineTo(11, -52);
    ctx.lineTo(-11, -52);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#023e8a';
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.moveTo(-12, -98); ctx.lineTo(12, -98);
    ctx.lineTo(10, -83); ctx.lineTo(-10, -83);
    ctx.closePath();
    ctx.moveTo(0, -98); ctx.lineTo(0, -58);
    ctx.moveTo(-8, -75); ctx.lineTo(8, -75);
    ctx.moveTo(-7.5, -68); ctx.lineTo(7.5, -68);
    ctx.moveTo(-7, -61); ctx.lineTo(7, -61);
    ctx.stroke();

    // Плечевые диски с золотым сердечником и объёмным бликом
    ctx.fillStyle = '#343a40';
    ctx.strokeStyle = '#023e8a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(-15, -99, 9.5, 0, Math.PI * 2);
    ctx.arc(15, -99, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffbe0b';
    ctx.beginPath();
    ctx.arc(-15, -99, 3.2, 0, Math.PI * 2);
    ctx.arc(15, -99, 3.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(0, -119);
    this.drawArakiFace(ctx, 13, 13.2, '#48cae4', '#0096c7');

    ctx.fillStyle = '#343a40';
    ctx.strokeStyle = '#023e8a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-11.5, -7);
    ctx.lineTo(11.5, -7);
    ctx.lineTo(7.5, -15.5);
    ctx.lineTo(-7.5, -15.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#80ed99';
    ctx.strokeStyle = '#1b4332';
    ctx.lineWidth = 1.55;
    ctx.beginPath();
    ctx.moveTo(0, -4.5);
    ctx.lineTo(13, -3.5);
    ctx.lineTo(12, 3);
    ctx.lineTo(1, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(3.5, -3);
    ctx.lineTo(6.5, 1.5);
    ctx.stroke();
    ctx.restore();

    if (isChokeCast) {
      this.drawArm(ctx, 7, -99, -0.25 + 1.75 * cP.active, 0.9 * (1 - cP.active) + 0.15, 22, 22, 10.2, 9, '#00b4d8', '#48cae4', '#ffbe0b');
    } else if (oraPrep) {
      // Замах перед началом ORA ORA RUSH
      this.drawArm(ctx, 7, -99, -0.65, 1.35, 21, 21, 10.2, 9, '#00b4d8', '#48cae4', '#ffbe0b');
    } else if (isPunch) {
      this.drawArm(ctx, 7, -99, -0.2 + 1.8 * pP, 1.3 * (1 - pP) + 0.1, 22.5, 22.5, 10.2, 9, '#00b4d8', '#48cae4', '#ffbe0b', true);
    } else {
      this.drawArm(ctx, 7, -99, -0.05, 1.3, 19.5, 19.5, 9.8, 8.8, '#00b4d8', '#48cae4', '#ffbe0b');
    }

    if (oraActive) {
      const t = Date.now() * 0.055;
      for (let i = 0; i < 6; i++) {
        const ph = (t + i * 1.1) % (Math.PI * 2);
        const fx = 18 + Math.sin(ph) * 32, fy = -108 + i * 8 + Math.cos(ph * 1.3) * 5;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(144,224,239,0.88)' : 'rgba(56,189,248,0.88)';
        ctx.beginPath();
        ctx.roundRect(fx - 12, fy - 4, 24, 8, 4);
        ctx.fill();
        ctx.fillStyle = '#ffbe0b';
        ctx.fillRect(fx + 6, fy - 3, 2.5, 6);
      }
    }
    ctx.restore();
  }
};
