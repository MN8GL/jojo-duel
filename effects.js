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
    const t = Date.now() * 0.025;

    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
    ctx.lineWidth = 2;

    if (gDir !== 0) {
      const neckX = target.x - gDir * 98;
      const neckY = target.y;
      const handsX = target.x - gDir * 78;
      const startX = attacker.x - gDir * 84;
      const startY = attacker.y + attacker.facing * (-gDir) * 26;

      ctx.beginPath();
      ctx.moveTo(startX, startY);
      const midY = (startY + neckY) * 0.5;
      const waveX = Math.sin(t) * 6;
      ctx.quadraticCurveTo((startX + neckX) * 0.5 + waveX, midY, neckX, neckY);
      ctx.stroke();

      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.ellipse(neckX + i * 3, neckY, 3.5, 12 + Math.sin(t + i) * 1.5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      const pull = Math.sin(t * 1.5) * 3;
      ctx.beginPath();
      ctx.moveTo(handsX, neckY - 14 + pull);
      ctx.lineTo(neckX + 2, neckY);
      ctx.lineTo(handsX, neckY + 14 - pull);
      ctx.stroke();
    } else {
      const neckY = target.y - 98;
      const handsY = target.y - 78;
      const startX = attacker.x + attacker.facing * 26;
      const startY = attacker.y - 84;

      ctx.beginPath();
      ctx.moveTo(startX, startY);
      const midX = (startX + target.x) * 0.5;
      const waveY = Math.sin(t) * 6;
      ctx.quadraticCurveTo(midX, (startY + neckY) * 0.5 + waveY, target.x, neckY);
      ctx.stroke();

      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.ellipse(target.x, neckY + i * 3, 12 + Math.sin(t + i) * 1.5, 3.5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      const pull = Math.sin(t * 1.5) * 3;
      ctx.beginPath();
      ctx.moveTo(target.x - 14 + pull, handsY);
      ctx.lineTo(target.x, neckY + 2);
      ctx.lineTo(target.x + 14 - pull, handsY);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(target.x - 14 + pull, handsY, 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(target.x + 14 - pull, handsY, 5, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  },

  drawJolyneCocoon(ctx, e, groundY) {
    if (!e || e.suspended <= 0) return;
    const gDir = (window.G && window.G.gravityDir) ? window.G.gravityDir : 0;
    const W = window.innerWidth || 1200;

    ctx.save();
    if (gDir !== 0) {
      const cx = e.x - gDir * 120;
      const cy = e.y;

      ctx.strokeStyle = 'rgba(56, 189, 248, 0.75)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(gDir === -1 ? W : 0, cy);
      ctx.lineTo(cx + gDir * 68, cy);
      ctx.stroke();

      ctx.translate(cx, cy);
      ctx.rotate(-gDir * (Math.PI / 2));
    } else {
      const yPos = groundY - 120;
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(e.x, 0);
      ctx.lineTo(e.x, yPos - 68);
      ctx.stroke();

      ctx.translate(e.x, yPos);
    }

    const shellGrad = ctx.createRadialGradient(0, 0, 6, 0, 0, 68);
    shellGrad.addColorStop(0, 'rgba(14, 116, 144, 0.36)');
    shellGrad.addColorStop(0.7, 'rgba(56, 189, 248, 0.24)');
    shellGrad.addColorStop(1, 'rgba(56, 189, 248, 0.08)');
    ctx.fillStyle = shellGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, 28, 70, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(125, 211, 252, 0.85)';
    ctx.lineWidth = 1.7;

    for (let i = -62; i <= 62; i += 7) {
      const ratio = i / 68;
      const rx = Math.max(8, 28 * Math.sqrt(Math.max(0, 1 - ratio * ratio)));
      ctx.beginPath();
      ctx.ellipse(0, i, rx, 4.5, (i % 14 === 0 ? 0.16 : -0.16), 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
    ctx.beginPath();
    ctx.moveTo(-16, -52);
    ctx.lineTo(18, 48);
    ctx.moveTo(16, -52);
    ctx.lineTo(-18, 48);
    ctx.stroke();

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

    // 1. Вязкая белая слизь-жижа Whitesnake (враг буквально утопает в тягучей массе)
    if ((fighter.wsSleepTimer || 0) > 0) {
      ctx.save();
      ctx.translate(fighter.x, fighter.y);

      const sinkProgress = Math.min(1, (5.0 - fighter.wsSleepTimer) / 1.2);
      const gooTopY = -58 - sinkProgress * 34;

      // Лужа вязкой жижи у ног
      const puddleGrad = ctx.createRadialGradient(0, 0, 6, 0, 0, 48);
      puddleGrad.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
      puddleGrad.addColorStop(0.65, 'rgba(226, 232, 240, 0.85)');
      puddleGrad.addColorStop(1, 'rgba(203, 213, 225, 0)');
      ctx.fillStyle = puddleGrad;
      ctx.beginPath();
      ctx.ellipse(0, 1, 46 + Math.sin(t) * 3, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      // Обволакивающая масса слизи вокруг тела (волны и стекающие капли)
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
      // Волнистый край жижи на уровне груди/шеи
      ctx.quadraticCurveTo(-10, gooTopY - 6 + Math.sin(t * 1.4) * 3, 0, gooTopY + 2);
      ctx.quadraticCurveTo(10, gooTopY - 7 + Math.cos(t * 1.4) * 3, 20, gooTopY);
      ctx.quadraticCurveTo(28, gooTopY * 0.5, 24, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Тянущиеся нити и свисающие капли слизи с рук и плеч
      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      for (let i = -2; i <= 2; i++) {
        const dx = i * 9;
        const dripLen = 10 + Math.sin(t * 1.6 + i * 2) * 5;
        ctx.beginPath();
        ctx.roundRect(dx - 2.2, gooTopY - 2, 4.4, dripLen, 2.2);
        ctx.fill();
      }

      // Всплывающие пузыри кислотной слизи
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

    // 2. Выворот плоти C-Moon: анатомические мышечные волокна и прожилки поверх красного тела
    if ((fighter.cmoonInvertTimer || 0) > 0) {
      ctx.save();
      ctx.translate(fighter.x, fighter.y);
      ctx.scale(fighter.facing, 1);

      const pulse = Math.sin(t * 2.4) * 1.5;

      // Пульсирующие мышечные волокна и сухожилия на торсе, руках и ногах
      ctx.strokeStyle = 'rgba(254, 202, 202, 0.85)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      // Грудные и брюшные мышечные пучки
      ctx.moveTo(-11, -100); ctx.quadraticCurveTo(-2, -93 + pulse, 11, -99);
      ctx.moveTo(-10, -88); ctx.quadraticCurveTo(0, -82 - pulse, 10, -87);
      ctx.moveTo(-8, -76); ctx.quadraticCurveTo(0, -71 + pulse, 8, -75);
      ctx.moveTo(-7, -64); ctx.quadraticCurveTo(0, -60 - pulse, 7, -63);
      // Мышечные волокна на ногах
      ctx.moveTo(-5, -50); ctx.quadraticCurveTo(-8 - pulse, -30, -5, -10);
      ctx.moveTo(5, -50); ctx.quadraticCurveTo(8 + pulse, -30, 5, -10);
      // Сухожилия на руке
      ctx.moveTo(6, -98); ctx.quadraticCurveTo(14 + pulse, -84, 18, -72);
      ctx.stroke();

      // Темно-багровые вены/трещины выворота
      ctx.strokeStyle = 'rgba(69, 10, 10, 0.8)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, -102); ctx.lineTo(0, -58);
      ctx.moveTo(-6, -95); ctx.lineTo(-3, -62);
      ctx.moveTo(6, -95); ctx.lineTo(3, -62);
      ctx.stroke();

      // Предупреждающий таймер до взрыва выворота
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
