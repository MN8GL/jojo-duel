(function () {
  if (!window.FIGHTERS) window.FIGHTERS = {};

  function lerpNum(a, b, t) {
    return a + (b - a) * Math.max(0, Math.min(1, t));
  }

  FIGHTERS.drawGiornoHead = function (ctx, x, y, tilt = 0, isGer = false, moveVel = 0, expression = 'calm') {
    const t = Date.now() * 0.012;
    const wind = Math.max(-1, Math.min(1, -moveVel / 340));
    const tailFlutter = Math.sin(t * 1.35) * (1.8 + Math.abs(wind) * 3.2);

    ctx.save();
    ctx.translate(x, y);
    if (tilt) ctx.rotate(tilt);

    // Плетёный хвостик сзади (реагирует на ветер и рывки)
    ctx.fillStyle = '#eab308';
    ctx.strokeStyle = '#140e1f';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-11, 2);
    ctx.quadraticCurveTo(-19 - wind * 5, 8 + tailFlutter * 0.5, -18 - wind * 8, 22 + tailFlutter);
    ctx.quadraticCurveTo(-14 - wind * 4, 24 + tailFlutter * 0.7, -9, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (this.drawArakiFace) {
      this.drawArakiFace(ctx, 13.2, 13.6, '#f6d2b6', '#dfb18d');
    } else {
      ctx.fillStyle = '#f6d2b6';
      ctx.strokeStyle = '#140e1f';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, 13.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Золотые волосы Джорно сзади и по бокам
    ctx.fillStyle = isGer ? '#fef08a' : '#facc15';
    ctx.strokeStyle = '#140e1f';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-13.5, 1);
    ctx.quadraticCurveTo(-16, -12, -5, -16);
    ctx.quadraticCurveTo(6, -17, 13, -7);
    ctx.lineTo(10.5, -2);
    ctx.quadraticCurveTo(0, -6, -9, -2);
    ctx.lineTo(-10.5, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Культовые 3 золотых кольца-ролла на лбу Джорно
    const rolls = [
      { cx: -3.5, cy: -13.5, r: 4.9 },
      { cx: 4.2, cy: -14.2, r: 5.1 },
      { cx: 11.2, cy: -11.4, r: 4.6 }
    ];
    for (let i = 0; i < rolls.length; i++) {
      const rl = rolls[i];
      ctx.fillStyle = isGer ? '#fde047' : '#facc15';
      ctx.strokeStyle = '#140e1f';
      ctx.lineWidth = 1.45;
      ctx.beginPath();
      ctx.arc(rl.cx, rl.cy, rl.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#713f12';
      ctx.beginPath();
      ctx.arc(rl.cx + 0.5, rl.cy + 0.2, rl.r * 0.42, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#fef9c3';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.arc(rl.cx - 0.8, rl.cy - 1.0, rl.r * 0.65, Math.PI * 1.05, Math.PI * 1.85);
      ctx.stroke();
    }

    // Решительные зеленовато-голубые глаза Джорно
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(3.6, -3.0, 6.0, 3.3);
    ctx.fillStyle = isGer ? '#fbbf24' : '#0ea5e9';
    ctx.fillRect(5.8, -3.0, 2.8, 3.3);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(6.8, -2.1, 1.2, 1.4);

    ctx.strokeStyle = '#854d0e';
    ctx.lineWidth = 1.65;
    ctx.beginPath();
    ctx.moveTo(2.8, -5.0);
    ctx.lineTo(10.5, -3.8);
    ctx.stroke();

    if (expression === 'shout') {
      ctx.fillStyle = '#7f1d1d';
      ctx.strokeStyle = '#140e1f';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(6.8, 6.2, 3.8, 2.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.strokeStyle = '#7c2d12';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(4.0, 6.2);
      ctx.quadraticCurveTo(7.2, 6.8, 10.0, 5.4);
      ctx.stroke();
    }

    ctx.restore();
  };

  FIGHTERS.drawLadybugBrooch = function (ctx, x, y, scale = 1, col = '#1d4ed8') {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = col;
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(0, 0, 4.2, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(0, -4.5);
    ctx.lineTo(0, 4.5);
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(-1.8, -1.2, 0.9, 0, Math.PI * 2);
    ctx.arc(1.8, 1.3, 0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  FIGHTERS.drawGiorno = function (ctx, p) {
    const isGer = Boolean(p.isGer);
    const isAwakening = (p.gerAwakenTimer || 0) > 0;
    const mv = this.getMoveSpeed(p);
    const tree = p.giornoTree;
    const seated = Boolean(tree && tree.seated);
    const ult = p.giornoUlt;
    const snakeCast = p.giornoSnakeCast;
    const isUltBarrage = Boolean(ult && ult.phase === 'barrage');
    const isUltSlam = Boolean(ult && ult.phase === 'slam');
    const isHurt = (p.flash || 0) > 0;
    const isArrowPick = p.anim === 'arrowPickup' && (p.animTimer || 0) > 0;
    const isTreeCast = p.anim === 'treeCast' && (p.animTimer || 0) > 0;
    const isTreeJump = p.anim === 'treeJump' && (p.animTimer || 0) > 0;
    const isKick = p.anim === 'kick';
    const isPunch = p.anim === 'punch';
    const isThrow = p.anim === 'throw';

    const moving = mv.isMoving && p.anim !== 'kick' && !seated && !isAwakening && !ult && !snakeCast && !isTreeJump;
    const walk = moving ? Math.sin(mv.walkPhase) * 0.56 : 0;
    const t = Date.now() * 0.012;
    const breath = Math.sin(Date.now() * 0.005);
    const bob = isAwakening || (isGer && !p.onGround)
      ? Math.sin(Date.now() * 0.008) * 4.5
      : (seated || isTreeJump ? 0 : (moving ? Math.abs(Math.cos(mv.walkPhase)) * 3.2 : breath * 1.4));

    const kP = isKick ? Math.sin((1 - p.animTimer / Math.max(0.05, p.animDur)) * Math.PI) : 0;
    const pP = p.anim === 'punch' ? Math.sin((1 - p.animTimer / Math.max(0.05, p.animDur)) * Math.PI) : 0;
    const tP = isThrow ? Math.sin((1 - p.animTimer / Math.max(0.05, p.animDur)) * Math.PI) : 0;

    let targetLean = moving ? 0.12 : (isPunch ? 0.16 : (isKick ? -0.18 : 0.03 + breath * 0.015));
    if (seated) targetLean = 0.08;
    else if (isTreeJump) targetLean = 0.32;
    else if (isAwakening) targetLean = -0.16;
    else if (isUltBarrage) targetLean = -0.10;
    else if (isUltSlam) targetLean = 0.24;
    else if (snakeCast) targetLean = snakeCast.phase === 'place' ? 0.28 : 0.14;
    else if (isTreeCast) targetLean = 0.16;
    else if (isArrowPick) targetLean = 0.26;
    else if (isHurt) targetLean = -0.18;
    else if (isThrow) targetLean = 0.18 * tP;
    else if (!p.onGround && !seated) targetLean = (p.vy || 0) < 0 ? -0.09 : 0.12;

    p.giornoLeanSmooth = lerpNum(p.giornoLeanSmooth || 0, targetLean, 0.26);
    const lean = p.giornoLeanSmooth;

    ctx.save();
    ctx.translate(p.x, p.y);
    if (p.onGround && !seated && !isAwakening) this.drawShadow(ctx, 29);

    // Аура Жизненной Силы / Gold Experience Requiem
    if (isGer || isAwakening || (p.stand && p.stand.active) || ult) {
      const auraR = isGer ? 76 + Math.sin(t * 2.1) * 7 : (isAwakening ? 86 : 58);
      ctx.fillStyle = isGer ? 'rgba(253, 224, 71, 0.24)' : 'rgba(236, 72, 153, 0.14)';
      ctx.beginPath(); ctx.arc(0, -72, auraR, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = isGer ? 'rgba(251, 146, 60, 0.16)' : 'rgba(250, 204, 21, 0.13)';
      ctx.beginPath(); ctx.arc(0, -72, auraR * 0.66, 0, Math.PI * 2); ctx.fill();

      if (isGer || isAwakening) {
        ctx.strokeStyle = 'rgba(254, 240, 138, 0.78)';
        ctx.lineWidth = 2.0;
        for (let r = 0; r < 3; r++) {
          const rotA = t * 0.35 + r * 2.09;
          ctx.beginPath();
          ctx.ellipse(0, -74, 42 + r * 12, 15 + r * 5, rotA, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    }

    ctx.translate(0, -bob);
    ctx.scale(p.facing, 1);

    // Розово-малиновый костюм Джорно (или бело-золотой королевский в GER)
    const suitMain = isHurt ? '#ffffff' : (isGer ? '#f8fafc' : '#ec4899');
    const suitDark = isHurt ? '#e2e8f0' : (isGer ? '#cbd5e1' : '#be185d');
    const trimGold = '#fde047';

    const hipShiftY = seated ? 12 : 0;

    // Полы пиджака
    const coatDrag = Math.max(-14, Math.min(20, Math.abs(p.vx || 0) * 0.05 + (seated ? 4 : 0)));
    ctx.fillStyle = suitDark;
    ctx.strokeStyle = '#140e1f';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-11, -56 + hipShiftY);
    ctx.quadraticCurveTo(-18 - coatDrag * 0.4, -34 + hipShiftY, -19 - coatDrag * 0.7, -18 + hipShiftY);
    ctx.lineTo(-4, -22 + hipShiftY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Ноги (если сидит на дереве — согнутые сидячие ноги!)
    if (seated) {
      this.seg(ctx, -4, -44, 14, -28, 12.5, 10.5, suitDark, '#140e1f');
      this.seg(ctx, 14, -28, 16, -2, 10.5, 9, suitDark, '#140e1f');
      this.seg(ctx, 4, -44, 18, -26, 13, 11, suitMain, '#140e1f');
      this.seg(ctx, 18, -26, 20, 0, 11, 9.2, suitMain, '#140e1f');
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = trimGold;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.roundRect(12, -2, 17, 9, 3);
      ctx.fill();
      ctx.stroke();
    } else if (isTreeJump) {
      // Динамичная поза прыжка с дерева влево/вправо
      this.drawLeg(ctx, -5, -54, -0.58, 0.36, 25, 26, 12.5, 10.5, suitDark, '#111827', trimGold);
      this.drawLeg(ctx, 5, -54, 0.92, 0.98, 25, 26, 13, 11, suitMain, '#1e293b', trimGold);
    } else {
      const bB = moving ? Math.max(0.16, -Math.sin(mv.walkPhase) * 0.5 + 0.28) : (p.onGround ? 0.16 : 0.56);
      const bF = moving ? Math.max(0.16, Math.sin(mv.walkPhase) * 0.5 + 0.28) : (p.onGround ? 0.18 : 0.44);
      this.drawLeg(ctx, -5, -54, moving ? -walk : -0.18, bB, 25, 26, 12.5, 10.5, suitDark, '#111827', trimGold);
      this.drawLeg(ctx, 5, -54, isKick ? 1.62 * kP : (moving ? walk : 0.2), isKick ? 0.06 : bF, 25, 26, 13, 11, suitMain, '#1e293b', trimGold);
    }

    // Торс с легендарным сердечковидным вырезом на груди
    ctx.save();
    ctx.translate(0, -54 + hipShiftY);
    ctx.rotate(lean);

    // Задняя рука
    if (isAwakening) {
      this.drawArm(ctx, -6, -46, -2.55, 0.4, 19, 18, 9.5, 8.2, suitDark, '#f6d2b6', trimGold);
    } else if (isUltBarrage || isUltSlam) {
      this.drawArm(ctx, -6, -46, -0.58, 1.48, 19, 18, 9.5, 8.2, suitDark, '#f6d2b6', trimGold);
    } else if (isTreeJump) {
      this.drawArm(ctx, -6, -46, -0.82, 0.55, 19, 18, 9.5, 8.2, suitDark, '#f6d2b6', trimGold);
    } else {
      this.drawArm(ctx, -6, -46, moving ? walk * 0.72 : -0.25, 1.1, 18, 17.5, 9.2, 8.0, suitDark, '#f6d2b6', trimGold);
    }

    const tg = ctx.createLinearGradient(-15, -52, 15, 0);
    tg.addColorStop(0, suitMain);
    tg.addColorStop(1, suitDark);
    ctx.fillStyle = tg;
    ctx.strokeStyle = '#140e1f';
    ctx.lineWidth = 1.65;
    ctx.beginPath();
    ctx.moveTo(-14, -52);
    ctx.lineTo(14, -52);
    ctx.lineTo(10.5, 0);
    ctx.lineTo(-10.5, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Воротник и вырез в форме сердца на груди
    ctx.fillStyle = '#f6d2b6';
    ctx.strokeStyle = trimGold;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(2, -48);
    ctx.bezierCurveTo(10, -52, 14, -39, 5, -31);
    ctx.bezierCurveTo(-1, -37, -2, -45, 2, -48);
    ctx.fill();
    ctx.stroke();

    // Три божьи коровки на костюме
    this.drawLadybugBrooch(ctx, -7, -38, 0.72, isGer ? '#dc2626' : '#2563eb');
    this.drawLadybugBrooch(ctx, 8, -22, 0.72, isGer ? '#dc2626' : '#2563eb');

    // Золотой ремень и крылья лацканов
    ctx.fillStyle = trimGold;
    ctx.fillRect(-10.5, -5, 21, 5);
    ctx.strokeStyle = '#140e1f';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(-10.5, -5, 21, 5);

    // Голова Джорно
    const expr = (isUltBarrage || isAwakening) ? 'shout' : 'calm';
    this.drawGiornoHead(ctx, 1, -64, lean * 0.28, isGer, (p.vx || 0) * p.facing, expr);

    // Передняя рука
    if (isAwakening) {
      // Рука держит Стрелу Реквиема при вонзании!
      this.drawArm(ctx, 6, -46, -2.35, 0.55, 19.5, 18.5, 9.8, 8.4, suitMain, '#f6d2b6', trimGold);
      this.drawRequiemArrowItem(ctx, 12, -84, -0.55, 0.85);
    } else if (isUltBarrage) {
      // Джорно уверенно указывает рукой вперёд, пока Gold Experience наносит шквал ударов
      this.drawArm(ctx, 6, -46, 1.32, 0.18, 20, 19.5, 9.8, 8.5, suitMain, '#f6d2b6', trimGold, true);
    } else if (isUltSlam) {
      this.drawArm(ctx, 6, -46, 0.65, 0.22, 20, 19.5, 9.8, 8.5, suitMain, '#f6d2b6', trimGold, true);
    } else if (isTreeJump) {
      this.drawArm(ctx, 6, -46, 1.05, 0.42, 19.5, 19, 9.8, 8.4, suitMain, '#f6d2b6', trimGold);
    } else if (isTreeCast) {
      this.drawArm(ctx, 6, -46, 0.65, 0.35, 19.5, 19, 9.8, 8.4, suitMain, '#f6d2b6', trimGold);
    } else if (snakeCast) {
      const sAng = snakeCast.phase === 'place' ? 0.58 : 1.18;
      this.drawArm(ctx, 6, -46, sAng, 0.24, 19.5, 19, 9.8, 8.4, suitMain, '#f6d2b6', trimGold);
    } else if (isArrowPick) {
      this.drawArm(ctx, 6, -46, 0.75, 0.35, 19.5, 19, 9.8, 8.4, suitMain, '#f6d2b6', trimGold);
    } else if (p.blocking) {
      this.drawArm(ctx, 6, -46, 0.52, 1.55, 18, 17.5, 9.6, 8.4, suitMain, '#f6d2b6', trimGold);
    } else if (isPunch) {
      this.drawArm(ctx, 6, -46, -0.15 + 1.78 * pP, 1.2 * (1 - pP) + 0.1, 20, 19.5, 9.8, 8.5, suitMain, '#f6d2b6', trimGold, true);
    } else if (isThrow) {
      this.drawArm(ctx, 6, -46, -0.6 + 2.0 * tP, 0.55, 19, 18.5, 9.5, 8.2, suitMain, '#f6d2b6', trimGold);
    } else {
      this.drawArm(ctx, 6, -46, moving ? -walk * 0.72 : 0.18, 1.25, 18.5, 18, 9.6, 8.4, suitMain, '#f6d2b6', trimGold);
    }

    // Если Джорно держит Стрелу Реквиема или обычный предмет в руке
    if (p.hasRequiemArrow && !isAwakening) {
      this.drawRequiemArrowItem(ctx, 20, -28, -0.75, 0.85);
    } else if (p.item && window.RENDER && RENDER.drawItemModel) {
      const hx = p.item.type === 'crate' ? 28 : 24;
      const hy = p.item.type === 'crate' ? -30 : -26;
      RENDER.drawItemModel(ctx, p.item.type, hx, hy, { scale: 0.92 });
    }

    ctx.restore();
    ctx.restore();
  };

  FIGHTERS.drawGoldExperience = function (ctx, p) {
    const s = p.stand;
    const isGer = Boolean(p.isGer);
    const isAwakening = (p.gerAwakenTimer || 0) > 0;
    const ult = p.giornoUlt;
    const snakeCast = p.giornoSnakeCast;
    const treeCast = p.anim === 'treeCast' && (p.animTimer || 0) > 0;
    const tempSummoned = Boolean(ult || snakeCast || treeCast || isAwakening || isGer);
    if (!s || (!s.active && !tempSummoned)) return;

    const hover = Math.sin(Date.now() * 0.007) * 6;
    const isBarrage = Boolean(ult && ult.phase === 'barrage');
    const isSlam = Boolean(ult && ult.phase === 'slam');
    const isSnakeRip = Boolean(snakeCast && snakeCast.phase === 'rip');
    const isSnakePlace = Boolean(snakeCast && snakeCast.phase === 'place');
    const isKick = s.anim === 'kick';
    const isPunch = s.anim === 'punch' || isBarrage;

    let advX = (isPunch || isKick) ? 58 : -44;
    let yShift = isGer ? -12 : 0;
    let desiredLean = isBarrage ? -0.22 : 0.10;
    if (isBarrage && ult) {
      advX = Math.max(54, Math.min(135, (ult.slamOffset || (p.facing * 78)) * p.facing - 22));
      yShift -= 18;
    } else if (isSlam && ult) {
      advX = Math.max(-220, Math.min(220, (ult.slamOffset || (p.facing * 92)) * p.facing));
      const slamT = Math.max(0, Math.min(1, (ult.timer || 0) / 0.56));
      yShift = slamT > 0.5 ? (-52 * ((slamT - 0.5) * 2)) : 10;
      desiredLean = 0.32;
    } else if (isSnakeRip && snakeCast) {
      advX = Math.max(50, Math.min(130, snakeCast.relOffset || 66));
      yShift -= 4;
      desiredLean = 0.22;
    } else if (isSnakePlace) {
      advX = 44;
      yShift += 22;
      desiredLean = 0.34;
    }

    const desiredY = p.y - 10 + yShift;
    const dyn = this.updateStandFollow(p, p.x + p.facing * advX, desiredY, desiredLean, 16);

    ctx.save();
    ctx.translate(dyn.standX, dyn.standY + (isSlam || isSnakePlace ? 0 : hover));
    ctx.scale(p.facing, 1);
    ctx.translate(0, -64);
    ctx.rotate(dyn.standLean);
    ctx.translate(0, 64);

    // Палитра: Gold Experience vs Gold Experience Requiem
    const mainCol = isGer ? '#f8fafc' : '#facc15';
    const shadeCol = isGer ? '#cbd5e1' : '#ca8a04';
    const accentCol = isGer ? '#dc2626' : '#22c55e';
    const gemCol = isGer ? '#22c55e' : '#38bdf8';

    // Свечение стенда
    ctx.fillStyle = isGer ? 'rgba(254, 240, 138, 0.24)' : 'rgba(250, 204, 21, 0.18)';
    ctx.beginPath(); ctx.arc(0, -76, isGer ? 78 : 66, 0, Math.PI * 2); ctx.fill();

    const kP = isKick ? this.animPhase(s.animTimer, s.animDur).swing : 0;
    const pP = isBarrage
      ? (0.5 + 0.5 * Math.sin(Date.now() * 0.068))
      : (s.anim === 'punch' ? this.animPhase(s.animTimer, s.animDur).swing : 0);

    this.drawLeg(ctx, -4, -52, -0.16, 0.26, 25, 25, 11.5, 9.5, shadeCol, '#713f12', accentCol);
    this.drawLeg(ctx, 4, -52, isKick ? 1.6 * kP : 0.18, isKick ? 0.06 : 0.28, 25, 26, 12, 10, mainCol, '#854d0e', accentCol);

    if (isBarrage) {
      const aP = 1 - pP;
      this.drawArm(ctx, -7, -100, -0.55 + 1.9 * aP, 1.15 * (1 - aP) + 0.12, 22, 21.5, 9.8, 8.6, shadeCol, mainCol, accentCol, true);
    } else {
      this.drawArm(ctx, -7, -100, -0.12, 1.25, 19.5, 19.5, 9.4, 8.4, shadeCol, mainCol, accentCol);
    }

    // Биомеханический стройный торс GE / GER
    const tg = ctx.createLinearGradient(-16, -106, 16, -52);
    tg.addColorStop(0, isGer ? '#ffffff' : '#fef08a');
    tg.addColorStop(0.55, mainCol);
    tg.addColorStop(1, shadeCol);
    ctx.fillStyle = tg;
    ctx.strokeStyle = '#140e1f';
    ctx.lineWidth = 1.65;
    ctx.beginPath();
    ctx.moveTo(-16, -106);
    ctx.lineTo(16, -106);
    ctx.lineTo(10, -52);
    ctx.lineTo(-10, -52);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Нагрудные крылышки и эмблема Стрелы (у GER) / Божьих коровок (у GE)
    ctx.fillStyle = isGer ? '#f59e0b' : accentCol;
    ctx.strokeStyle = '#140e1f';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(-14, -99, 7.5, 0, Math.PI * 2);
    ctx.arc(14, -99, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (isGer) {
      // Фирменная золотая стрела на груди GER + малиновые полосы
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(0, -100);
      ctx.lineTo(5, -88);
      ctx.lineTo(0, -76);
      ctx.lineTo(-5, -88);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = accentCol;
      ctx.fillRect(-4, -72, 8, 16);
    } else {
      this.drawLadybugBrooch(ctx, -14, -99, 0.85, '#16a34a');
      this.drawLadybugBrooch(ctx, 14, -99, 0.85, '#16a34a');
    }

    // Голова GE / GER
    ctx.save();
    ctx.translate(0, -120);
    if (this.drawArakiFace) {
      this.drawArakiFace(ctx, 12.6, 13.4, mainCol, shadeCol);
    } else {
      ctx.fillStyle = mainCol;
      ctx.beginPath(); ctx.arc(0, 0, 12.6, 0, Math.PI * 2); ctx.fill();
    }

    // Гребень-шлем + боковые крылья-уши
    ctx.fillStyle = isGer ? '#fde047' : shadeCol;
    ctx.strokeStyle = '#140e1f';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-12, -6);
    ctx.lineTo(-15, -18);
    ctx.lineTo(0, isGer ? -24 : -17);
    ctx.lineTo(13, -15);
    ctx.lineTo(11, -5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (isGer) {
      // Изумрудная сфера во лбу GER
      ctx.fillStyle = gemCol;
      ctx.beginPath(); ctx.arc(6, -11, 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#052e16'; ctx.lineWidth = 1; ctx.stroke();
    }

    // Глаза и слёзные линии под глазами
    ctx.fillStyle = isGer ? '#ef4444' : '#22c55e';
    ctx.fillRect(3.2, -3.2, 6.2, 3.4);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(6.2, -2.5, 1.8, 1.8);
    ctx.strokeStyle = isGer ? '#7c3aed' : '#15803d';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(5.8, 0.5);
    ctx.lineTo(4.8, 7.5);
    ctx.stroke();
    ctx.restore();

    if (isBarrage) {
      // Восходящий апперкот-шквал руками вверх
      this.drawArm(ctx, 7, -99, 0.35 + 1.55 * pP, 0.95 * (1 - pP) + 0.12, 23, 22.5, 10.2, 9, mainCol, mainCol, accentCol, true);
    } else if (isSlam) {
      // Мощный удар кулаком сверху вниз по земле
      this.drawArm(ctx, 7, -99, 0.25, 0.14, 24, 23, 10.6, 9.2, mainCol, mainCol, accentCol, true);
    } else if (isSnakeRip) {
      this.drawArm(ctx, 7, -99, 1.48, 0.18, 22.5, 22, 10, 8.8, mainCol, mainCol, accentCol, true);
    } else if (isSnakePlace) {
      this.drawArm(ctx, 7, -99, 0.28, 0.22, 22, 21.5, 10, 8.8, mainCol, mainCol, accentCol, true);
    } else if (isPunch) {
      this.drawArm(ctx, 7, -99, -0.2 + 1.8 * pP, 1.25 * (1 - pP) + 0.1, 22, 22, 10, 8.8, mainCol, mainCol, accentCol, true);
    } else {
      this.drawArm(ctx, 7, -99, -0.05, 1.28, 19.5, 19.5, 9.6, 8.6, mainCol, mainCol, accentCol);
    }

    if (isBarrage) {
      // Уникальные золотые восходящие кулаки Gold Experience (подбрасывающие апперкоты)
      const ft = Date.now() * 0.055;
      for (let i = 0; i < 6; i++) {
        const ph = (ft + i * 1.05) % (Math.PI * 2);
        const reachP = 18 + Math.abs(Math.sin(ph)) * 34;
        const fx = reachP;
        const fy = -88 - i * 11 - Math.abs(Math.cos(ph)) * 24;
        ctx.save();
        ctx.translate(fx, fy);
        ctx.rotate(-0.62);
        ctx.fillStyle = i % 2 === 0 ? 'rgba(250, 204, 21, 0.92)' : 'rgba(74, 222, 128, 0.86)';
        ctx.beginPath();
        ctx.roundRect(-10, -4.5, 20, 9, 4.5);
        ctx.fill();
        ctx.restore();
      }
    } else if (isSlam && ult && (ult.timer || 0) <= 0.34) {
      // Аура золотого удара при погружении кулака к земле
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.88)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(24, -18, 22, 0, Math.PI * 2);
      ctx.stroke();
    } else if ((isSnakeRip || isSnakePlace) && snakeCast) {
      // Визуал вырванного клочка ткани в руке Gold Experience
      const cx = isSnakePlace ? 22 : 44;
      const cy = isSnakePlace ? -34 : -92;
      ctx.fillStyle = '#0ea5e9';
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cx - 7, cy - 5);
      ctx.lineTo(cx + 8, cy - 8);
      ctx.lineTo(cx + 10, cy + 5);
      ctx.lineTo(cx - 5, cy + 7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  };

  FIGHTERS.drawGiornoTree = function (ctx, f, G, layout) {
    const tr = f && f.giornoTree;
    if (!tr) return;
    const growth = Math.max(0.15, Math.min(1, tr.growth !== undefined ? tr.growth : 1));
    const t = Date.now() * 0.004;
    const height = (tr.height || 125) * growth;

    ctx.save();
    if (tr.gravDir && tr.gravDir !== 0 && layout) {
      const wallX = tr.gravDir === -1 ? layout.leftWallX : layout.rightWallX;
      ctx.translate(wallX, tr.y);
      ctx.rotate(-G.currentTilt);
    } else {
      ctx.translate(tr.x, tr.baseY || G.groundY);
    }

    // Аура отражения урона (мягкий золотой контур)
    const hpRatio = Math.max(0, Math.min(1, (tr.hp || 500) / (tr.maxHp || 500)));
    ctx.fillStyle = `rgba(250, 204, 21, ${0.10 + Math.sin(t) * 0.04})`;
    ctx.beginPath();
    ctx.ellipse(0, -height * 0.5, 42, height * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();

    // Корни и ствол
    ctx.fillStyle = '#78350f';
    ctx.strokeStyle = '#1c1917';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-22, 0);
    ctx.quadraticCurveTo(-11, -height * 0.25, -10, -height * 0.78);
    ctx.lineTo(-18, -height);
    ctx.lineTo(-7, -height * 0.94);
    ctx.lineTo(0, -height);
    ctx.lineTo(10, -height * 0.95);
    ctx.lineTo(18, -height);
    ctx.lineTo(10, -height * 0.78);
    ctx.quadraticCurveTo(11, -height * 0.25, 22, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Полосы жизненной энергии на коре
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-4, -10);
    ctx.quadraticCurveTo(0, -height * 0.45, -3, -height * 0.8);
    ctx.moveTo(4, -16);
    ctx.quadraticCurveTo(2, -height * 0.5, 5, -height * 0.82);
    ctx.stroke();

    // Пышная крона (плоская площадка сверху, чтобы Джорно сидел)
    const leafClusters = [
      { cx: -28, cy: -height + 8, rx: 24, ry: 17, col: '#15803d' },
      { cx: 28, cy: -height + 8, rx: 24, ry: 17, col: '#15803d' },
      { cx: 0, cy: -height - 4, rx: 32, ry: 19, col: '#22c55e' },
      { cx: -14, cy: -height - 2, rx: 20, ry: 14, col: '#4ade80' },
      { cx: 14, cy: -height - 2, rx: 20, ry: 14, col: '#4ade80' }
    ];
    for (let i = 0; i < leafClusters.length; i++) {
      const c = leafClusters[i];
      ctx.fillStyle = c.col;
      ctx.strokeStyle = '#052e16';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(c.cx, c.cy, c.rx * growth, c.ry * growth, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Индикатор времени жизни / прочности дерева
    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
    ctx.fillRect(-24, 6, 48, 5);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(-24, 6, 48 * hpRatio * Math.max(0, Math.min(1, (tr.timer || 0) / 6.0)), 5);

    ctx.restore();
  };

  FIGHTERS.drawGiornoButterfly = function (ctx, bf) {
    const t = Date.now() * 0.022 + (bf.phase || 0);
    const flap = Math.sin(t);
    ctx.save();
    ctx.translate(bf.x, bf.y);
    ctx.rotate(Math.atan2(bf.vy || 0, bf.vx || 1) * 0.25);

    ctx.fillStyle = 'rgba(250, 204, 21, 0.28)';
    ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.fill();

    // Крылья бабочки
    const wY = 8 * Math.abs(flap) + 3;
    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = '#be185d';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(-6, -3, 8.5, wY, -0.35, 0, Math.PI * 2);
    ctx.ellipse(6, -3, 8.5, wY, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(-6, -3, 2.3, 0, Math.PI * 2);
    ctx.arc(6, -3, 2.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-1.5, -6, 3, 12);
    ctx.restore();
  };

  FIGHTERS.drawGiornoSnake = function (ctx, sn) {
    const phase = sn.phase || 'chase';
    const morph = phase === 'cloth' ? 0 : (phase === 'morph' ? Math.max(0, Math.min(1, sn.morphRatio || 0)) : 1);
    const t = Date.now() * 0.018 + (sn.phaseSeed || sn.phase || 0);
    const dir = (sn.vx || 1) >= 0 ? 1 : -1;
    ctx.save();
    ctx.translate(sn.x, sn.y);
    ctx.scale(dir, 1);

    if (morph < 1) {
      // Стадия 2 и 3: Клочок ткани на поверхности (постепенно преобразуется в змею за 3 секунды)
      const clothCol = sn.clothColor || '#0ea5e9';
      const pulse = 0.55 + Math.sin(Date.now() * 0.012) * 0.25;
      ctx.fillStyle = `rgba(34, 197, 94, ${0.14 + pulse * 0.16})`;
      ctx.beginPath();
      ctx.ellipse(0, -4, 18 + morph * 6, 8 + morph * 3, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.globalAlpha = Math.max(0.15, 1 - morph * 0.82);
      ctx.fillStyle = clothCol;
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-14 - morph * 6, -1);
      ctx.lineTo(-9, -8 - morph * 2);
      ctx.lineTo(2, -6 - morph * 2);
      ctx.lineTo(13 + morph * 4, -9);
      ctx.lineTo(15 + morph * 4, -1);
      ctx.lineTo(0, 1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    if (morph > 0) {
      // Стадия 3 (переход) и Стадия 4: Змея обретает форму и преследует врага
      ctx.save();
      ctx.globalAlpha = Math.min(1, morph * 1.15);
      ctx.scale(0.55 + morph * 0.45, 0.45 + morph * 0.55);

      ctx.lineCap = 'round';
      ctx.strokeStyle = '#140e1f';
      ctx.lineWidth = 10;
      ctx.beginPath();
      for (let i = 0; i <= 5; i++) {
        const sx = -i * 6.5;
        const sy = Math.sin(t + i * 0.9) * (1.2 + morph * 3.3) - 5;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();

      ctx.strokeStyle = '#22c55e';
      ctx.lineWidth = 6.5;
      ctx.stroke();

      ctx.fillStyle = '#fde047';
      ctx.strokeStyle = '#140e1f';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(3, -6, 7.5, 5.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#dc2626';
      ctx.beginPath(); ctx.arc(5, -7.5, 1.5, 0, Math.PI * 2); ctx.fill();

      if (morph >= 0.7 && Math.sin(t * 2) > 0) {
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(10, -5);
        ctx.lineTo(16, -5);
        ctx.lineTo(19, -7.5);
        ctx.moveTo(16, -5);
        ctx.lineTo(19, -2.5);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
  };

  FIGHTERS.drawGiornoPiranha = function (ctx, pir) {
    const dir = (pir.vx || 1) >= 0 ? 1 : -1;
    const snap = (pir.biteAnim || 0) > 0 ? Math.sin((pir.biteAnim / 0.25) * Math.PI) : 0;
    const jawAngle = 0.16 + snap * 0.45;
    ctx.save();
    ctx.translate(pir.x, pir.y);
    ctx.scale(dir, 1);

    // Плавник и тело пираньи
    ctx.fillStyle = '#f97316';
    ctx.strokeStyle = '#140e1f';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-10, -6);
    ctx.lineTo(-18, -13);
    ctx.lineTo(-15, -6);
    ctx.lineTo(-18, 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.ellipse(0, -6, 11, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Зубастая пасть
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.moveTo(2, -6);
    ctx.lineTo(12, -6 - Math.sin(jawAngle) * 7);
    ctx.lineTo(12, -6 + Math.sin(jawAngle) * 7);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(7, -8.5 - snap * 2, 2.2, 2.4);
    ctx.fillRect(7, -4.5 + snap * 2, 2.2, 2.4);

    ctx.fillStyle = '#fde047';
    ctx.beginPath(); ctx.arc(4, -9, 2.1, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  };

  FIGHTERS.drawRequiemArrowItem = function (ctx, x, y, rot = 0, scale = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(scale, scale);

    // Древко стрелы
    ctx.fillStyle = '#a16207';
    ctx.strokeStyle = '#140e1f';
    ctx.lineWidth = 1.4;
    ctx.fillRect(-2.2, -16, 4.4, 34);
    ctx.strokeRect(-2.2, -16, 4.4, 34);

    // Крылатый наконечник Стрелы Реквиема (жук-скарабей)
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.lineTo(11, -14);
    ctx.lineTo(5, -12);
    ctx.lineTo(0, -16);
    ctx.lineTo(-5, -12);
    ctx.lineTo(-11, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Центральный жук-скарабей и отверстие в сердцевине
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.ellipse(0, -21, 4.2, 5.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.arc(0, -21, 1.8, 0, Math.PI * 2);
    ctx.fill();

    // Оперение снизу
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.moveTo(-2, 12); ctx.lineTo(-7, 22); ctx.lineTo(-2, 19);
    ctx.lineTo(2, 19); ctx.lineTo(7, 22); ctx.lineTo(2, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };

  FIGHTERS.drawRequiemArrowWorld = function (ctx, G, layout) {
    const arr = G && G.requiemArrow;
    if (!arr || !arr.active || arr.destroyed || arr.pickedUpBy) return;
    const t = Date.now() * 0.005;
    ctx.save();
    const bob = arr.state === 'landed' ? Math.sin(t * 1.6) * 5 : 0;

    // Световой луч над Стрелой Реквиема
    const rayGrad = ctx.createLinearGradient(arr.x, arr.y - 260, arr.x, arr.y);
    rayGrad.addColorStop(0, 'rgba(254, 240, 138, 0)');
    rayGrad.addColorStop(1, 'rgba(250, 204, 21, 0.34)');
    ctx.fillStyle = rayGrad;
    ctx.fillRect(arr.x - 26, Math.max(0, arr.y - 260), 52, Math.min(260, arr.y + 10));

    ctx.fillStyle = 'rgba(253, 224, 71, 0.25)';
    ctx.beginPath();
    ctx.arc(arr.x, arr.y - 24 + bob, 28 + Math.sin(t * 2.2) * 4, 0, Math.PI * 2);
    ctx.fill();

    this.drawRequiemArrowItem(ctx, arr.x, arr.y - 22 + bob, arr.rot || 0, 1.15);

    ctx.font = '900 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#0f172a';
    ctx.fillStyle = '#fde047';
    const label = G.p1 && G.p1.charId === 'giorno' ? '▼ СТРЕЛА РЕКВИЕМА [E]' : '▼ УНИЧТОЖИТЬ СТРЕЛУ [E]';
    ctx.strokeText(label, arr.x, arr.y - 64 + bob);
    ctx.fillText(label, arr.x, arr.y - 64 + bob);
    ctx.restore();
  };

  FIGHTERS.drawGiornoWorldEntities = function (ctx, G, W, H, groundY, layout) {
    if (!G) return;
    if (G.p1) this.drawGiornoTree(ctx, G.p1, G, layout);
    if (G.enemy) this.drawGiornoTree(ctx, G.enemy, G, layout);

    // Визуал удара по земле под противником во время ульты Gold Experience
    [G.p1, G.enemy].forEach((owner) => {
      const u = owner && owner.giornoUlt;
      if (!u || u.phase !== 'slam' || !u.slammed || (u.slamImpact || 0) <= 0) return;
      const p = u.slamImpact;
      ctx.save();
      ctx.translate(u.slamX, u.slamY);
      if ((G.gravityDir || 0) !== 0) ctx.rotate(-G.currentTilt);
      ctx.strokeStyle = `rgba(253, 224, 71, ${Math.min(1, p * 1.1)})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, 0, 36 + (1 - p) * 95, 11 + (1 - p) * 16, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = `rgba(34, 197, 94, ${p * 0.25})`;
      ctx.beginPath();
      ctx.ellipse(0, -14, 28 + (1 - p) * 44, 18 + (1 - p) * 32, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    if (G.giornoButterflies) {
      for (let i = 0; i < G.giornoButterflies.length; i++) {
        this.drawGiornoButterfly(ctx, G.giornoButterflies[i]);
      }
    }
    const gSideRot = (G.gravityDir || 0) !== 0 ? (-G.currentTilt) : 0;
    if (G.giornoSnakes) {
      for (let i = 0; i < G.giornoSnakes.length; i++) {
        const sn = G.giornoSnakes[i];
        if (gSideRot !== 0) {
          ctx.save();
          ctx.translate(sn.x, sn.y);
          ctx.rotate(gSideRot);
          this.drawGiornoSnake(ctx, { ...sn, x: 0, y: 0 });
          ctx.restore();
        } else {
          this.drawGiornoSnake(ctx, sn);
        }
      }
    }
    if (G.giornoPiranhas) {
      for (let i = 0; i < G.giornoPiranhas.length; i++) {
        const pir = G.giornoPiranhas[i];
        if (gSideRot !== 0) {
          ctx.save();
          ctx.translate(pir.x, pir.y);
          ctx.rotate(gSideRot);
          this.drawGiornoPiranha(ctx, { ...pir, x: 0, y: 0 });
          ctx.restore();
        } else {
          this.drawGiornoPiranha(ctx, pir);
        }
      }
    }

    // Отделённое тело при замедлении времени (12-й удар, 40% шанс)
    const slow = G.giornoSlowState;
    if (slow && slow.active && slow.target) {
      const tgt = slow.target;
      // Тело, оставшееся на месте
      ctx.save();
      ctx.globalAlpha = 0.55;
      ctx.translate(slow.bodyX, slow.bodyY);
      ctx.scale(slow.bodyFacing || 1, 1);
      ctx.fillStyle = '#38bdf8';
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-16, -108, 32, 92, 12);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -124, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Энергетическая нить между телом и отделённым сознанием
      ctx.save();
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.7)';
      ctx.setLineDash([6, 5]);
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(slow.bodyX, slow.bodyY - 65);
      ctx.lineTo(tgt.x, tgt.y - 65);
      ctx.stroke();
      ctx.restore();
    }

    this.drawRequiemArrowWorld(ctx, G, layout);
  };

  FIGHTERS.drawGerLoopOverlay = function (ctx, W, H, G) {
    const loop = G && G.gerLoop;
    if (!loop || !loop.active || !loop.victim) return;
    const v = loop.victim;
    const t = Date.now() * 0.014;
    const flipIdx = Math.floor(t * 2.2) % 2;

    ctx.save();
    ctx.fillStyle = 'rgba(18, 6, 36, 0.42)';
    ctx.fillRect(0, 0, W, H);

    // Эффект множественных повторяющихся копий противника, оглядывающегося в бесконечном цикле
    const offsets = [-150, -95, -45, 45, 95, 150];
    for (let i = 0; i < offsets.length; i++) {
      const off = offsets[i];
      const alpha = Math.max(0.14, 0.68 - Math.abs(off) * 0.003);
      ctx.save();
      ctx.globalAlpha = alpha;
      const echoFacing = ((i + flipIdx) % 2 === 0) ? 1 : -1;
      ctx.translate(v.x + off, v.y);
      ctx.scale(echoFacing, 1);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(244, 63, 94, 0.65)' : 'rgba(250, 204, 21, 0.6)';
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(-15, -104, 30, 86, 10);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -118, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Пульсирующие кольца Реквиема вокруг жертвы
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(v.x, v.y - 68, 52 + Math.sin(t * 1.8) * 8, 0, Math.PI * 2);
    ctx.stroke();

    ctx.font = 'italic 900 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#090d16';
    ctx.fillStyle = '#fde047';
    ctx.strokeText('ВОЗВРАТ К НУЛЮ • БЕСКОНЕЧНЫЙ ЦИКЛ', W * 0.5, 92);
    ctx.fillText('ВОЗВРАТ К НУЛЮ • БЕСКОНЕЧНЫЙ ЦИКЛ', W * 0.5, 92);

    ctx.font = 'italic 900 20px sans-serif';
    ctx.fillStyle = '#fda4af';
    const wha = flipIdx === 0 ? 'ЧТО?! ←' : '→ ЧТО?!';
    ctx.strokeText(wha, v.x, Math.max(124, v.y - 165));
    ctx.fillText(wha, v.x, Math.max(124, v.y - 165));
    ctx.restore();
  };
})();
