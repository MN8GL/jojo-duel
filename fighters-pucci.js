(function () {
  if (!window.FIGHTERS) window.FIGHTERS = {};

  FIGHTERS.drawVTorso = function (ctx, topY, botY, topW, botW, gradColors, stroke = '#140e1f', r = 5) {
    const g = ctx.createLinearGradient(-topW * 0.5, topY, topW * 0.5, botY);
    gradColors.forEach(([stop, col]) => g.addColorStop(stop, col));
    ctx.fillStyle = g;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.65;
    ctx.beginPath();
    ctx.moveTo(-topW * 0.5 + r, topY);
    ctx.lineTo(topW * 0.5 - r, topY);
    ctx.quadraticCurveTo(topW * 0.5, topY, topW * 0.5, topY + r);
    ctx.lineTo(botW * 0.5, botY - r);
    ctx.quadraticCurveTo(botW * 0.5, botY, botW * 0.5 - r, botY);
    ctx.lineTo(-botW * 0.5 + r, botY);
    ctx.quadraticCurveTo(-botW * 0.5, botY, -botW * 0.5, botY - r);
    ctx.lineTo(-topW * 0.5, topY + r);
    ctx.quadraticCurveTo(-topW * 0.5, topY, -topW * 0.5 + r, topY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  };

  FIGHTERS.drawPucciHead = function (ctx, x, y, tilt = 0, eyeGlow = false, stage = 1, hairDragX = 0, hairDragY = 0, isMihAscended = false) {
    ctx.save();
    ctx.translate(x, y);
    if (tilt !== 0) ctx.rotate(tilt);

    if (this.drawArakiFace) {
      this.drawArakiFace(ctx, 13.2, 13.6, '#9c6635', '#7c4d25');
    } else {
      ctx.fillStyle = '#9c6635';
      ctx.strokeStyle = '#1c1917';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Небольшая подвижная прядь белых волос на затылке (реагирует на бег/полёт)
    ctx.fillStyle = '#e2e8f0';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(-12, -3);
    ctx.quadraticCurveTo(-15.5 + hairDragX * 0.45, 2 + hairDragY * 0.35, -13.5 + hairDragX * 0.7, 7 + hairDragY * 0.5);
    ctx.lineTo(-9.5 + hairDragX * 0.25, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isMihAscended ? '#ffffff' : '#f8fafc';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.arc(-1, -4.5, 13.8, Math.PI * 0.94, Math.PI * 2.08);
    if (isMihAscended) {
      // Звёздный узор белых волос на лбу по референсу Made in Heaven
      ctx.lineTo(12.2, -5.8);
      ctx.lineTo(8.5, -9.2);
      ctx.lineTo(10.8, -3.5);
      ctx.lineTo(5.8, -5.8);
      ctx.lineTo(2.4, -10.5);
      ctx.lineTo(-1.0, -5.2);
      ctx.lineTo(-5.8, -10.8);
      ctx.lineTo(-12.2, -4.5);
    } else {
      ctx.lineTo(11.5, -6.5);
      ctx.lineTo(6.5, -10.8);
      ctx.lineTo(1.5, -6.2);
      ctx.lineTo(-4.5, -10.8);
      ctx.lineTo(-12.2, -4.5);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (isMihAscended) {
      // Чёткая белая 5-конечная звезда на лбу и геометрия висков по референсу
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#312e81';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      const sx = 5.5, sy = -8.4, rOut = 4.2, rIn = 1.9;
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const r = i % 2 === 0 ? rOut : rIn;
        const px = sx + Math.cos(a) * r;
        const py = sy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(-11.5, -4);
    ctx.lineTo(-8.5, -4);
    ctx.lineTo(-8.5, 4);
    ctx.lineTo(-11, 2);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = isMihAscended ? 1.8 : 1.5;
    ctx.beginPath();
    ctx.moveTo(4, -5.2);
    ctx.lineTo(10.8, -4.0);
    ctx.moveTo(3, 3.2);
    ctx.lineTo(9.2, 3.2);
    if (isMihAscended) {
      ctx.moveTo(-2.5, -4.2);
      ctx.lineTo(1.2, 1.8);
      ctx.lineTo(-1.0, 7.2);
    }
    ctx.stroke();

    if (eyeGlow) {
      ctx.shadowColor = '#facc15';
      ctx.shadowBlur = 18;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(4, -3.5, 6.4, 3.8);
      ctx.shadowBlur = 0;
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(4.5, -3.0, 5.4, 3.4);
      ctx.fillStyle = stage === 3 ? '#fde047' : (stage === 2 ? '#4ade80' : '#7e22ce');
      ctx.fillRect(6.5, -3.0, 2.8, 3.4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(7.3, -2.6, 1.1, 1.1);
    }

    ctx.strokeStyle = '#3e1f14';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(4.5, 6.8);
    ctx.lineTo(9.8, 6.5);
    ctx.stroke();

    ctx.restore();
  };

  FIGHTERS.drawPucciAwakening = function (ctx, p) {
    const rem = Math.max(0, p.mihAwakenTimer || 0);
    const progress = Math.max(0, Math.min(1, (4.0 - rem) / 4.0));
    const t = Date.now() * 0.015;

    const fallDur = 0.5;
    const isFalling = rem <= fallDur;
    let lift = 235 + Math.sin(Math.min(1, progress * 1.6) * Math.PI * 0.5) * 52 + Math.sin(t * 0.8) * 6;
    if (isFalling) {
      const fallRatio = Math.max(0, Math.min(1, rem / fallDur));
      lift = lift * (fallRatio * fallRatio);
    }

    ctx.save();
    ctx.translate(p.x, p.y);

    if (!isFalling) {
      const pillarW = 128 + Math.sin(t * 1.4) * 16;
      const pillarGrad = ctx.createLinearGradient(0, -lift - 240, 0, 10);
      pillarGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
      pillarGrad.addColorStop(0.25, 'rgba(254, 240, 138, 0.55)');
      pillarGrad.addColorStop(0.65, 'rgba(255, 255, 255, 0.72)');
      pillarGrad.addColorStop(1, 'rgba(56, 189, 248, 0.25)');
      ctx.fillStyle = pillarGrad;
      ctx.fillRect(-pillarW * 0.5, -lift - 240, pillarW, lift + 250);
    }

    if (isFalling) {
      const landProgress = 1 - rem / fallDur;
      const ringR = 25 + landProgress * 85;
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.85)';
      ctx.lineWidth = 3 * (1 - landProgress * 0.6);
      ctx.globalAlpha = Math.max(0, 1 - landProgress * 0.85);
      ctx.beginPath();
      ctx.ellipse(0, 0, ringR, ringR * 0.24, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    } else {
      ctx.strokeStyle = 'rgba(202, 138, 4, 0.75)';
      ctx.lineWidth = 2.8;
      for (let i = 0; i < 2; i++) {
        const ringR = 32 + ((t * 20 + i * 40) % 85);
        ctx.globalAlpha = Math.max(0, 1 - ringR / 117);
        ctx.beginPath();
        ctx.ellipse(0, 0, ringR, ringR * 0.24, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    ctx.translate(0, -lift);

    if (!isFalling) {
      ctx.save();
      ctx.translate(0, -88);
      ctx.strokeStyle = 'rgba(202, 138, 4, 0.85)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 74, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6 + t * 0.35;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 62, Math.sin(a) * 62);
        ctx.lineTo(Math.cos(a) * 74, Math.sin(a) * 74);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.scale(p.facing, 1);

    const fallPose = isFalling ? (1 - rem / fallDur) : 0;
    this.drawLeg(ctx, -5, -52, -0.22 + fallPose * 0.12, 0.28 + fallPose * 0.25, 26, 27, 12.5, 10.5, '#18181b', '#09090b', '#eab308');
    this.drawLeg(ctx, 5, -52, 0.28 - fallPose * 0.1, 0.36 + fallPose * 0.2, 26, 27, 13, 11, '#27272a', '#09090b', '#eab308');

    const armWave = Math.sin(t * 1.1) * 0.08;
    const armAngle = isFalling ? -2.22 * (1 - fallPose * 0.65) : -2.22 + armWave;
    this.drawArm(ctx, -12, -101, armAngle, 0.22 + fallPose * 0.8, 21, 20, 9.6, 8.2, '#18181b', '#8d5524', '#eab308');

    const robeSway = isFalling ? -8 : Math.sin(t * 1.8) * 5;
    const robeGrad = ctx.createLinearGradient(-20, -106, 20, -16);
    robeGrad.addColorStop(0, '#3f3f46');
    robeGrad.addColorStop(0.5, '#18181b');
    robeGrad.addColorStop(1, '#09090b');
    ctx.fillStyle = robeGrad;
    ctx.strokeStyle = '#ca8a04';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-16, -105);
    ctx.lineTo(16, -105);
    ctx.lineTo(26 + robeSway, -16);
    ctx.lineTo(4, -22);
    ctx.lineTo(-26 - robeSway, -16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, -104);
    ctx.lineTo(0, -22);
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(-1.5, -96, 3, 12);
    ctx.fillRect(-4.5, -92.5, 9, 3);

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-6, -109, 12, 4.5);

    const headTilt = isFalling ? -0.28 * (1 - fallPose) : -0.28;
    this.drawPucciHead(ctx, 0, -120, headTilt, !isFalling, 3);

    if (!isFalling) {
      ctx.save();
      ctx.translate(0, -120);
      ctx.rotate(-0.28);
      const eyeX = 7.5;
      const eyeY = -1.5;
      const rayAngles = [-0.55, -0.22, 0.08, 0.38, -0.85, 0.68];
      rayAngles.forEach((ang, idx) => {
        const len = (idx % 2 === 0 ? 185 : 135) + Math.sin(t * 2.5 + idx) * 24;
        const spread = idx % 2 === 0 ? 0.075 : 0.048;
        const rayGrad = ctx.createLinearGradient(eyeX, eyeY, eyeX + Math.cos(ang) * len, eyeY + Math.sin(ang) * len);
        rayGrad.addColorStop(0, 'rgba(255, 255, 255, 1)');
        rayGrad.addColorStop(0.28, 'rgba(250, 204, 21, 0.92)');
        rayGrad.addColorStop(0.68, 'rgba(56, 189, 248, 0.55)');
        rayGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = rayGrad;
        ctx.beginPath();
        ctx.moveTo(eyeX, eyeY);
        ctx.lineTo(eyeX + Math.cos(ang - spread) * len, eyeY + Math.sin(ang - spread) * len);
        ctx.lineTo(eyeX + Math.cos(ang + spread) * len, eyeY + Math.sin(ang + spread) * len);
        ctx.closePath();
        ctx.fill();
      });

      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(eyeX, eyeY, 5 + Math.sin(t * 3) * 1.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    const frontArmAngle = isFalling ? 2.22 * (1 - fallPose * 0.65) : 2.22 - armWave;
    this.drawArm(ctx, 12, -101, frontArmAngle, 0.22 + fallPose * 0.8, 21, 20, 9.8, 8.4, '#27272a', '#8d5524', '#eab308');

    ctx.scale(p.facing, 1);
    ctx.font = '900 19px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fef08a';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 4;
    const textBob = Math.sin(t * 1.5) * 4;
    ctx.strokeText('MADE IN HEAVEN!', 0, -162 + textBob);
    ctx.fillText('MADE IN HEAVEN!', 0, -162 + textBob);

    ctx.restore();
  };

  FIGHTERS.drawPucci = function (ctx, p) {
    if (p.pucciStage === 3 && (p.mihAwakenTimer || 0) > 0) {
      this.drawPucciAwakening(ctx, p);
      return;
    }

    if (p.pucciStage === 3 && p.mihDashTimer > 0) {
      ctx.save();
      ctx.translate(p.x, p.y - 68);
      const t = Date.now() * 0.02;
      const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 46);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.45, 'rgba(254, 240, 138, 0.95)');
      g.addColorStop(0.75, 'rgba(56, 189, 248, 0.6)');
      g.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, 46, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, 22 + Math.sin(t) * 3, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) {
        const a = t + (i * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 16, Math.sin(a) * 16);
        ctx.lineTo(Math.cos(a) * 40, Math.sin(a) * 40);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    const isMihAscended = p.pucciStage === 3 && (p.mihTime || 0) >= 14;
    const isDodging = (p.mihDodgeTimer || 0) > 0;
    const dodgeProg = isDodging ? (1 - p.mihDodgeTimer / 0.24) : 0;
    const dodgeCurve = isDodging ? Math.sin(dodgeProg * Math.PI) : 0;
    const dodgeDir = p.mihDodgeDir || 1;
    const dodgeShiftX = isDodging ? dodgeDir * 26 * dodgeCurve : 0;

    const mv = this.getMoveSpeed(p);
    const moving = mv.isMoving && p.anim !== 'kick' && !p.cmoonFlying && !p.mihPerching && (p.pucciStage !== 3 || isMihAscended);
    const walk = moving ? Math.sin(mv.walkPhase) * 0.54 : 0;
    const breath = Math.sin(Date.now() * 0.005);
    const pk = p.pickup;
    const pkP = pk ? Math.min(1, pk.elapsed / Math.max(0.05, pk.duration)) : 0;
    const isThrow = p.anim === 'throw';
    const isGravCast = p.anim === 'gravCast' && (p.animTimer || 0) > 0;
    const tP = isThrow ? (this.animPhase ? this.animPhase(p.animTimer, p.animDur).swing : Math.sin((1 - p.animTimer / Math.max(0.05, p.animDur)) * Math.PI)) : 0;
    const gP = isGravCast && this.animPhase ? this.animPhase(p.animTimer, p.animDur) : null;

    let targetLean = moving ? 0.10 : (p.anim === 'punch' ? 0.12 : (p.anim === 'kick' ? -0.14 : 0.02 + breath * 0.015));
    if (p.cmoonFlying) targetLean = 0.12;
    else if (!p.onGround && (p.pucciStage !== 3 || isMihAscended)) targetLean = (p.vy || 0) < 0 ? -0.08 : 0.10;
    if (pk) targetLean = pkP < 0.34 ? 0.34 : (0.34 * (1 - Math.min(1, (pkP - 0.34) / 0.56)));
    else if (isGravCast) targetLean = -0.18 * gP.active;
    else if (isThrow) targetLean = 0.16 * tP;
    if (isDodging) targetLean += (dodgeDir * p.facing) * 0.24 * dodgeCurve;

    const dyn = this.updateSecondaryMotion ? this.updateSecondaryMotion(p, targetLean) : { lean: targetLean, dragX: 0, dragY: 0, accSway: 0, landSquash: 0 };
    const lean = dyn.lean;
    const bob = p.cmoonFlying || (p.pucciStage === 3 && !isMihAscended)
      ? Math.sin(Date.now() * 0.008) * 4
      : (moving ? Math.abs(Math.cos(mv.walkPhase)) * 3.0 : (breath * 1.2 - dyn.landSquash * 42));

    ctx.save();
    ctx.translate(p.x + dodgeShiftX, p.y);
    if (p.onGround && !p.cmoonFlying && !p.mihPerching && (p.pucciStage !== 3 || isMihAscended)) this.drawShadow(ctx, 28);
    if (isDodging) {
      ctx.save();
      for (let gIdx = 1; gIdx <= 2; gIdx++) {
        ctx.globalAlpha = (0.32 / gIdx) * dodgeCurve;
        ctx.fillStyle = gIdx === 1 ? '#c084fc' : '#38bdf8';
        ctx.beginPath();
        ctx.ellipse(-dodgeDir * gIdx * 18 * dodgeCurve, -72, 22, 54, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(233, 213, 255, 0.85)';
      ctx.lineWidth = 2.2;
      for (let lIdx = 0; lIdx < 4; lIdx++) {
        const ly = -112 + lIdx * 28;
        ctx.beginPath();
        ctx.moveTo(-dodgeDir * 44 * dodgeCurve, ly);
        ctx.lineTo(dodgeDir * 18 * dodgeCurve, ly);
        ctx.stroke();
      }
      ctx.restore();
      ctx.globalAlpha = 0.82;
    }
    if (dyn.landSquash > 0.002 && !p.cmoonFlying) {
      ctx.scale(1 + dyn.landSquash * 0.4, 1 - dyn.landSquash * 0.5);
    }
    ctx.translate(0, -bob);
    ctx.scale(p.facing, 1);

    if (p.pucciStage === 2) {
      ctx.strokeStyle = 'rgba(74, 222, 128, 0.48)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -70, 56 + Math.sin(Date.now() * 0.01) * 4, 0, Math.PI * 2);
      ctx.stroke();
    } else if (isMihAscended) {
      // Фиолетово-белая аура вознесённого Пуччи (Made in Heaven после 14с, по референсу)
      const ta = Date.now() * 0.012;
      ctx.fillStyle = 'rgba(147, 51, 234, 0.22)';
      ctx.beginPath(); ctx.arc(0, -72, 66 + Math.sin(ta) * 5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.78)';
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(0, -72, 58 + Math.cos(ta * 1.4) * 4, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 4; i++) {
        const ax = -26 + i * 17;
        const ay = -25 - ((ta * 28 + i * 24) % 90);
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax, ay - 22); ctx.stroke();
      }
    } else if (p.pucciStage === 3) {
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.72)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, -70, 62 + Math.sin(Date.now() * 0.02) * 5, 0, Math.PI * 2);
      ctx.stroke();
    }

    const isKick = p.anim === 'kick', isPunch = p.anim === 'punch';
    const kP = isKick ? (this.animPhase ? this.animPhase(p.animTimer, p.animDur).swing : Math.sin((1 - p.animTimer / p.animDur) * Math.PI)) : 0;
    const pP = isPunch ? (this.animPhase ? this.animPhase(p.animTimer, p.animDur).swing : Math.sin((1 - p.animTimer / p.animDur) * Math.PI)) : 0;
    const bB = moving ? Math.max(0.16, -Math.sin(mv.walkPhase) * 0.48 + 0.3) : (p.onGround ? (0.14 + dyn.landSquash * 2) : 0.55);
    const bF = moving ? Math.max(0.16, Math.sin(mv.walkPhase) * 0.48 + 0.3) : (p.onGround ? (0.16 + dyn.landSquash * 2) : 0.42);

    const legCol1 = isMihAscended ? '#3b0764' : '#18181b';
    const legCol2 = isMihAscended ? '#4c1d95' : '#27272a';
    const sleeveCol1 = isMihAscended ? '#4c1d95' : '#18181b';
    const sleeveCol2 = isMihAscended ? '#581c87' : '#27272a';
    const cuffCol = isMihAscended ? '#facc15' : '#eab308';

    this.drawLeg(ctx, -4, -54, moving ? -walk : -0.15, bB, 26, 27, 12.5, 10.5, legCol1, '#09090b', cuffCol);
    this.drawLeg(ctx, 4, -54, isKick ? 1.54 * kP : (moving ? walk : 0.18), isKick ? 0.12 : bF, 26, 27, 13, 11, legCol2, '#09090b', cuffCol);

    ctx.save();
    ctx.translate(0, -55);
    ctx.rotate(lean);
    ctx.translate(0, 55);

    this.drawArm(ctx, -6, -101, isGravCast ? (-2.1 * gP.active) : (moving ? -walk * 0.52 - 0.12 : -0.15 + breath * 0.03), isGravCast ? 0.35 : 1.25, 19.5, 19, 9.4, 8.2, sleeveCol1, '#8d5524', cuffCol);

    // Ряса священника Пуччи (после 14с Made in Heaven — фиолетово-золотая по референсу!)
    const robeLagX = -dyn.dragX * 0.85 - (p.cmoonFlying ? 8 : 0);
    const robeLagY = dyn.dragY * 0.65;
    const robeGrad = ctx.createLinearGradient(-16, -106, 16, -20);
    if (isMihAscended) {
      robeGrad.addColorStop(0, '#6b21a8');
      robeGrad.addColorStop(0.48, '#4c1d95');
      robeGrad.addColorStop(1, '#2e1065');
    } else {
      robeGrad.addColorStop(0, '#3f3f46');
      robeGrad.addColorStop(0.45, '#18181b');
      robeGrad.addColorStop(1, '#09090b');
    }
    ctx.fillStyle = robeGrad;
    ctx.strokeStyle = isMihAscended ? '#a855f7' : '#000000';
    ctx.lineWidth = 1.65;
    ctx.beginPath();
    ctx.moveTo(-16.5, -105);
    ctx.lineTo(16.5, -105);
    ctx.lineTo(12.5, -62);
    ctx.quadraticCurveTo(17 + robeLagX * 0.35, -40 + robeLagY * 0.4, 20 + robeLagX * 0.65, -20 + robeLagY);
    ctx.lineTo(2 + robeLagX * 0.45, -22 + robeLagY * 0.7);
    ctx.lineTo(-20 + robeLagX, -20 + robeLagY);
    ctx.quadraticCurveTo(-16 + robeLagX * 0.45, -40 + robeLagY * 0.4, -12.5, -62);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Золотая окантовка, пояс с красными камнями и золотой нагрудный крест (по референсу)
    ctx.strokeStyle = isMihAscended ? '#facc15' : '#eab308';
    ctx.lineWidth = isMihAscended ? 2.4 : 2;
    ctx.beginPath();
    ctx.moveTo(2, -104);
    ctx.quadraticCurveTo(2 + robeLagX * 0.18, -58, 2 + robeLagX * 0.45, -21 + robeLagY * 0.7);
    ctx.moveTo(-12.5, -62);
    ctx.lineTo(12.5, -62);
    ctx.stroke();

    if (isMihAscended) {
      // Золотой крест на груди по референсу
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#854d0e';
      ctx.lineWidth = 1.1;
      ctx.fillRect(1, -101, 4.2, 22);
      ctx.strokeRect(1, -101, 4.2, 22);
      ctx.fillRect(-5.5, -94, 16.5, 4.2);
      ctx.strokeRect(-5.5, -94, 16.5, 4.2);

      // Золотой пояс с алыми самоцветами на талии
      ctx.fillStyle = '#eab308';
      ctx.fillRect(-13.5, -63.5, 27, 4.4);
      ctx.strokeRect(-13.5, -63.5, 27, 4.4);
      ctx.fillStyle = '#dc2626';
      [-8, 0, 8].forEach((gx) => {
        ctx.beginPath(); ctx.arc(gx, -61.3, 1.5, 0, Math.PI * 2); ctx.fill();
      });
    } else {
      // Подвижный золотой наперсный крест на цепочке
      const crossOffX = Math.max(-3.5, Math.min(3.5, -dyn.accSway * 0.5));
      const crossOffY = Math.max(-2.5, Math.min(2.5, dyn.dragY * 0.15));
      ctx.fillStyle = '#facc15';
      ctx.fillRect(5 + crossOffX, -96 + crossOffY, 2.6, 11.5);
      ctx.fillRect(2.5 + crossOffX, -93 + crossOffY, 7.6, 2.6);
    }

    ctx.strokeStyle = isMihAscended ? 'rgba(216, 180, 254, 0.25)' : 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-7, -58);
    ctx.lineTo(-12 + robeLagX * 0.75, -23 + robeLagY * 0.85);
    ctx.moveTo(8, -58);
    ctx.lineTo(13 + robeLagX * 0.55, -23 + robeLagY * 0.85);
    ctx.stroke();

    ctx.fillStyle = isMihAscended ? '#facc15' : '#ffffff';
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 1.1;
    ctx.fillRect(-5.5, -108.5, 11.5, 4.5);
    ctx.strokeRect(-5.5, -108.5, 11.5, 4.5);

    ctx.fillStyle = '#7c4d25';
    ctx.strokeStyle = '#1c1917';
    ctx.lineWidth = 1.4;
    ctx.fillRect(-4.2, -112, 8.4, 7);
    ctx.strokeRect(-4.2, -112, 8.4, 7);

    this.drawPucciHead(ctx, 0, -120, isGravCast ? -0.22 * gP.active : 0, false, p.pucciStage || 1, -dyn.dragX * 0.28, dyn.dragY * 0.22, isMihAscended);

    if (p.blocking) {
      this.drawArm(ctx, 6, -101, 0.25, 1.85, 19.5, 19, 9.6, 8.4, sleeveCol2, '#8d5524', cuffCol);
      ctx.strokeStyle = p.pucciStage === 3 ? (isMihAscended ? '#c084fc' : '#fde047') : (p.pucciStage === 2 ? '#4ade80' : '#e2e8f0');
      ctx.lineWidth = 2.6;
      ctx.strokeRect(8, -114, 12, 36);
    } else if (isGravCast) {
      this.drawArm(ctx, 6, -101, 2.15 * gP.active, 0.32, 20, 19.5, 9.6, 8.4, sleeveCol2, '#8d5524', '#4ade80');
    } else if (pk) {
      const liftAng = pkP < 0.34 ? 0.52 : (0.52 + Math.min(1, (pkP - 0.34) / 0.56) * 0.58);
      this.drawArm(ctx, 6, -101, liftAng, 0.5, 19.5, 19, 9.6, 8.4, sleeveCol2, '#8d5524', cuffCol);
    } else if (isThrow) {
      this.drawArm(ctx, 6, -100, 0.2 + 1.5 * tP, 0.35, 21, 20, 9.8, 8.6, sleeveCol2, '#8d5524', cuffCol);
    } else if (isPunch) {
      this.drawArm(ctx, 6, -100, -0.25 + 1.8 * pP, 1.3 * (1 - pP) + 0.1, 22, 21.5, 10, 8.8, sleeveCol2, '#8d5524', cuffCol, true);
    } else if (p.item && p.item.type !== 'bone') {
      const holdAng = p.item.type === 'crate' ? 0.92 : 0.58;
      this.drawArm(ctx, 6, -101, holdAng, 0.68, 19.5, 19, 9.6, 8.4, sleeveCol2, '#8d5524', cuffCol);
    } else {
      this.drawArm(ctx, 6, -101, moving ? walk * 0.52 - 0.1 : -0.1 - breath * 0.03, 1.25, 19.5, 19, 9.6, 8.4, sleeveCol2, '#8d5524', cuffCol);
    }

    if (p.item) {
      if (p.item.type !== 'bone' && window.RENDER && RENDER.drawItemModel) {
        const hx = p.item.type === 'crate' ? 28 : 24;
        const hy = p.item.type === 'crate' ? -84 : -80;
        RENDER.drawItemModel(ctx, p.item.type, hx, hy, { scale: p.item.type === 'crate' ? 0.92 : 0.95 });
      } else {
        ctx.fillStyle = p.item.type === 'bone' ? '#f8fafc' : (p.item.type === 'brick' ? '#bc4749' : '#adb5bd');
        ctx.strokeStyle = '#140e1f';
        ctx.lineWidth = 1.3;
        ctx.fillRect(14, -86, 16, 11);
        ctx.strokeRect(14, -86, 16, 11);
      }
    }

    ctx.restore();
    ctx.restore();
  };

  // Вспомогательная отрисовка мускулатуры стендов (грудные мышцы и пресс)
  FIGHTERS.drawStandMuscles = function (ctx, topY, strokeCol, hiCol) {
    ctx.save();
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    // Грудные пластины
    ctx.moveTo(-13, topY + 13);
    ctx.quadraticCurveTo(-5, topY + 16, 0, topY + 13);
    ctx.quadraticCurveTo(5, topY + 16, 13, topY + 13);
    // Центральная линия и пресс
    ctx.moveTo(0, topY + 4);
    ctx.lineTo(0, topY + 43);
    ctx.moveTo(-7, topY + 23); ctx.lineTo(7, topY + 23);
    ctx.moveTo(-6, topY + 31); ctx.lineTo(6, topY + 31);
    ctx.moveTo(-5, topY + 39); ctx.lineTo(5, topY + 39);
    ctx.stroke();

    ctx.strokeStyle = hiCol;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-11, topY + 6); ctx.lineTo(-4, topY + 11);
    ctx.moveTo(11, topY + 6); ctx.lineTo(4, topY + 11);
    ctx.stroke();
    ctx.restore();
  };

  // --- КАНОНИЧНАЯ ОТРИСОВКА СТЕНДОВ ПУЧЧИ КАК В МАНГЕ ---
  FIGHTERS.drawPucciStand = function (ctx, p) {
    const s = p.stand;
    const stage = p.pucciStage || 1;
    if (stage === 3 && ((p.mihAwakenTimer || 0) > 0 || p.mihDashTimer > 0)) return;
    if (stage !== 3 && !s.active) return;

    ctx.save();
    const t = Date.now() * 0.0065;
    const hover = Math.sin(t) * 5.5;
    const isRemote = stage === 1 && s.remoteActive;
    const targetSX = isRemote ? s.remoteX : (p.x + p.facing * 48);
    const targetSY = isRemote ? (s.remoteY - 8) : (p.y - 10);
    const sFacing = isRemote ? s.remoteFacing : p.facing;
    const isGravCast = s.anim === 'gravCast' && (s.animTimer || 0) > 0;
    const isGun = s.anim === 'gun' && (s.animTimer || 0) > 0;
    const desiredLean = isRemote
      ? (s.remoteMode === 'rush' ? 0.18 : (s.remoteMode === 'disc' ? 0.14 : 0.08))
      : (isGravCast ? -0.16 : ((p._dyn ? p._dyn.lean : 0) * 0.7));
    const dyn = this.updateStandFollow ? this.updateStandFollow(p, targetSX, targetSY, desiredLean, isRemote ? 16 : 13) : { standX: targetSX, standY: targetSY, standLean: desiredLean, dragX: 0, dragY: 0 };

    const isDodging = (p.mihDodgeTimer || 0) > 0;
    const dodgeCurve = isDodging ? Math.sin((1 - p.mihDodgeTimer / 0.24) * Math.PI) : 0;
    const dodgeShiftX = isDodging ? (p.mihDodgeDir || 1) * 26 * dodgeCurve : 0;
    ctx.translate(dyn.standX + dodgeShiftX, dyn.standY + hover);
    ctx.scale(sFacing, 1);
    ctx.translate(0, -64);
    ctx.rotate(dyn.standLean);
    ctx.translate(0, 64);

    const isKick = s.anim === 'kick';
    const isRush = stage === 1 && s.remoteActive && s.remoteMode === 'rush';
    const isDisc = stage === 1 && s.remoteActive && s.remoteMode === 'disc';
    const isSleep = stage === 1 && s.remoteActive && s.remoteMode === 'sleep';
    const isPunch = s.anim === 'punch' || isRush;
    const kP = isKick ? (this.animPhase ? this.animPhase(s.animTimer, s.animDur).swing : Math.sin((1 - s.animTimer / s.animDur) * Math.PI)) : 0;
    const gunP = isGun && this.animPhase ? this.animPhase(s.animTimer, s.animDur) : null;
    const gravP = isGravCast && this.animPhase ? this.animPhase(s.animTimer, s.animDur) : null;
    const pP = isRush
      ? (0.5 + 0.5 * Math.sin(Date.now() * 0.072))
      : (s.anim === 'punch' ? (this.animPhase ? this.animPhase(s.animTimer, s.animDur).swing : Math.sin((1 - s.animTimer / s.animDur) * Math.PI)) : 0);

    if (stage === 1) {
      // =========================================================================
      // СТАДИЯ 1: WHITESNAKE (оптимизированная аура + плавные анимации Подлёта/Диска/Пистолета/Сна)
      // =========================================================================
      ctx.fillStyle = 'rgba(248, 250, 252, 0.16)';
      ctx.beginPath(); ctx.arc(0, -76, 72, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(148, 163, 184, 0.12)';
      ctx.beginPath(); ctx.arc(0, -76, 46, 0, Math.PI * 2); ctx.fill();

      // Ноги с чёрными полосами и металлическими кольцами
      this.drawLeg(ctx, -4.5, -52, -0.18, 0.28, 25, 26, 12.5, 10, '#e2e8f0', '#09090b', '#cbd5e1');
      this.drawLeg(ctx, 4.5, -52, isKick ? 1.56 * kP : 0.22, isKick ? 0.08 : 0.32, 25, 27, 13, 10.5, '#f8fafc', '#09090b', '#cbd5e1');

      // Задняя рука (чередуется в rush и участвует в жесте сна!)
      const backRushP = isRush ? (1 - pP) : 0;
      const backAng = isRush ? (-0.2 + 1.8 * backRushP) : (isSleep ? 0.95 : -0.14);
      const backElbow = isRush ? (1.25 * (1 - backRushP) + 0.1) : (isSleep ? 0.45 : 1.32);
      this.drawArm(ctx, -7, -101, backAng, backElbow, 20.5, 20, 10.4, 9.0, '#e2e8f0', '#f8fafc', '#09090b', isRush);

      // Мощный V-образный торс Whitesnake
      this.drawVTorso(ctx, -106, -52, 35, 21, [[0, '#ffffff'], [0.55, '#f1f5f9'], [1, '#cbd5e1']], '#09090b', 6);
      this.drawStandMuscles(ctx, -106, 'rgba(15, 23, 42, 0.42)', 'rgba(255, 255, 255, 0.9)');

      // Фирменный манга-текст GACT на коже Whitesnake
      ctx.save();
      ctx.font = '900 7.5px monospace';
      ctx.fillStyle = '#0f172a';
      ctx.fillText('GACT', -11, -88);
      ctx.fillText('TGAC', -9, -71);
      ctx.restore();

      // Чёрные кожаные ремни с металлическими кольцами-пряжками (как в манге)
      ctx.fillStyle = '#09090b';
      ctx.fillRect(-16, -98, 32, 4.2);
      ctx.fillRect(-13.5, -80, 27, 4.2);
      ctx.fillRect(-11.5, -62, 23, 4.2);

      // Металлические кольца на ремнях
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.6;
      [[-7, -96], [8, -96], [2, -78], [-5, -60], [6, -60]].forEach(([rx, ry]) => {
        ctx.beginPath(); ctx.arc(rx, ry, 3.1, 0, Math.PI * 2); ctx.stroke();
      });

      // Наплечники с вырезами и шипами
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#09090b';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(-16, -100, 8.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(16, -100, 8.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#09090b';
      ctx.beginPath(); ctx.arc(16, -100, 3.5, 0, Math.PI * 2); ctx.fill();

      // Голова палача Whitesnake: маска-шлем с короной и прорезями
      ctx.save();
      ctx.translate(0, -120);
      if (this.drawArakiFace) {
        this.drawArakiFace(ctx, 13.5, 13.8, '#f8fafc', '#cbd5e1');
      } else {
        ctx.fillStyle = '#f8fafc'; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(0, 0, 13.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }

      // Чёрная маска на верхней половине лица и высокий зубчатый венец
      ctx.fillStyle = '#09090b';
      ctx.beginPath();
      ctx.moveTo(-13.5, -2);
      ctx.lineTo(-13, -11);
      ctx.lineTo(-9, -22);
      ctx.lineTo(-4, -12);
      ctx.lineTo(1, -24);
      ctx.lineTo(6, -12);
      ctx.lineTo(11, -20);
      ctx.lineTo(13, -8);
      ctx.lineTo(13.5, -1);
      ctx.lineTo(3, -1);
      ctx.lineTo(1, 3);
      ctx.lineTo(-13.5, -2);
      ctx.closePath();
      ctx.fill();

      // Белые заклёпки на короне
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath(); ctx.arc(-8, -11, 1.4, 0, Math.PI * 2); ctx.arc(1, -12, 1.4, 0, Math.PI * 2); ctx.arc(9, -10, 1.4, 0, Math.PI * 2); ctx.fill();

      // Хищные красные глаза и полосы на щеках
      ctx.fillStyle = '#ef4444';
      ctx.shadowColor = '#ef4444';
      ctx.shadowBlur = 6;
      ctx.beginPath(); ctx.moveTo(3.5, -4.5); ctx.lineTo(10.5, -3.5); ctx.lineTo(9.5, -1.2); ctx.lineTo(4, -1.8); ctx.closePath(); ctx.fill();
      ctx.shadowBlur = 0;

      // Выразительный подбородок и стиснутые зубы
      ctx.strokeStyle = '#09090b';
      ctx.lineWidth = 1.3;
      ctx.strokeRect(4, 5.5, 6.5, 3);
      ctx.beginPath(); ctx.moveTo(6, 5.5); ctx.lineTo(6, 8.5); ctx.moveTo(8.2, 5.5); ctx.lineTo(8.2, 8.5); ctx.stroke();
      ctx.restore();

      // Передняя рука Whitesnake (3-фазные анимации Пистолета, Извлечения Диска, Кислотного Сна и Подлёта)
      if (isGun) {
        const gunKick = gunP.p > 0.35 && gunP.p < 0.72 ? Math.sin(((gunP.p - 0.35) / 0.37) * Math.PI) * 0.22 : 0;
        const aimAng = 1.48 * gunP.active - gunKick;
        this.drawArm(ctx, 7, -100, aimAng, 0.15, 22, 21, 10.6, 9.2, '#f8fafc', '#f8fafc', '#09090b');
        ctx.save();
        ctx.translate(7 + Math.sin(aimAng) * 34, -100 + Math.cos(aimAng) * 34);
        ctx.rotate(-gunKick * 1.4);
        ctx.fillStyle = '#1e293b'; ctx.strokeStyle = '#09090b'; ctx.lineWidth = 1.4;
        ctx.fillRect(0, -5, 19, 6.5); ctx.strokeRect(0, -5, 19, 6.5);
        ctx.fillRect(0, 0, 6, 8.5);
        if (gunKick > 0.08) {
          ctx.fillStyle = '#fde047';
          ctx.beginPath(); ctx.arc(22, -2, 6 * gunKick * 4, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      } else if (isDisc) {
        // 3-фазная анимация извлечения DISC из головы противника
        const discProg = Math.max(0, Math.min(1, 1 - (s.remoteTimer || 0) / 2.0));
        const reachAng = discProg < 0.35 ? (0.4 + (discProg / 0.35) * 1.25) : (1.65 - Math.min(1, (discProg - 0.35) / 0.65) * 0.55);
        this.drawArm(ctx, 7, -100, reachAng, 0.25 + discProg * 0.35, 22, 21, 10.6, 9.2, '#f8fafc', '#f8fafc', '#09090b');
        if (discProg > 0.28) {
          const pullDist = (discProg - 0.28) / 0.72;
          const dxD = 42 - pullDist * 14;
          const dyD = -108 - Math.sin(pullDist * Math.PI) * 12;
          ctx.save();
          ctx.translate(dxD, dyD);
          ctx.rotate(t * 5);
          ctx.fillStyle = '#f8fafc';
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(0, 0, 10.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#fde047';
          ctx.beginPath(); ctx.arc(0, 0, 3.2, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
      } else if (isSleep) {
        this.drawArm(ctx, 7, -100, 1.05 + Math.sin(t * 2) * 0.1, 0.38, 21.5, 21, 10.6, 9.2, '#f8fafc', '#f8fafc', '#09090b');
      } else if (isPunch) {
        this.drawArm(ctx, 7, -100, -0.2 + 1.8 * pP, 1.3 * (1 - pP) + 0.1, 23, 22.5, 10.6, 9.4, '#f8fafc', '#f8fafc', '#09090b', true);
      } else {
        this.drawArm(ctx, 7, -100, -0.05, 1.3, 20.5, 20, 10.4, 9.0, '#f8fafc', '#f8fafc', '#09090b');
      }

      if (s.remoteActive) {
        ctx.scale(sFacing, 1);
        const hpLeft = Math.max(0, 200 - (s.remoteDamageTaken || 0));
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.fillRect(-24, -156, 48, 6);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(-24, -156, 48 * (hpLeft / 200), 6);
      }
    } else if (stage === 2) {
      // =========================================================================
      // СТАДИЯ 2: C-MOON (оптимизированная аура + жест смены гравитации)
      // =========================================================================
      ctx.fillStyle = 'rgba(74, 222, 128, 0.18)';
      ctx.beginPath(); ctx.arc(0, -76, 74, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(22, 163, 74, 0.14)';
      ctx.beginPath(); ctx.arc(0, -76, 48, 0, Math.PI * 2); ctx.fill();

      // Ноги с золотыми кольцами и стрелками
      this.drawLeg(ctx, -4.5, -52, -0.16, 0.26, 25, 26, 12.5, 10.5, '#15803d', '#052e16', '#facc15');
      this.drawLeg(ctx, 4.5, -52, isKick ? 1.56 * kP : 0.2, isKick ? 0.08 : 0.3, 25, 27, 13, 11, '#22c55e', '#052e16', '#facc15');
      this.drawArm(ctx, -7, -101, isGravCast ? (-2.15 * gravP.active) : -0.14, isGravCast ? 0.32 : 1.32, 20.5, 20, 10.5, 9.2, '#16a34a', '#4ade80', '#facc15');

      // Атлетичный зелёный торс C-Moon с чёрными вставками
      this.drawVTorso(ctx, -106, -52, 35, 22, [[0, '#4ade80'], [0.55, '#22c55e'], [1, '#15803d']], '#052e16', 6);
      this.drawStandMuscles(ctx, -106, 'rgba(5, 46, 22, 0.5)', 'rgba(187, 247, 208, 0.65)');

      // Чёрный нагрудный крест-панцирь с золотыми стрелками гравитации
      ctx.fillStyle = '#090d16';
      ctx.beginPath();
      ctx.moveTo(-12, -104); ctx.lineTo(12, -104); ctx.lineTo(5, -76); ctx.lineTo(-5, -76);
      ctx.closePath();
      ctx.fill();

      // Золотые стрелки на груди и поясе
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -98); ctx.lineTo(0, -80);
      ctx.moveTo(-4, -93); ctx.lineTo(0, -99); ctx.lineTo(4, -93);
      ctx.moveTo(-4, -85); ctx.lineTo(0, -79); ctx.lineTo(4, -85);
      ctx.stroke();

      // Золотые плечевые кольца с шипами
      ctx.fillStyle = '#090d16';
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(-16.5, -100, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(16.5, -100, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      // Голова C-Moon: высокий золотой гребень, красные глаза, швы на рту (как в манге)
      ctx.save();
      ctx.translate(0, -120);
      if (this.drawArakiFace) {
        this.drawArakiFace(ctx, 13.8, 14, '#4ade80', '#16a34a');
      } else {
        ctx.fillStyle = '#4ade80'; ctx.strokeStyle = '#052e16'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(0, 0, 13.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }

      // Высокий золотой гребень-ирокез с чёрными полосами
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#052e16';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-8, -11);
      ctx.lineTo(-4, -27);
      ctx.lineTo(2, -28);
      ctx.lineTo(7, -11);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Чёрные боковые пластины шлема
      ctx.fillStyle = '#090d16';
      ctx.beginPath(); ctx.arc(-10, -4, 5.5, 0, Math.PI * 2); ctx.fill();

      // Ярко-красные глаза C-Moon с чёрной обводкой
      ctx.fillStyle = '#090d16';
      ctx.fillRect(2.5, -5, 8.5, 5.2);
      ctx.fillStyle = '#ef4444';
      ctx.shadowColor = '#ef4444';
      ctx.shadowBlur = 7;
      ctx.beginPath(); ctx.arc(6.8, -2.4, 2.3, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;

      // Зашитый рот C-Moon (вертикальные стежки как в манге)
      ctx.strokeStyle = '#052e16';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(3, 6.5); ctx.lineTo(10.5, 6.5);
      for (let sxPos = 4.5; sxPos <= 9.5; sxPos += 2.5) {
        ctx.moveTo(sxPos, 4.5); ctx.lineTo(sxPos, 8.5);
      }
      ctx.stroke();
      ctx.restore();

      if (isGravCast) {
        this.drawArm(ctx, 7, -100, 2.2 * gravP.active, 0.30, 21.5, 21, 10.6, 9.4, '#22c55e', '#4ade80', '#facc15');
      } else if (isPunch) {
        this.drawArm(ctx, 7, -100, -0.2 + 1.75 * pP, 1.3 * (1 - pP) + 0.1, 23, 22.5, 10.6, 9.4, '#22c55e', '#4ade80', '#facc15', true);
      } else {
        this.drawArm(ctx, 7, -100, -0.05, 1.3, 20.5, 20, 10.5, 9.2, '#22c55e', '#4ade80', '#facc15');
      }
    } else {
      // =========================================================================
      // СТАДИЯ 3: MADE IN HEAVEN (оптимизированная аура + физика хвоста и крыльев)
      // =========================================================================
      ctx.fillStyle = 'rgba(254, 240, 138, 0.22)';
      ctx.beginPath(); ctx.arc(-8, -74, 82, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
      ctx.beginPath(); ctx.arc(-8, -74, 52, 0, Math.PI * 2); ctx.fill();

      // Развевающийся золотой хвост кентавра с инерцией скорости
      const tailLagX = -(dyn.dragX || 0) * 0.65;
      const tailLagY = (dyn.dragY || 0) * 0.45 + Math.sin(t * 2.8) * 3.5;
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#a16207';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-40, -68);
      ctx.quadraticCurveTo(-56 + tailLagX * 0.5, -74 + tailLagY, -64 + tailLagX, -52 + tailLagY);
      ctx.quadraticCurveTo(-50 + tailLagX * 0.4, -56 + tailLagY * 0.5, -38, -58);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Задние копыта и ноги белого коня с золотыми подковами
      const gallop = Math.sin(t * 2.5) * 0.25;
      this.drawLeg(ctx, -34, -52, -0.35 + gallop, 0.45, 24, 26, 9.5, 7.5, '#f1f5f9', '#eab308', '#38bdf8');
      this.drawLeg(ctx, -24, -52, -0.15 - gallop, 0.35, 24, 26, 10, 8, '#ffffff', '#eab308', '#38bdf8');

      // Конский круп и туловище с золотой сбруей и перьями
      const horseGrad = ctx.createLinearGradient(-42, -78, 6, -48);
      horseGrad.addColorStop(0, '#f8fafc');
      horseGrad.addColorStop(0.5, '#ffffff');
      horseGrad.addColorStop(1, '#e2e8f0');
      ctx.fillStyle = horseGrad;
      ctx.strokeStyle = '#ca8a04';
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(-40, -72);
      ctx.quadraticCurveTo(-20, -78, 8, -72);
      ctx.quadraticCurveTo(14, -60, 6, -50);
      ctx.lineTo(-34, -50);
      ctx.quadraticCurveTo(-44, -58, -40, -72);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Золотые крылья-перья на боках кентавра
      ctx.fillStyle = '#fef08a';
      ctx.strokeStyle = '#ca8a04';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-14, -72);
      ctx.lineTo(-34, -86 + Math.sin(t * 2) * 3);
      ctx.lineTo(-26, -74);
      ctx.lineTo(-38, -78 + Math.sin(t * 2) * 3);
      ctx.lineTo(-22, -66);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Циферблат часов на бедре кентавра
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(-28, -62, 6.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-28, -62);
      ctx.lineTo(-28 + Math.cos(t * 6) * 5, -62 + Math.sin(t * 6) * 5);
      ctx.stroke();

      // Передние ноги кентавра
      this.drawLeg(ctx, -2, -52, -0.12 - gallop * 0.6, 0.25, 25, 26, 10.5, 8.5, '#f8fafc', '#eab308', '#38bdf8');
      this.drawLeg(ctx, 8, -52, isKick ? 1.55 * kP : (0.28 + gallop * 0.6), isKick ? 0.1 : 0.35, 25, 27, 11, 9, '#ffffff', '#eab308', '#38bdf8');

      // Верхний человеческий V-образный торс Made in Heaven
      this.drawArm(ctx, -5, -101, -0.15, 1.3, 20, 20, 9.8, 8.6, '#f8fafc', '#ffffff', '#eab308');
      this.drawVTorso(ctx, -106, -56, 32, 20, [[0, '#ffffff'], [0.6, '#f8fafc'], [1, '#e2e8f0']], '#ca8a04', 6);
      this.drawStandMuscles(ctx, -106, 'rgba(202, 138, 4, 0.38)', 'rgba(255, 255, 255, 0.95)');

      // Золотые наплечники-перья
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#854d0e';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-16, -104); ctx.lineTo(-26, -112); ctx.lineTo(-14, -95); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(16, -104); ctx.lineTo(26, -112); ctx.lineTo(14, -95); ctx.closePath(); ctx.fill(); ctx.stroke();

      // Спидометр / циферблат на груди со стрелкой
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(3, -88, 7.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(3, -88);
      ctx.lineTo(3 + Math.cos(t * 8) * 6, -88 + Math.sin(t * 8) * 6);
      ctx.stroke();

      // Голова Made in Heaven с перьями-крыльями и циферблатами в глазах
      ctx.save();
      ctx.translate(0, -120);
      if (this.drawArakiFace) {
        this.drawArakiFace(ctx, 13.2, 13.5, '#ffffff', '#e2e8f0');
      } else {
        ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#ca8a04'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(0, 0, 13.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }

      // Крылья-перья по бокам головы и золотой гребень
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#854d0e';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-11, -5); ctx.lineTo(-25, -22); ctx.lineTo(-14, -13); ctx.lineTo(-22, -28); ctx.lineTo(-4, -11);
      ctx.closePath(); ctx.fill(); ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(4, -12); ctx.lineTo(18, -26); ctx.lineTo(11, -6);
      ctx.closePath(); ctx.fill(); ctx.stroke();

      // Глаза-спидометры
      ctx.fillStyle = '#0f172a';
      ctx.beginPath(); ctx.arc(6.5, -2.2, 3.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath(); ctx.arc(6.5, -2.2, 2.2, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(6.5, -2.2); ctx.lineTo(8.5, -4); ctx.stroke();
      ctx.restore();

      if (isPunch) {
        this.drawArm(ctx, 6, -100, -0.2 + 1.75 * pP, 1.3 * (1 - pP) + 0.1, 22.5, 22, 10, 9, '#ffffff', '#ffffff', '#eab308', true);
      } else {
        this.drawArm(ctx, 6, -100, -0.05, 1.3, 20, 20, 9.8, 8.6, '#ffffff', '#ffffff', '#eab308');
      }
    }

    ctx.restore();
  };
})();
