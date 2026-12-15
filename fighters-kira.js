(function () {
  if (!window.FIGHTERS) window.FIGHTERS = {};

  FIGHTERS.drawKira = function (ctx, p, liftOffset = 0) {
    const ult = liftOffset > 0 || (p.stand && p.stand.btdPhase === 1);
    let lift = 0;
    let btdProg = 0;
    if (ult) {
      const rem = (p.stand && p.stand.btdTimer !== undefined) ? p.stand.btdTimer : 2.5;
      btdProg = Math.max(0, Math.min(1, (5.0 - rem) / 5.0));
      // Плавный отрыв от земли вместо резкого телепорта в небо
      const takeoff = this.smoothstep ? this.smoothstep(Math.min(1, btdProg / 0.16)) : Math.min(1, btdProg / 0.16);
      const flyAway = btdProg > 0.7 ? Math.pow((btdProg - 0.7) / 0.3, 2) * 520 : 0;
      lift = Math.max(220, liftOffset * 2.1) * takeoff + btdProg * 90 + flyAway;
    }
    const t = Date.now() * 0.032;

    const mv = this.getMoveSpeed(p);
    const moving = mv.isMoving && p.anim !== 'kick' && lift === 0;
    const walk = moving ? Math.sin(mv.walkPhase) * 0.52 : 0;
    const breath = Math.sin(Date.now() * 0.0045);
    const pk = p.pickup;
    const pkP = pk ? Math.min(1, pk.elapsed / Math.max(0.05, pk.duration)) : 0;
    const isThrow = p.anim === 'throw';
    const isClick = p.anim === 'click' && (p.animTimer || 0) > 0;
    const controllingBubble = Boolean(p.stand && p.stand.bubble);
    const tP = isThrow ? (this.animPhase ? this.animPhase(p.animTimer, p.animDur).swing : Math.sin((1 - p.animTimer / Math.max(0.05, p.animDur)) * Math.PI)) : 0;
    const clkP = isClick && this.animPhase ? this.animPhase(p.animTimer, p.animDur) : null;

    let targetLean = moving ? 0.10 : (p.anim === 'punch' ? 0.12 : (p.anim === 'kick' ? -0.15 : 0.02 + breath * 0.015));
    if (!p.onGround && !ult) targetLean = (p.vy || 0) < 0 ? -0.08 : 0.10;
    if (pk) targetLean = pkP < 0.34 ? 0.34 : (0.34 * (1 - Math.min(1, (pkP - 0.34) / 0.56)));
    else if (isClick) targetLean = -0.06 * clkP.active;
    else if (controllingBubble) targetLean = 0.06;
    else if (isThrow) targetLean = 0.16 * tP;

    const dyn = this.updateSecondaryMotion ? this.updateSecondaryMotion(p, targetLean) : { lean: targetLean, dragX: 0, dragY: 0, accSway: 0, landSquash: 0 };
    const lean = dyn.lean;
    const bob = moving ? Math.abs(Math.cos(mv.walkPhase)) * 3.0 : (lift === 0 ? (breath * 1.2 - dyn.landSquash * 42) : 0);

    ctx.save();
    ctx.translate(p.x, p.y);
    if (p.onGround && lift === 0) this.drawShadow(ctx, 28);
    if (dyn.landSquash > 0.002 && !ult) {
      ctx.scale(1 + dyn.landSquash * 0.4, 1 - dyn.landSquash * 0.5);
    }

    if (ult) {
      ctx.save();
      ctx.translate(0, -lift - 75);
      ctx.strokeStyle = 'rgba(255,190,11,0.58)';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(0, 0, 76, 0, Math.PI * 2);
      ctx.stroke();
      const ha = -Date.now() * 0.015;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(ha) * 60, Math.sin(ha) * 60);
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(ha * 0.25) * 42, Math.sin(ha * 0.25) * 42);
      ctx.stroke();
      ctx.restore();
    }

    ctx.translate(0, -lift - bob);
    ctx.scale(p.facing, 1);
    if (p.flash > 0) {
      ctx.shadowColor = '#ff4d6d';
      ctx.shadowBlur = 16;
    }

    if (ult) {
      const bm = ctx.createLinearGradient(0, -160, 0, 260);
      bm.addColorStop(0, 'rgba(255,112,166,0)');
      bm.addColorStop(0.35, 'rgba(255,112,166,0.45)');
      bm.addColorStop(0.75, 'rgba(131,56,236,0.3)');
      bm.addColorStop(1, 'rgba(131,56,236,0)');
      ctx.fillStyle = bm;
      ctx.fillRect(-44, -160, 88, 420);
      ctx.rotate(-0.22 + Math.sin(t) * 0.05);
    }

    const isKick = p.anim === 'kick', isPunch = p.anim === 'punch';
    const kP = isKick ? (this.animPhase ? this.animPhase(p.animTimer, p.animDur).swing : Math.sin((1 - p.animTimer / p.animDur) * Math.PI)) : 0;
    const pP = isPunch ? (this.animPhase ? this.animPhase(p.animTimer, p.animDur).swing : Math.sin((1 - p.animTimer / p.animDur) * Math.PI)) : 0;
    const bB = moving ? Math.max(0.16, -Math.sin(mv.walkPhase) * 0.48 + 0.3) : (p.onGround && lift === 0 ? (0.12 + dyn.landSquash * 2) : 0.45);
    const bF = moving ? Math.max(0.16, Math.sin(mv.walkPhase) * 0.48 + 0.3) : (p.onGround && lift === 0 ? (0.14 + dyn.landSquash * 2) : 0.35);

    // Задняя пола (фалда) фиолетового пиджака Киры (динамически реагирует на бег, прыжки и BTD!)
    const coatLagX = ult ? (-10 - Math.sin(t * 0.8) * 5) : (-dyn.dragX * 0.72);
    const coatLagY = ult ? 6 : (dyn.dragY * 0.55);
    ctx.save();
    ctx.fillStyle = '#5a189a';
    ctx.strokeStyle = '#1b1124';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-12, -54);
    ctx.quadraticCurveTo(-18 + coatLagX * 0.55, -42 + coatLagY * 0.5, -18 + coatLagX, -32 + coatLagY);
    ctx.lineTo(-4 + coatLagX * 0.4, -36 + coatLagY * 0.6);
    ctx.lineTo(-3, -52);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Ноги (строгие фиолетовые брюки со стрелками и коричневые туфли)
    this.drawLeg(ctx, -4, -54, ult ? -0.3 : (moving ? -walk : -0.15), bB, 26, 27, 13, 11, '#7b46a8', '#6f4518', '#5a189a', 'rgba(255,255,255,0.22)');
    this.drawLeg(ctx, 4, -54, ult ? 0.42 : (isKick ? 1.52 * kP : (moving ? walk : 0.18)), isKick ? 0.12 : bF, 26, 27, 13.5, 11.5, '#9d65c9', '#8b5e34', '#5a189a', 'rgba(255,255,255,0.28)');

    // Верхняя часть корпуса с наклоном
    ctx.save();
    if (!ult) {
      ctx.translate(0, -55);
      ctx.rotate(lean);
      ctx.translate(0, 55);
    }

    // Задняя рука
    this.drawArm(ctx, -6, -101, ult ? 2.55 - Math.sin(t) * 0.12 : (moving ? -walk * 0.52 - 0.12 : -0.15 + breath * 0.03), ult ? 0.45 : 1.2, 19.5, 19, 9.6, 8.2, '#7b46a8', '#f1c29b', '#ffffff');

    // Приталенный V-образный двубортный пиджак Киры
    const sg = ctx.createLinearGradient(-16, -106, 16, -48);
    sg.addColorStop(0, '#c77dff');
    sg.addColorStop(0.45, '#9d65c9');
    sg.addColorStop(1, '#6930c3');
    ctx.fillStyle = sg;
    ctx.strokeStyle = '#1b1124';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(-16.5, -106);
    ctx.lineTo(16.5, -106);
    ctx.lineTo(13, -76);
    ctx.lineTo(16, -48);
    ctx.lineTo(-16, -48);
    ctx.lineTo(-13, -76);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Рельефные лацканы воротника и складки пиджака
    ctx.strokeStyle = '#3c096c';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-2, -106);
    ctx.lineTo(-2, -48);
    ctx.moveTo(-12, -76);
    ctx.lineTo(-4, -74);
    ctx.moveTo(11, -78);
    ctx.lineTo(6, -75);
    ctx.stroke();

    // Голубая рубашка в вырезе
    ctx.fillStyle = '#90e0ef';
    ctx.strokeStyle = '#1b1124';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-4, -106);
    ctx.lineTo(10.5, -106);
    ctx.lineTo(4.5, -80);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Фирменный подвижный галстук с черепами Killer Queen (реагирует на ускорение, торможение и прыжки)
    const tieLagX = Math.max(-4.5, Math.min(6.5, (ult ? -4.5 : -dyn.accSway * 0.75 - dyn.dragX * 0.14)));
    const tieLagY = Math.max(-3.5, Math.min(4.0, dyn.dragY * 0.25));
    ctx.fillStyle = '#241b35';
    ctx.beginPath();
    ctx.moveTo(2, -105);
    ctx.lineTo(7.5, -105);
    ctx.quadraticCurveTo(6.8 + tieLagX * 0.5, -89, 6.5 + tieLagX, -75 + tieLagY);
    ctx.lineTo(4.2 + tieLagX * 1.1, -70.5 + tieLagY);
    ctx.lineTo(2 + tieLagX * 0.9, -75 + tieLagY);
    ctx.quadraticCurveTo(2 + tieLagX * 0.4, -89, 2, -105);
    ctx.closePath();
    ctx.fill();
    this.drawSkull(ctx, 4.7 + tieLagX * 0.28, -97 + tieLagY * 0.2, 2.4);
    this.drawSkull(ctx, 4.7 + tieLagX * 0.65, -86.5 + tieLagY * 0.55, 2.4);

    // Золотые пуговицы
    ctx.fillStyle = '#ffbe0b';
    ctx.beginPath();
    ctx.arc(-2, -72, 2.3, 0, Math.PI * 2);
    ctx.arc(-2, -61, 2.3, 0, Math.PI * 2);
    ctx.fill();

    // Шея и скуластая голова Араки
    ctx.fillStyle = '#dba074';
    ctx.strokeStyle = '#1b1124';
    ctx.lineWidth = 1.4;
    ctx.fillRect(-4.2, -112, 8.4, 7.5);
    ctx.strokeRect(-4.2, -112, 8.4, 7.5);

    ctx.save();
    ctx.translate(0, -120);
    if (ult) ctx.rotate(-0.48 + Math.sin(t * 1.6) * 0.1);

    this.drawArakiFace(ctx, 13.4, 13.8, '#f1c29b', '#dca378');

    // Зачёсанные светлые волосы Киры с динамичной инерцией прядей (затухают в покое)
    const hairLagX = ult ? (-4.5 - Math.sin(t * 1.6) * 2.5) : (-dyn.dragX * 0.24);
    const hairLagY = ult ? 2 : (dyn.dragY * 0.18);
    ctx.fillStyle = '#f4d35e';
    ctx.strokeStyle = '#1b1124';
    ctx.lineWidth = 1.55;
    ctx.beginPath();
    ctx.arc(-1, -4, 14.2, Math.PI, 0.15);
    ctx.lineTo(13.2 + hairLagX * 0.25, -10.5 + hairLagY * 0.25);
    ctx.lineTo(4.5 + hairLagX * 0.3, -16.5 + hairLagY * 0.35);
    ctx.lineTo(-5.2 + hairLagX * 0.5, -17.5 + hairLagY * 0.3);
    ctx.lineTo(-15.0 + hairLagX * 0.9, -11.5 + hairLagY * 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Подвижная задняя прядь на затылке
    ctx.beginPath();
    ctx.moveTo(-12.5, -8);
    ctx.quadraticCurveTo(-16 + hairLagX * 0.8, -1 + hairLagY * 0.5, -13.5 + hairLagX * 1.15, 5.5 + hairLagY * 0.7);
    ctx.lineTo(-10.5 + hairLagX * 0.5, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Штриховка прядей волос
    ctx.strokeStyle = '#b58328';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-8, -10); ctx.lineTo(6, -8);
    ctx.moveTo(-6, -13); ctx.lineTo(8, -11);
    ctx.moveTo(-10, -7); ctx.lineTo(1, -6);
    ctx.stroke();

    // Холодные голубые глаза Киры с бликом
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(4.5, -3.2, 5.6, 3.4);
    ctx.fillStyle = '#3a86ff';
    ctx.fillRect(6.5, -3.2, 2.9, 3.4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(7.3, -2.8, 1.1, 1.1);
    ctx.strokeStyle = '#5c4738';
    ctx.lineWidth = 1.65;
    ctx.beginPath();
    ctx.moveTo(4, -5.8);
    ctx.lineTo(11, -4.5);
    ctx.stroke();

    if (ult) {
      ctx.fillStyle = '#7209b7';
      ctx.beginPath();
      ctx.ellipse(6.5, 5.8, 5.6, 4.4 + Math.sin(t * 2.2) * 1.1, 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(3.2, 2.6, 6.5, 1.6);
    } else {
      // Фирменная спокойная ухмылка Киры
      ctx.strokeStyle = '#5c4738';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(4.5, 6.5);
      ctx.quadraticCurveTo(8, 7.2, 10.5, 5.2);
      ctx.stroke();
    }
    ctx.restore();

    // Передняя рука Киры
    if (ult) {
      this.drawArm(ctx, 6, -100, 2.35 + Math.sin(t) * 0.12, 0.45, 20, 19.5, 9.8, 8.4, '#9d65c9', '#f1c29b', '#ffffff');
    } else if (p.blocking) {
      this.drawArm(ctx, 6, -101, 0.25, 1.85, 19.5, 19, 9.8, 8.4, '#9d65c9', '#f1c29b', '#ffffff');
      ctx.strokeStyle = '#ff70a6';
      ctx.lineWidth = 2.6;
      ctx.strokeRect(8, -115, 12, 37);
    } else if (isClick) {
      // Культовый щелчок детонатора Killer Queen (подъём кисти -> нажатие большим пальцем)
      const clickAng = 0.2 + 1.05 * clkP.active;
      this.drawArm(ctx, 6, -101, clickAng, 1.15 - 0.55 * clkP.active, 19.5, 19, 9.8, 8.4, '#9d65c9', '#f1c29b', '#ffffff');
      if (clkP.active > 0.6) {
        ctx.fillStyle = '#ffbe0b';
        ctx.beginPath();
        ctx.arc(32, -96, 4.5 * clkP.active, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (controllingBubble) {
      // Плавный жест управления траекторией воздушного пузыря
      this.drawArm(ctx, 6, -101, 1.12 + breath * 0.06, 0.42, 19.5, 19, 9.8, 8.4, '#9d65c9', '#f1c29b', '#ffffff');
    } else if (pk) {
      const liftAng = pkP < 0.34 ? 0.52 : (0.52 + Math.min(1, (pkP - 0.34) / 0.56) * 0.58);
      this.drawArm(ctx, 6, -101, liftAng, 0.5, 19.5, 19, 9.8, 8.4, '#9d65c9', '#f1c29b', '#ffffff');
    } else if (isThrow) {
      this.drawArm(ctx, 6, -100, 0.2 + 1.5 * tP, 0.35, 21, 20, 10, 8.6, '#9d65c9', '#f1c29b', '#ffffff');
    } else if (isPunch) {
      this.drawArm(ctx, 6, -100, -0.25 + 1.8 * pP, 1.3 * (1 - pP) + 0.1, 22, 21.5, 10.2, 8.8, '#9d65c9', '#f1c29b', '#ffffff', true);
    } else if (p.item) {
      const holdAng = p.item.type === 'crate' ? 0.92 : 0.58;
      this.drawArm(ctx, 6, -101, holdAng, 0.68, 19.5, 19, 9.8, 8.4, '#9d65c9', '#f1c29b', '#ffffff');
    } else {
      this.drawArm(ctx, 6, -101, moving ? walk * 0.52 - 0.1 : -0.1 - breath * 0.03, 1.25, 19.5, 19, 9.8, 8.4, '#9d65c9', '#f1c29b', '#ffffff');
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

    if (!ult) {
      ctx.restore();
    }

    if (ult) {
      ctx.scale(p.facing, 1);
      ctx.font = '900 20px sans-serif';
      ctx.fillStyle = '#ffbe0b';
      ctx.strokeStyle = '#1b1124';
      ctx.lineWidth = 3.5;
      const b1 = Math.sin(t * 1.4) * 6, b2 = Math.cos(t * 1.4) * 6;
      ctx.strokeText('ХА-ХА-ХА-ХА!', -62, -162 + b1);
      ctx.fillText('ХА-ХА-ХА-ХА!', -62, -162 + b1);
      ctx.font = '900 14px sans-serif';
      ctx.fillStyle = '#ff70a6';
      ctx.strokeText('BITE ZA DUSTO!', -55, -140 + b2);
      ctx.fillText('BITE ZA DUSTO!', -55, -140 + b2);
    }
    ctx.restore();
  };

  FIGHTERS.drawKillerQueen = function (ctx, p) {
    const s = p.stand;
    if (!s.active || s.mode !== 1) return;

    const hover = Math.sin(Date.now() * 0.006) * 5.5;
    const isKick = s.anim === 'kick';
    const isPunch = s.anim === 'punch';
    const isSlam = s.anim === 'slam' && (s.animTimer || 0) > 0;
    const isBelly = s.anim === 'belly' && (s.animTimer || 0) > 0;
    const isClick = s.anim === 'click' && (s.animTimer || 0) > 0;

    const slamP = isSlam && this.animPhase ? this.animPhase(s.animTimer, s.animDur) : null;
    const bellyP = isBelly && this.animPhase ? this.animPhase(s.animTimer, s.animDur) : null;
    const clickP = isClick && this.animPhase ? this.animPhase(s.animTimer, s.animDur) : null;

    const advX = (isPunch || isKick || isSlam) ? 58 : 46;
    const desiredLean = isSlam
      ? (-0.18 * (1 - slamP.active) + 0.34 * slamP.active)
      : (isBelly ? -0.14 * bellyP.active : (isClick ? -0.08 * clickP.active : ((p._dyn ? p._dyn.lean : 0) * 0.7)));
    const dyn = this.updateStandFollow ? this.updateStandFollow(p, p.x + p.facing * advX, p.y - 10, desiredLean, 14) : { standX: p.x + p.facing * advX, standY: p.y - 10, standLean: desiredLean, dragX: 0 };

    ctx.save();
    ctx.translate(dyn.standX, dyn.standY + hover + (isSlam ? slamP.active * 12 : 0));
    ctx.scale(p.facing, 1);
    ctx.translate(0, -64);
    ctx.rotate(dyn.standLean);
    ctx.translate(0, 64);

    // Оптимизированная розовая взрывная аура Killer Queen (без per-frame createRadialGradient)
    ctx.fillStyle = 'rgba(255, 112, 166, 0.18)';
    ctx.beginPath(); ctx.arc(0, -76, 74, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(155, 93, 229, 0.14)';
    ctx.beginPath(); ctx.arc(0, -76, 48, 0, Math.PI * 2); ctx.fill();

    const kP = isKick ? (this.animPhase ? this.animPhase(s.animTimer, s.animDur).swing : Math.sin((1 - s.animTimer / s.animDur) * Math.PI)) : 0;
    const pP = isPunch ? (this.animPhase ? this.animPhase(s.animTimer, s.animDur).swing : Math.sin((1 - s.animTimer / s.animDur) * Math.PI)) : 0;

    this.drawLeg(ctx, -4, -52, -0.15, 0.25, 25, 25, 12.8, 10.5, '#e57a9d', '#ffb3c6', '#1d1e2c');
    this.drawLeg(ctx, 4, -52, isKick ? 1.55 * kP : 0.18, isKick ? 0.08 : 0.28, 25, 26, 13.2, 11, '#ff8fab', '#ffccd5', '#1d1e2c');
    this.drawArm(ctx, -7, -100, isBelly ? (-0.55 * bellyP.active) : -0.12, 1.3, 19.5, 19.5, 10, 8.8, '#e57a9d', '#ff8fab', '#1d1e2c');

    // Мощный атлетичный V-образный торс Killer Queen
    const kg = ctx.createLinearGradient(-17, -105, 17, -52);
    kg.addColorStop(0, '#ffccd5');
    kg.addColorStop(0.45, '#ff8fab');
    kg.addColorStop(1, '#e57a9d');
    ctx.fillStyle = kg;
    ctx.strokeStyle = '#590d22';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(-17.5, -105);
    ctx.lineTo(17.5, -105);
    ctx.lineTo(11.5, -52);
    ctx.lineTo(-11.5, -52);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Рельеф мышц груди и пресса
    ctx.strokeStyle = '#a4133c';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-10, -98); ctx.lineTo(-5, -84); ctx.lineTo(-9, -66);
    ctx.moveTo(10, -98); ctx.lineTo(5, -84); ctx.lineTo(9, -66);
    ctx.moveTo(0, -98); ctx.lineTo(0, -62);
    ctx.moveTo(-7, -75); ctx.lineTo(7, -75);
    ctx.moveTo(-6.5, -68); ctx.lineTo(6.5, -68);
    ctx.stroke();

    // Плавное раскрытие полости в животе для воздушного пузыря Stray Cat
    const bellyOpen = s.bubble ? 1 : (isBelly ? bellyP.active : 0);
    if (bellyOpen > 0.05) {
      const bw = 16 * bellyOpen;
      ctx.fillStyle = '#1b1124';
      ctx.fillRect(-bw * 0.5, -94, bw, 28);
      if (bellyOpen > 0.35) {
        const catBob = Math.sin(Date.now() * 0.012) * 1.4;
        ctx.fillStyle = '#80ed99';
        ctx.beginPath();
        ctx.arc(2, -80 + catBob, 7 * bellyOpen, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffbe0b';
        ctx.beginPath();
        ctx.arc(4, -81 + catBob, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ff4d6d';
        ctx.beginPath();
        ctx.moveTo(-4, -86 + catBob);
        ctx.lineTo(1, -92 + catBob);
        ctx.lineTo(6, -86 + catBob);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Кожаный пояс-юбка с золотым черепом и мягкой инерцией при рывках
    const skirtLag = -Math.max(-6, Math.min(8, (dyn.dragX || 0) * 0.32));
    ctx.fillStyle = '#1d1e2c';
    ctx.beginPath();
    ctx.moveTo(-14.5, -60);
    ctx.lineTo(14.5, -60);
    ctx.lineTo(16.5 + skirtLag * 0.6, -42);
    ctx.lineTo(4 + skirtLag * 0.3, -48);
    ctx.lineTo(-4 + skirtLag * 0.3, -48);
    ctx.lineTo(-16.5 + skirtLag, -42);
    ctx.closePath();
    ctx.fill();
    this.drawSkull(ctx, 4, -54, 5.4);

    // Наплечники с эмблемой черепа
    ctx.fillStyle = '#ff70a6';
    ctx.strokeStyle = '#590d22';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(-15.5, -99, 9.8, 0, Math.PI * 2);
    ctx.arc(15.5, -99, 9.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    this.drawSkull(ctx, 15.5, -99, 4.4);

    // Скуластая кошачья голова Killer Queen
    ctx.save();
    ctx.translate(0, -119);
    this.drawArakiFace(ctx, 13.5, 13.8, '#ff8fab', '#e57a9d');

    // Острые кошачьи уши
    ctx.fillStyle = '#ff8fab';
    ctx.strokeStyle = '#590d22';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-11, -8);
    ctx.lineTo(-7, -22);
    ctx.lineTo(-1, -10);
    ctx.moveTo(2, -10);
    ctx.lineTo(7, -22);
    ctx.lineTo(11, -8);
    ctx.fill();
    ctx.stroke();

    // Золотые кошачьи глаза с вертикальным зрачком
    ctx.fillStyle = '#ffbe0b';
    ctx.fillRect(3.2, -3.5, 6.8, 4);
    ctx.fillStyle = '#1d1e2c';
    ctx.fillRect(6, -3.5, 1.6, 4);
    ctx.restore();

    if (isPunch) {
      this.drawArm(ctx, 7, -99, -0.2 + 1.75 * pP, 1.3 * (1 - pP) + 0.1, 22.5, 22, 10.4, 9.2, '#ff8fab', '#ff8fab', '#ffbe0b', true);
    } else if (isSlam) {
      // 3-фазная анимация установки Первой Бомбы: замах -> касание земли -> плавный возврат
      const slAng = -0.65 * (1 - slamP.active) + 0.92 * slamP.active;
      this.drawArm(ctx, 7, -96, slAng, 0.85 * (1 - slamP.active) + 0.28, 22, 22, 10.4, 9.2, '#ff8fab', '#ff8fab', '#ffbe0b');
    } else if (isClick) {
      // Фирменный щелчок детонатора у Killer Queen
      this.drawArm(ctx, 7, -99, 0.25 + 0.95 * clickP.active, 1.2 - 0.55 * clickP.active, 20.5, 20, 10.2, 9, '#ff8fab', '#ff8fab', '#ffbe0b');
      if (clickP.active > 0.55) {
        ctx.fillStyle = '#ffbe0b';
        ctx.beginPath();
        ctx.arc(34, -96, 5 * clickP.active, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (isBelly) {
      this.drawArm(ctx, 7, -99, -0.45 * bellyP.active, 1.25, 20, 20, 10.2, 9, '#ff8fab', '#ff8fab', '#ffbe0b');
    } else {
      this.drawArm(ctx, 7, -99, -0.05, 1.3, 20, 20, 10.2, 9, '#ff8fab', '#ff8fab', '#ffbe0b');
    }
    ctx.restore();
  };

  FIGHTERS.drawSHA = function (ctx, sha) {
    if (!sha.active) return;
    const t = Date.now() * 0.012;
    const active = sha.stunTimer <= 0;
    const wheelRot = active ? t : 0;

    ctx.save();
    ctx.translate(sha.x, sha.y);
    this.drawShadow(ctx, 34);
    ctx.scale(sha.facing, 1);
    if (!active) ctx.globalAlpha = 0.78;

    ctx.fillStyle = '#1b1d29';
    ctx.strokeStyle = '#0b0c10';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-30, -15, 60, 15, 7.5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#4a4e69';
    const treadShift = active ? (Date.now() * 0.06) % 8 : 0;
    for (let tx = -24 + treadShift; tx <= 24; tx += 8) {
      ctx.fillRect(tx - 2, -16.5, 4, 2.2);
      ctx.fillRect(tx - 2, -1.5, 4, 2.2);
    }

    for (let wx = -20; wx <= 20; wx += 13.3) {
      ctx.save();
      ctx.translate(wx, -7.5);
      ctx.rotate(wheelRot);
      ctx.fillStyle = '#8d99ae';
      ctx.strokeStyle = '#140e1f';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(0, 0, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#2b2d42';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-4, 0); ctx.lineTo(4, 0);
      ctx.moveTo(0, -4); ctx.lineTo(0, 4);
      ctx.stroke();

      ctx.fillStyle = '#ffbe0b';
      ctx.beginPath();
      ctx.arc(0, 0, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    const shellGrad = ctx.createLinearGradient(0, -40, 0, -14);
    shellGrad.addColorStop(0, '#48cae4');
    shellGrad.addColorStop(0.45, '#0096c7');
    shellGrad.addColorStop(1, '#023e8a');

    ctx.fillStyle = shellGrad;
    ctx.strokeStyle = '#140e1f';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, -15, 25, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#ffbe0b';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, -15, 25, Math.PI, 0);
    ctx.stroke();

    ctx.strokeStyle = '#03045e';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-10, -15); ctx.quadraticCurveTo(-8, -28, -3, -39);
    ctx.moveTo(6, -15); ctx.quadraticCurveTo(5, -28, 2, -39);
    ctx.stroke();

    ctx.fillStyle = '#ffd166';
    for (const [rx, ry] of [[-18, -21], [-12, -30], [-2, -34], [8, -31]]) {
      ctx.beginPath();
      ctx.arc(rx, ry, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#ffb703';
    ctx.strokeStyle = '#140e1f';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-11, -38);
    ctx.lineTo(-8, -45);
    ctx.lineTo(-3, -41);
    ctx.lineTo(1, -46);
    ctx.lineTo(5, -40);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.translate(19, -21);

    const skullGrad = ctx.createRadialGradient(-2, -3, 2, 0, 0, 13);
    skullGrad.addColorStop(0, '#ffffff');
    skullGrad.addColorStop(1, '#ced4da');
    ctx.fillStyle = skullGrad;
    ctx.strokeStyle = '#140e1f';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, -2, 11.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const jawDrop = active ? Math.abs(Math.sin(t * 1.4)) * 2 : 0;
    ctx.fillStyle = '#e9ecef';
    ctx.beginPath();
    ctx.roundRect(-6, 5 + jawDrop, 13.5, 7, 2.5);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#140e1f';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-2, 5 + jawDrop); ctx.lineTo(-2, 11.5 + jawDrop);
    ctx.moveTo(2, 5 + jawDrop); ctx.lineTo(2, 11.5 + jawDrop);
    ctx.moveTo(5.5, 5 + jawDrop); ctx.lineTo(5.5, 11.5 + jawDrop);
    ctx.stroke();

    ctx.fillStyle = '#140e1f';
    ctx.beginPath();
    ctx.ellipse(4.5, -2.5, 4.2, 3.6, -0.15, 0, Math.PI * 2);
    ctx.fill();

    if (active) {
      const pulse = 0.7 + 0.3 * Math.sin(t * 2.5);
      ctx.shadowColor = '#ff006e';
      ctx.shadowBlur = 10 * pulse;
      ctx.fillStyle = '#ffbe0b';
      ctx.beginPath();
      ctx.arc(5.2, -2.5, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff006e';
      ctx.beginPath();
      ctx.arc(5.5, -2.5, 1.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    } else {
      ctx.fillStyle = '#6c757d';
      ctx.beginPath();
      ctx.arc(5.2, -2.5, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#140e1f';
    ctx.beginPath();
    ctx.moveTo(9.5, 1);
    ctx.lineTo(11, 4);
    ctx.lineTo(8.5, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    if (!active) {
      ctx.scale(sha.facing, 1);
      ctx.fillStyle = '#ffbe0b';
      ctx.strokeStyle = '#140e1f';
      ctx.lineWidth = 2.5;
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeText(`КД ${sha.stunTimer.toFixed(1)}с`, 0, -54);
      ctx.fillText(`КД ${sha.stunTimer.toFixed(1)}с`, 0, -54);
    }
    ctx.restore();
  };
})();
