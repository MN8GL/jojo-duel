window.EFFECTS = {
  shakeTimer: 0,
  shakePower: 0,
  waves: [],
  slashes: [],
  sparks: [],
  blood: [],
  oraFists: [],
  menacing: [],

  shake(power, dur) {
    this.shakePower = Math.max(this.shakePower, power);
    this.shakeTimer = Math.max(this.shakeTimer, dur);
  },

  addSlash(x, y, facing, color, isKick = false) {
    const gDir = (window.G && window.G.gravityDir) ? window.G.gravityDir : 0;
    this.slashes.push({
      x, y, facing, color, isKick, gDir,
      life: 0.22, maxLife: 0.22
    });
    if (!isKick && (color === '#38bdf8' || color === '#ff70a6' || color === '#4ade80' || color === '#fde047' || color === '#e2e8f0')) {
      this.addOraFist(x - (gDir === 0 ? facing * 15 : 0), y - (gDir !== 0 ? facing * (-gDir) * 15 : 0), facing, color);
    }
  },

  addOraFist(x, y, facing, color = '#38bdf8') {
    const isKira = color === '#ff70a6';
    const gDir = (window.G && window.G.gravityDir) ? window.G.gravityDir : 0;
    for (let i = 0; i < 3; i++) {
      let vx, vy, ox, oy;
      if (gDir === 0) {
        ox = x + (Math.random() - 0.5) * 28;
        oy = y + (Math.random() - 0.5) * 44;
        vx = facing * (460 + Math.random() * 240);
        vy = (Math.random() - 0.5) * 90;
      } else {
        const wallDir = facing * (-gDir);
        ox = x + (Math.random() - 0.5) * 44;
        oy = y + (Math.random() - 0.5) * 28;
        vx = (Math.random() - 0.5) * 90;
        vy = wallDir * (460 + Math.random() * 240);
      }

      this.oraFists.push({
        x: ox,
        y: oy,
        vx,
        vy,
        facing,
        gDir,
        isKira,
        color,
        size: 10 + Math.random() * 4,
        life: 0.22 + Math.random() * 0.1,
        maxLife: 0.32,
        text: Math.random() < 0.35 ? (isKira ? 'SHIBOBO!' : (color === '#38bdf8' ? 'ORA!' : 'USHAA!')) : ''
      });
    }
  },

  addBlood(x, y, count = 14, power = 1) {
    for (let i = 0; i < count; i++) {
      const ang = -Math.PI * 0.15 - Math.random() * Math.PI * 0.7 + (Math.random() - 0.5) * 1.4;
      const spd = (90 + Math.random() * 230) * power;
      this.blood.push({
        x: x + (Math.random() - 0.5) * 10,
        y: y + (Math.random() - 0.5) * 12,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 50,
        r: 2.2 + Math.random() * 3.4,
        color: Math.random() < 0.65 ? '#c1121f' : '#780000',
        life: 0.45 + Math.random() * 0.35,
        gravity: 680
      });
    }
  },

  addExplosion(x, y, color, radius = 95) {
    this.shake(13, 0.36);
    this.waves.push({
      x, y, color, r: 10, maxR: radius,
      life: 0.35, maxLife: 0.35
    });
    this.addBlood(x, y, 22, 1.35);
    for (let i = 0; i < 24; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 130 + Math.random() * 270;
      this.sparks.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 60,
        color: i % 2 === 0 ? color : '#ffbe0b',
        size: 3 + Math.random() * 4.2,
        life: 0.4 + Math.random() * 0.35,
        gravity: 480
      });
    }
  },

  addHitSpark(x, y, color) {
    this.shake(5.5, 0.14);
    this.waves.push({
      x, y, color, r: 5, maxR: 50,
      life: 0.18, maxLife: 0.18
    });
    this.addBlood(x, y, 12, 0.95);
    for (let i = 0; i < 10; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 95 + Math.random() * 185;
      this.sparks.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        color,
        size: 2.5 + Math.random() * 2.5,
        life: 0.25 + Math.random() * 0.2,
        gravity: 220
      });
    }
  },

  addMenacing(x, y, color = '#c77dff') {
    this.menacing.push({
      x: x + (Math.random() - 0.5) * 40,
      y: y - 40 - Math.random() * 50,
      color,
      life: 1.1,
      maxLife: 1.1
    });
  },

  update(dt) {
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      if (this.shakeTimer === 0) this.shakePower = 0;
    }
    for (let i = this.waves.length - 1; i >= 0; i--) {
      const w = this.waves[i];
      w.life -= dt;
      w.r = w.maxR * (1 - w.life / w.maxLife);
      if (w.life <= 0) this.waves.splice(i, 1);
    }
    for (let i = this.slashes.length - 1; i >= 0; i--) {
      this.slashes[i].life -= dt;
      if (this.slashes[i].life <= 0) this.slashes.splice(i, 1);
    }
    for (let i = this.oraFists.length - 1; i >= 0; i--) {
      const f = this.oraFists[i];
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.life -= dt;
      if (f.life <= 0) this.oraFists.splice(i, 1);
    }
    for (let i = this.blood.length - 1; i >= 0; i--) {
      const b = this.blood[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vy += b.gravity * dt;
      b.life -= dt;
      if (b.life <= 0) this.blood.splice(i, 1);
    }
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += s.gravity * dt;
      s.life -= dt;
      if (s.life <= 0) this.sparks.splice(i, 1);
    }
    for (let i = this.menacing.length - 1; i >= 0; i--) {
      const m = this.menacing[i];
      m.y -= 28 * dt;
      m.life -= dt;
      if (m.life <= 0) this.menacing.splice(i, 1);
    }
  },

  applyCamera(ctx) {
    if (this.shakeTimer > 0) {
      const dx = (Math.random() - 0.5) * 2 * this.shakePower;
      const dy = (Math.random() - 0.5) * 2 * this.shakePower;
      ctx.translate(dx, dy);
    }
  },

  draw(ctx) {
    ctx.save();

    for (const w of this.waves) {
      const alpha = Math.max(0, w.life / w.maxLife);
      ctx.strokeStyle = w.color;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 4 * alpha;
      ctx.beginPath();
      ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
      ctx.stroke();
    }

    for (const b of this.blood) {
      const alpha = Math.max(0, Math.min(1, b.life * 2.2));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = b.color;
      const ang = Math.atan2(b.vy, b.vx);
      ctx.translate(b.x, b.y);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.ellipse(0, 0, b.r * 1.7, b.r * 0.75, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (const f of this.oraFists) {
      const alpha = Math.max(0, f.life / f.maxLife);
      ctx.save();
      ctx.translate(f.x, f.y);
      if (f.gDir !== 0) {
        ctx.rotate(-f.gDir * (Math.PI / 2));
      }
      ctx.scale(f.facing, 1);

      ctx.globalAlpha = alpha * 0.35;
      ctx.fillStyle = f.color;
      ctx.beginPath();
      ctx.roundRect(-38, -f.size * 0.85, f.size * 1.7 + 34, f.size * 1.7, 7);
      ctx.fill();

      ctx.globalAlpha = alpha * 0.9;
      ctx.fillStyle = f.color;
      ctx.beginPath();
      ctx.roundRect(-30, -f.size * 0.5, 32, f.size, 4);
      ctx.fill();

      ctx.fillStyle = f.isKira ? '#ffe5ec' : '#e0fbfc';
      ctx.strokeStyle = f.isKira ? '#590d22' : '#023e8a';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(-4, -f.size * 0.72, f.size * 1.35, f.size * 1.44, 5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffbe0b';
      ctx.fillRect(f.size * 0.55, -f.size * 0.5, 3, f.size);

      if (f.text) {
        ctx.scale(f.facing, 1);
        ctx.font = '900 13px sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2.5;
        ctx.strokeText(f.text, -22, -f.size - 4);
        ctx.fillText(f.text, -22, -f.size - 4);
      }
      ctx.restore();
    }

    for (const sl of this.slashes) {
      const alpha = Math.max(0, sl.life / sl.maxLife);
      ctx.save();
      ctx.translate(sl.x, sl.y);
      if (sl.gDir !== 0) {
        ctx.rotate(-sl.gDir * (Math.PI / 2));
      }
      ctx.scale(sl.facing, 1);
      ctx.strokeStyle = sl.color;
      const rad = sl.isKick ? 46 : 36;
      const a1 = sl.isKick ? -1.1 : -0.75;
      const a2 = sl.isKick ? 0.7 : 0.75;

      ctx.globalAlpha = alpha * 0.35;
      ctx.lineWidth = sl.isKick ? 13 : 10;
      ctx.beginPath();
      ctx.arc(0, 0, rad, a1, a2);
      ctx.stroke();

      ctx.globalAlpha = alpha;
      ctx.lineWidth = sl.isKick ? 5 : 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, rad, a1, a2);
      ctx.stroke();
      ctx.restore();
    }

    for (const s of this.sparks) {
      ctx.fillStyle = s.color;
      ctx.globalAlpha = Math.max(0, Math.min(1, s.life * 2));
      ctx.fillRect(s.x - s.size / 2, s.y - s.size / 2, s.size, s.size);
    }

    for (const m of this.menacing) {
      const alpha = Math.max(0, m.life / m.maxLife);
      ctx.font = 'bold 18px sans-serif';
      ctx.fillStyle = m.color;
      ctx.globalAlpha = alpha;
      ctx.fillText('ゴゴゴ', m.x, m.y);
    }
    ctx.restore();
  },

  drawChokeStrings(ctx, attacker, target) {
    if (!target || target.choke <= 0) return;
    const gDir = (window.G && window.G.gravityDir) ? window.G.gravityDir : 0;
    const t = Date.now() * 0.032;
    const resist = 1 + (target.chokeBonusTotal || 0) * 1.4;
    const thrash = Math.sin(t * 1.35) * 4.5 * resist;

    ctx.save();
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 10;

    if (gDir !== 0) {
      const neckX = target.x - gDir * 96;
      const neckY = target.y + thrash;
      const chestX = target.x - gDir * 74;
      const startX = attacker.x - gDir * 84;
      const startY = attacker.y + attacker.facing * (-gDir) * 26;

      // Туго натянутые нити от Джолин к шее и рукам врага
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.92)';
      ctx.lineWidth = 2.1;
      [-4, 0, 4].forEach((off, idx) => {
        ctx.beginPath();
        ctx.moveTo(startX + off, startY);
        ctx.quadraticCurveTo(
          (startX + neckX) * 0.5 + Math.sin(t + idx) * 6,
          (startY + neckY) * 0.5,
          idx === 1 ? neckX : chestX,
          neckY + off * 2
        );
        ctx.stroke();
      });

      // Петля на шее
      for (let i = -2; i <= 2; i++) {
        ctx.strokeStyle = i % 2 === 0 ? '#e0f2fe' : '#38bdf8';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.ellipse(neckX + i * 2.5, neckY, 4.2, 13 + Math.sin(t + i) * 1.8, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Жгут, связывающий плечи и руки врага
      for (let i = -3; i <= 3; i++) {
        ctx.strokeStyle = i % 2 === 0 ? '#7dd3fc' : '#0284c7';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(chestX + i * 3, neckY, 5.5, 19 + Math.cos(t + i) * 2, 0.15, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else {
      const tx = target.x + thrash;
      const ty = target.y + 7 + Math.abs(Math.sin(t * 0.9)) * 4.5;
      const neckY = ty - 98;
      const chestY = ty - 76;
      const waistY = ty - 58;
      const startX = attacker.x + attacker.facing * 26;
      const startY = attacker.y - 84;

      // 3 туго натянутые нити от рук Джолин к шее и связанным рукам врага
      const anchors = [
        { x: tx, y: neckY, col: '#e0f2fe', w: 2.3 },
        { x: tx - 8, y: chestY, col: '#38bdf8', w: 2.0 },
        { x: tx + 8, y: chestY + 8, col: '#7dd3fc', w: 1.8 }
      ];
      anchors.forEach((pt, idx) => {
        const midX = (startX + pt.x) * 0.5;
        const midY = (startY + pt.y) * 0.5 + Math.sin(t * 1.6 + idx * 2) * 5;
        ctx.strokeStyle = pt.col;
        ctx.lineWidth = pt.w;
        ctx.beginPath();
        ctx.moveTo(startX, startY + (idx - 1) * 3);
        ctx.quadraticCurveTo(midX, midY, pt.x, pt.y);
        ctx.stroke();

        // Бегущий импульс натяжения по нити
        const pulseU = (t * 0.45 + idx * 0.33) % 1;
        const px = (1 - pulseU) * (1 - pulseU) * startX + 2 * (1 - pulseU) * pulseU * midX + pulseU * pulseU * pt.x;
        const py = (1 - pulseU) * (1 - pulseU) * startY + 2 * (1 - pulseU) * pulseU * midY + pulseU * pulseU * pt.y;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(px, py, 2.6, 0, Math.PI * 2);
        ctx.fill();
      });

      // 1. Многослойный удавочный ошейник на шее врага
      for (let i = -2; i <= 2; i++) {
        const rx = 12.5 + Math.sin(t * 1.5 + i) * 1.6;
        ctx.strokeStyle = i % 2 === 0 ? '#e0f2fe' : '#38bdf8';
        ctx.lineWidth = i === 0 ? 2.4 : 1.7;
        ctx.beginPath();
        ctx.ellipse(tx, neckY + i * 2.4, rx, 3.8, Math.sin(t + i) * 0.12, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 2. Тугой спиральный жгут, приматывающий руки и локти врага к груди
      for (let i = -3; i <= 3; i++) {
        const yRing = chestY + i * 3.4;
        const rx = 18.5 + Math.cos(t * 1.8 + i) * 2.2;
        ctx.strokeStyle = i % 2 === 0 ? '#7dd3fc' : '#0284c7';
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.ellipse(tx, yRing, rx, 5.2, (i % 2 === 0 ? 0.14 : -0.14), 0, Math.PI * 2);
        ctx.stroke();
      }

      // Крест-накрест перетяжка поверх предплечий и кистей
      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(tx - 16, chestY - 10);
      ctx.lineTo(tx + 16, chestY + 12);
      ctx.moveTo(tx + 16, chestY - 10);
      ctx.lineTo(tx - 16, chestY + 12);
      ctx.stroke();

      // 3. Кисти врага, связанные у горла и дёргающиеся в попытке разорвать нити
      const pull = Math.sin(t * 1.9) * 3.5 * resist;
      const leftHandX = tx - 12 + pull;
      const rightHandX = tx + 12 - pull;
      const handsY = neckY + 14;

      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(leftHandX, handsY);
      ctx.lineTo(tx, neckY + 2);
      ctx.lineTo(rightHandX, handsY);
      ctx.stroke();

      // Кольца-кандалы на запястьях врага
      [leftHandX, rightHandX].forEach((hx) => {
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.arc(hx, handsY, 5.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(hx, handsY + 3, 4.5, 0, Math.PI * 2);
        ctx.stroke();
      });

      // Свободные развевающиеся кончики нитей с боков связанного тела
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.85)';
      ctx.lineWidth = 1.4;
      [-1, 1].forEach((side, sIdx) => {
        const wave = Math.sin(t * 2.2 + sIdx) * 7;
        ctx.beginPath();
        ctx.moveTo(tx + side * 17, waistY);
        ctx.quadraticCurveTo(tx + side * (26 + wave), waistY - 6, tx + side * (32 + wave), waistY + 8);
        ctx.stroke();
      });

      // Индикатор удушья над головой врага
      ctx.shadowBlur = 0;
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#7dd3fc';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3;
      ctx.strokeText(`🌀 УДУШЬЕ: ${target.choke.toFixed(1)}с`, tx, neckY - 34);
      ctx.fillText(`🌀 УДУШЬЕ: ${target.choke.toFixed(1)}с`, tx, neckY - 34);
    }

    ctx.restore();
  },

  drawJolyneCocoon(ctx, e, groundY) {
    if (!e || e.suspended <= 0) return;
    const gDir = (window.G && window.G.gravityDir) ? window.G.gravityDir : 0;
    const W = window.innerWidth || 1200;
    const t = Date.now() * 0.022;

    const maxSusp = e.suspendedMax || 3.1;
    const elapsed = Math.max(0, maxSusp - e.suspended);

    const rawLift = Math.min(1, elapsed / 0.45);
    const liftEase = 1 - Math.pow(1 - rawLift, 3);

    const wrapProg = Math.max(0, Math.min(1, (elapsed - 0.12) / 0.72));
    const isWrapping = elapsed < 0.92;
    const pulse = Math.sin(t * 2.0) * 1.6;

    const owner = (window.G && window.G.p1 && window.G.p1.oraTimer > 0)
      ? window.G.p1
      : ((window.G && window.G.enemy && window.G.enemy.oraTimer > 0) ? window.G.enemy : null);

    ctx.save();
    let centerX = e.x;
    let centerY = groundY - 120;

    if (gDir !== 0) {
      const startCenterX = e.x - gDir * 65;
      const endCenterX = e.x - gDir * 120;
      centerX = startCenterX + (endCenterX - startCenterX) * liftEase;
      centerY = e.y;

      ctx.strokeStyle = 'rgba(125, 211, 252, 0.92)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(gDir === -1 ? W : 0, centerY);
      ctx.lineTo(centerX + gDir * 64, centerY);
      ctx.stroke();

      ctx.translate(centerX, centerY);
      ctx.rotate(-gDir * (Math.PI / 2));
    } else {
      const startCenterY = e.y - 65;
      const endCenterY = groundY - 120;
      centerY = startCenterY + (endCenterY - startCenterY) * liftEase;

      ctx.strokeStyle = 'rgba(125, 211, 252, 0.95)';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(e.x, 0);
      ctx.lineTo(e.x, centerY - 62);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(56, 189, 248, 0.6)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(e.x - 4, 0);
      ctx.quadraticCurveTo(e.x + Math.sin(t) * 6, centerY * 0.4, e.x - 2, centerY - 60);
      ctx.moveTo(e.x + 4, 0);
      ctx.quadraticCurveTo(e.x - Math.sin(t) * 6, centerY * 0.6, e.x + 2, centerY - 60);
      ctx.stroke();

      if (owner) {
        const handX = owner.x + owner.facing * 36;
        const handY = owner.y - 82;
        const activeWrapY = centerY - 62 + 110 * wrapProg;

        ctx.strokeStyle = isWrapping ? '#7dd3fc' : 'rgba(56, 189, 248, 0.72)';
        ctx.lineWidth = isWrapping ? 2.2 : 1.6;

        for (let k = 0; k < 3; k++) {
          const swing = Math.sin(t * 4.5 + k * 2.1) * (isWrapping ? 28 : 12);
          const targetY = isWrapping ? (activeWrapY - k * 14) : (centerY - 25 + k * 24);
          const targetX = e.x + swing;

          ctx.beginPath();
          ctx.moveTo(handX, handY + (k - 1) * 5);
          ctx.quadraticCurveTo(
            (handX + targetX) * 0.5,
            (handY + targetY) * 0.5 + Math.cos(t * 3.8 + k) * 22,
            targetX,
            targetY
          );
          ctx.stroke();

          if (isWrapping) {
            ctx.fillStyle = '#e0f2fe';
            ctx.beginPath();
            ctx.arc(targetX, targetY, 3.2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      ctx.translate(centerX, centerY);
    }

    if (wrapProg > 0.02) {
      const auraGrad = ctx.createRadialGradient(0, 0, 10, 0, 0, 86);
      auraGrad.addColorStop(0, 'rgba(56, 189, 248, 0.34)');
      auraGrad.addColorStop(0.65, 'rgba(2, 132, 199, 0.15)');
      auraGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(0, 0, 86, 0, Math.PI * 2);
      ctx.fill();
    }

    if (wrapProg > 0.04) {
      const topLim = -64;
      const botLim = -64 + 112 * wrapProg;
      const midY = (topLim + botLim) * 0.5;
      const halfH = Math.max(4, (botLim - topLim) * 0.5);

      const shellGrad = ctx.createLinearGradient(-30, topLim, 30, botLim);
      shellGrad.addColorStop(0, 'rgba(14, 116, 144, 0.78)');
      shellGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.58)');
      shellGrad.addColorStop(1, 'rgba(125, 211, 252, 0.35)');
      ctx.fillStyle = shellGrad;
      ctx.beginPath();
      ctx.ellipse(0, midY, 30 + pulse, halfH, 0, 0, Math.PI * 2);
      ctx.fill();

      for (let y = topLim; y <= botLim; y += 5.0) {
        const norm = (y + 8) / 64;
        const rx = Math.max(9, (31 + pulse) * Math.sqrt(Math.max(0, 1 - norm * norm)));
        const phase = t * 2.8 + y * 0.16;
        const wobble = Math.sin(phase) * 2.2;

        ctx.strokeStyle = Math.abs(y % 10) < 5 ? 'rgba(224, 242, 254, 0.96)' : 'rgba(56, 189, 248, 0.9)';
        ctx.lineWidth = Math.abs(y % 10) < 5 ? 2.1 : 1.5;
        ctx.beginPath();
        ctx.ellipse(wobble, y, rx, 4.2, Math.sin(phase) * 0.16, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.strokeStyle = 'rgba(186, 230, 253, 0.94)';
      ctx.lineWidth = 2.0;
      for (let sIdx = 0; sIdx < 3; sIdx++) {
        ctx.beginPath();
        for (let step = 0; step <= 18; step++) {
          const frac = step / 18;
          const sy = topLim + (botLim - topLim) * frac;
          const norm = (sy + 8) / 64;
          const rx = Math.max(8, 32 * Math.sqrt(Math.max(0, 1 - norm * norm)));
          const ang = frac * Math.PI * 3.5 + t * 3.0 + (sIdx * Math.PI * 2) / 3;
          const sx = Math.cos(ang) * rx;
          if (step === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
      }

      if (isWrapping) {
        const curNorm = (botLim + 8) / 64;
        const curRx = Math.max(10, 32 * Math.sqrt(Math.max(0, 1 - curNorm * curNorm)));
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.6;
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.ellipse(0, botLim, curRx + 2, 4.8, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.shadowBlur = 0;
      }

      ctx.strokeStyle = 'rgba(125, 211, 252, 0.88)';
      ctx.lineWidth = 1.5;
      const tipCount = Math.floor(wrapProg * 6);
      for (let i = 0; i < tipCount; i++) {
        const side = i % 2 === 0 ? 1 : -1;
        const wy = -46 + i * 15;
        const wave = Math.sin(t * 3.2 + i * 1.4) * 10;
        ctx.beginPath();
        ctx.moveTo(side * 26, wy);
        ctx.quadraticCurveTo(side * (38 + wave * 0.5), wy - 6, side * (46 + wave), wy + 6);
        ctx.stroke();
      }
    }

    if (owner && owner.oraTimer > 0 && elapsed >= 0.8) {
      const hitY = Math.sin(t * 8.0) * 30;
      const hitX = -owner.facing * 22;
      ctx.fillStyle = 'rgba(224, 242, 254, 0.95)';
      ctx.beginPath();
      ctx.arc(hitX, hitY, 7.5 + Math.sin(t * 12) * 3, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  },

  drawPucciWorldObjects(ctx, G, W, groundY) {
    const q = G.pucciQuest;
    if (!q) return;
    const t = Date.now() * 0.006;

    if (q.bone && !q.boneTaken) {
      const bx = q.bone.x;
      const by = groundY - 12 + Math.sin(t) * 3;
      ctx.save();

      const beam = ctx.createLinearGradient(bx, groundY - 120, bx, groundY);
      beam.addColorStop(0, 'rgba(253, 224, 71, 0)');
      beam.addColorStop(1, 'rgba(253, 224, 71, 0.38)');
      ctx.fillStyle = beam;
      ctx.fillRect(bx - 18, groundY - 120, 36, 120);

      ctx.translate(bx, by);
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(-14, -4, 28, 8, 3);
      ctx.arc(-14, -4, 5, 0, Math.PI * 2);
      ctx.arc(-14, 4, 5, 0, Math.PI * 2);
      ctx.arc(14, -4, 5, 0, Math.PI * 2);
      ctx.arc(14, 4, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fde047';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3;
      ctx.strokeText('▼ КОСТЬ ДИО [E]', 0, -24);
      ctx.fillText('▼ КОСТЬ ДИО [E]', 0, -24);
      ctx.restore();
    }

    if (q.ritualZone) {
      const rx = q.ritualZone.x;
      ctx.save();
      const grad = ctx.createLinearGradient(rx, groundY - 160, rx, groundY);
      grad.addColorStop(0, 'rgba(74, 222, 128, 0)');
      grad.addColorStop(1, 'rgba(74, 222, 128, 0.45)');
      ctx.fillStyle = grad;
      ctx.fillRect(rx - 28, groundY - 160, 56, 160);

      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(rx, groundY - 2, 32 + Math.sin(t * 2) * 4, 7, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#86efac';
      ctx.strokeStyle = '#052e16';
      ctx.lineWidth = 3;
      const label = q.ritualTimer > 0 ? `РИТУАЛ: ${q.ritualTimer.toFixed(1)}с` : '▼ ПОЛОЖИТЬ КОСТЬ [E]';
      ctx.strokeText(label, rx, groundY - 42);
      ctx.fillText(label, rx, groundY - 42);
      ctx.restore();
    }

    if (q.greenBaby) {
      const gx = q.greenBaby.x;
      const gy = groundY - 20 + Math.sin(t * 1.5) * 3;
      ctx.save();
      ctx.translate(gx, gy);
      ctx.fillStyle = 'rgba(74, 222, 128, 0.35)';
      ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = '#4ade80';
      ctx.strokeStyle = '#052e16';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.ellipse(0, 4, 10, 13, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -12, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#bbf7d0';
      ctx.strokeStyle = '#052e16';
      ctx.lineWidth = 3;
      ctx.strokeText('★ ЗЕЛЁНЫЙ РЕБЁНОК', 0, -30);
      ctx.fillText('★ ЗЕЛЁНЫЙ РЕБЁНОК', 0, -30);
      ctx.restore();
    }

    if (q.skyBeam) {
      const sx = q.skyBeam.x;
      const ty = q.skyBeam.targetY;
      ctx.save();
      const bGrad = ctx.createLinearGradient(sx, 0, sx, groundY);
      bGrad.addColorStop(0, 'rgba(253, 224, 71, 0.55)');
      bGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.32)');
      bGrad.addColorStop(1, 'rgba(56, 189, 248, 0.05)');
      ctx.fillStyle = bGrad;
      ctx.fillRect(sx - 26, 0, 52, groundY);

      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(sx, ty, 24 + Math.sin(t * 3) * 4, 0, Math.PI * 2);
      ctx.stroke();

      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fef08a';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3;
      ctx.strokeText('☀ ЛЕТИ СЮДА!', sx, ty - 32);
      ctx.fillText('☀ ЛЕТИ СЮДА!', sx, ty - 32);
      ctx.restore();
    }

    if (q.gravObjects && q.gravObjects.length > 0) {
      const H = window.innerHeight || 720;
      const curScale = 0.86;
      const visHalfW = (H / curScale) * 0.5;
      const leftWallX = Math.max(56, Math.round(W / 2 - visHalfW + 44));
      const rightWallX = Math.min(W - 56, Math.round(W / 2 + visHalfW - 44));

      for (const obj of q.gravObjects) {
        ctx.save();
        const wallX = obj.dir === -1 ? leftWallX : rightWallX;
        const distRatio = Math.max(0.2, 1 - Math.abs(obj.x - wallX) / (visHalfW * 1.8));

        ctx.fillStyle = `rgba(0, 0, 0, ${0.25 + distRatio * 0.45})`;
        ctx.beginPath();
        ctx.ellipse(wallX, obj.y, 8, obj.h * 0.65 * distRatio, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.translate(obj.x, obj.y);
        if (obj.type === 'car') {
          ctx.fillStyle = '#ef4444';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 1.8;
          ctx.beginPath(); ctx.roundRect(-34, -18, 68, 36, 8); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#bae6fd';
          ctx.fillRect(-16, -13, 32, 12);
          ctx.fillStyle = '#1e293b';
          ctx.beginPath(); ctx.arc(-20, 18, 8, 0, Math.PI * 2); ctx.arc(20, 18, 8, 0, Math.PI * 2); ctx.fill();
        } else if (obj.type === 'crate') {
          ctx.fillStyle = '#b45309';
          ctx.strokeStyle = '#451a03';
          ctx.lineWidth = 1.8;
          ctx.fillRect(-20, -20, 40, 40);
          ctx.strokeRect(-20, -20, 40, 40);
          ctx.beginPath(); ctx.moveTo(-20, -20); ctx.lineTo(20, 20); ctx.moveTo(20, -20); ctx.lineTo(-20, 20); ctx.stroke();
        } else {
          ctx.fillStyle = '#64748b';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.roundRect(-14, -18, 28, 36, 4); ctx.fill(); ctx.stroke();
          ctx.fillRect(-16, -21, 32, 5);
        }
        ctx.restore();
      }
    }
  },

  drawPucciDebuffs(ctx, fighter) {
    if (!fighter || fighter.hp <= 0) return;
    const t = Date.now() * 0.015;

    if ((fighter.wsSleepTimer || 0) > 0) {
      ctx.save();
      ctx.translate(fighter.x, fighter.y);

      const sinkProgress = Math.min(1, (5.0 - fighter.wsSleepTimer) / 1.2);
      const gooTopY = -58 - sinkProgress * 34;

      const puddleGrad = ctx.createRadialGradient(0, 0, 6, 0, 0, 48);
      puddleGrad.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
      puddleGrad.addColorStop(0.65, 'rgba(226, 232, 240, 0.85)');
      puddleGrad.addColorStop(1, 'rgba(203, 213, 225, 0)');
      ctx.fillStyle = puddleGrad;
      ctx.beginPath();
      ctx.ellipse(0, 1, 46 + Math.sin(t) * 3, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      const gooGrad = ctx.createLinearGradient(0, gooTopY, 0, 2);
      gooGrad.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
      gooGrad.addColorStop(0.55, 'rgba(241, 245, 249, 0.88)');
      gooGrad.addColorStop(1, 'rgba(203, 213, 225, 0.95)');
      ctx.fillStyle = gooGrad;
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.6;

      ctx.beginPath();
      ctx.moveTo(-24, 0);
      ctx.quadraticCurveTo(-28, gooTopY * 0.5, -20, gooTopY);
      ctx.quadraticCurveTo(-10, gooTopY - 6 + Math.sin(t * 1.4) * 3, 0, gooTopY + 2);
      ctx.quadraticCurveTo(10, gooTopY - 7 + Math.cos(t * 1.4) * 3, 20, gooTopY);
      ctx.quadraticCurveTo(28, gooTopY * 0.5, 24, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      for (let i = -2; i <= 2; i++) {
        const dx = i * 9;
        const dripLen = 10 + Math.sin(t * 1.6 + i * 2) * 5;
        ctx.beginPath();
        ctx.roundRect(dx - 2.2, gooTopY - 2, 4.4, dripLen, 2.2);
        ctx.fill();
      }

      ctx.strokeStyle = 'rgba(148, 163, 184, 0.8)';
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 4; i++) {
        const bx = Math.sin(t * 0.7 + i * 1.9) * 16;
        const by = -12 - ((t * 14 + i * 18) % Math.max(20, Math.abs(gooTopY)));
        const br = 2.5 + (i % 2) * 1.5;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3;
      const txt = `💤 ЖМИ КНОПКИ: ${fighter.wsSleepClicks || 0}/20 (${fighter.wsSleepTimer.toFixed(1)}с)`;
      ctx.strokeText(txt, 0, -146);
      ctx.fillText(txt, 0, -146);
      ctx.restore();
    }

    if ((fighter.cmoonStack || 0) > 0 && (fighter.cmoonInvertTimer || 0) <= 0) {
      ctx.save();
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#4ade80';
      ctx.strokeStyle = '#052e16';
      ctx.lineWidth = 3;
      const stTxt = `🌀 ВЫВОРОТ: ${Math.round(fighter.cmoonStack)} / 110`;
      ctx.strokeText(stTxt, fighter.x, fighter.y - 144);
      ctx.fillText(stTxt, fighter.x, fighter.y - 144);
      ctx.restore();
    }

    if ((fighter.cmoonInvertTimer || 0) > 0) {
      ctx.save();
      ctx.translate(fighter.x, fighter.y);
      ctx.scale(fighter.facing, 1);

      const pulse = Math.sin(t * 2.4) * 1.5;

      ctx.strokeStyle = 'rgba(254, 202, 202, 0.85)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-11, -100); ctx.quadraticCurveTo(-2, -93 + pulse, 11, -99);
      ctx.moveTo(-10, -88); ctx.quadraticCurveTo(0, -82 - pulse, 10, -87);
      ctx.moveTo(-8, -76); ctx.quadraticCurveTo(0, -71 + pulse, 8, -75);
      ctx.moveTo(-7, -64); ctx.quadraticCurveTo(0, -60 - pulse, 7, -63);
      ctx.moveTo(-5, -50); ctx.quadraticCurveTo(-8 - pulse, -30, -5, -10);
      ctx.moveTo(5, -50); ctx.quadraticCurveTo(8 + pulse, -30, 5, -10);
      ctx.moveTo(6, -98); ctx.quadraticCurveTo(14 + pulse, -84, 18, -72);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(69, 10, 10, 0.8)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, -102); ctx.lineTo(0, -58);
      ctx.moveTo(-6, -95); ctx.lineTo(-3, -62);
      ctx.moveTo(6, -95); ctx.lineTo(3, -62);
      ctx.stroke();

      ctx.scale(fighter.facing, 1);
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fca5a5';
      ctx.strokeStyle = '#450a0a';
      ctx.lineWidth = 3;
      ctx.strokeText(`🩸 ВЫВОРОТ: ${fighter.cmoonInvertTimer.toFixed(1)}с`, 0, -146);
      ctx.fillText(`🩸 ВЫВОРОТ: ${fighter.cmoonInvertTimer.toFixed(1)}с`, 0, -146);

      ctx.restore();
    }
  }
};
