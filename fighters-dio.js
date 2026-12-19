(function () {
  if (!window.FIGHTERS) window.FIGHTERS = {};

  function lerpNum(a, b, t) {
    return a + (b - a) * Math.max(0, Math.min(1, t));
  }

  FIGHTERS.drawDioHead = function (ctx, x, y, tilt = 0, morph = 0, laughing = false, moveVel = 0) {
    const high = morph >= 0.55;
    const t = Date.now() * 0.012;
    const wind = Math.max(-1, Math.min(1, -moveVel / 340));
    const hairFlutter = Math.sin(t * 1.4) * (1.8 + Math.abs(wind) * 3.5);

    ctx.save();
    ctx.translate(x, y);
    if (tilt) ctx.rotate(tilt);

    if (this.drawArakiFace) {
      this.drawArakiFace(ctx, 13.5, 13.8, high ? '#f8e3d0' : '#f2cfb2', high ? '#deb89a' : '#d4a373');
    } else {
      ctx.fillStyle = '#f2cfb2';
      ctx.strokeStyle = '#140e1f';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, 13.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Задние развевающиеся пряди золотых волос (реагируют на бег/прыжок/трансформацию)
    const wild = 1 + morph * 0.65;
    ctx.fillStyle = '#eab308';
    ctx.strokeStyle = '#140e1f';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-12, 2);
    ctx.quadraticCurveTo(-20 - wind * 6, -2 + hairFlutter, -22 - wind * 9 * wild, 8 + hairFlutter * 0.8);
    ctx.quadraticCurveTo(-15 - wind * 4, 10, -10, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Пышная золотая причёска Дио (плавно вздыбливается по мере morph 0 -> 1)
    ctx.fillStyle = morph > 0.3 ? '#fde047' : '#facc15';
    ctx.strokeStyle = '#140e1f';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-14, 2);
    ctx.lineTo(-17 - morph * 3 + wind * 3, -7 - morph * 2 + hairFlutter * 0.35);
    ctx.lineTo(-13 - morph * 2, -15 + hairFlutter * 0.25);
    ctx.lineTo(-10 - morph * 7 + wind * 4, -22 - morph * 3 + hairFlutter * 0.4);
    ctx.lineTo(-5, -18 - morph * 2);
    ctx.lineTo(-2 - morph * 2 + wind * 3, -22 - morph * 7 + hairFlutter * 0.45);
    ctx.lineTo(3, -19);
    ctx.lineTo(9 + morph * 2 + wind * 2, -22 - morph * 5 + hairFlutter * 0.3);
    ctx.lineTo(13 + morph * 4, -13 - morph * 2);
    ctx.lineTo(12, -4);
    ctx.lineTo(-11, -3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Светлый блик на волосах
    ctx.strokeStyle = '#fef9c3';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-8, -14);
    ctx.quadraticCurveTo(0, -19 - morph * 3, 8, -14);
    ctx.stroke();

    // Зелёная повязка с сердцем (растворяется по мере трансформации в High DIO)
    if (morph < 0.75) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - morph * 1.35);
      ctx.fillStyle = '#16a34a';
      ctx.strokeStyle = '#052e16';
      ctx.lineWidth = 1.2;
      ctx.fillRect(-12, -8, 24, 3.8);
      ctx.strokeRect(-12, -8, 24, 3.8);
      ctx.fillStyle = '#4ade80';
      ctx.beginPath();
      ctx.moveTo(6, -4);
      ctx.lineTo(3.5, -7.2);
      ctx.lineTo(6, -6.2);
      ctx.lineTo(8.5, -7.2);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Хищные вампирские глаза
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(4, -3.2, 6, 3.6);
    ctx.fillStyle = high ? '#ef4444' : '#dc2626';
    ctx.fillRect(6.2, -3.2, 3, 3.6);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(7.1, -2.5, 1.1, 1.1);

    // Резкая бровь
    ctx.strokeStyle = '#854d0e';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(3, -5.2);
    ctx.lineTo(10.8, -3.6);
    ctx.stroke();

    // Ухмылка / динамичный смех WRYYYY (у High DIO — культовая зелёная помада!)
    if (laughing) {
      const jawOpen = 2.6 + Math.abs(Math.sin(t * 3.4)) * 1.5;
      ctx.fillStyle = high ? '#15803d' : '#7f1d1d';
      ctx.strokeStyle = '#140e1f';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(6.8, 6.2, 4.6, jawOpen, -0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(4.1, 4.0, 5.4, 1.5);
    } else {
      ctx.strokeStyle = high ? '#16a34a' : '#7c2d12';
      ctx.lineWidth = high ? 2.2 : 1.5;
      ctx.beginPath();
      ctx.moveTo(3.8, 6.2);
      ctx.quadraticCurveTo(7.4, 7.6, 10.6, 5.0);
      ctx.stroke();
    }

    ctx.restore();
  };

  FIGHTERS.drawRoadSign = function (ctx, x, y, rot = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);

    // Стальной столб знака (объёмный цилиндр с бликом)
    ctx.fillStyle = '#94a3b8';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.5;
    ctx.fillRect(-3.2, -74, 6.4, 96);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(-1.8, -73, 2.0, 94);
    ctx.strokeRect(-3.2, -74, 6.4, 96);

    // Восьмиугольный дорожный знак STOP
    ctx.save();
    ctx.translate(0, -82);
    const r = 24;
    ctx.fillStyle = '#dc2626';
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 + Math.PI / 8;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('STOP', 0, 1);
    ctx.restore();

    ctx.restore();
  };

  FIGHTERS.drawDioKnife = function (ctx, kn) {
    ctx.save();
    ctx.translate(kn.x, kn.y);
    ctx.rotate(kn.angle || 0);

    const style = kn.style || 0;
    const bladeLen = style === 1 ? 21 : (style === 2 ? 17 : 19);

    if (kn.frozen) {
      ctx.fillStyle = 'rgba(250, 204, 21, 0.28)';
      ctx.beginPath();
      ctx.ellipse(0, 0, bladeLen + 4, 6.8, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.72)';
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.moveTo(-4, 0);
      ctx.lineTo(-36, 0);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.45)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-6, -2.5);
      ctx.lineTo(-26, -2.5);
      ctx.stroke();
    }

    // Стальное многогранное лезвие с долом и бликом
    ctx.fillStyle = '#cbd5e1';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-2, -3.5);
    ctx.lineTo(bladeLen - 6, -3.2);
    ctx.lineTo(bladeLen, 0);
    ctx.lineTo(bladeLen - 6, 3.2);
    ctx.lineTo(-2, 3.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(-1, -2.6);
    ctx.lineTo(bladeLen - 6, -2.3);
    ctx.lineTo(bladeLen - 1, -0.3);
    ctx.lineTo(-1, -0.5);
    ctx.closePath();
    ctx.fill();

    // Гарда и обмотанная рукоять
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-4.6, -5.4, 2.9, 10.8);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-13.5, -2.5, 9.0, 5);
    ctx.strokeRect(-13.5, -2.5, 9.0, 5);

    ctx.restore();
  };

  // Полноценная детализированная 3D-стилизованная модель пожилого Джозефа Джостара (Stardust Crusaders)
  FIGHTERS.drawJosephBody = function (ctx, x, y, dryRatio = 0, rot = 0, swayPhase = 0) {
    const d = Math.max(0, Math.min(1, dryRatio || 0));
    const sway = Math.sin(swayPhase || Date.now() * 0.008) * (1 - d * 0.5);

    const skinCol = d > 0.65 ? '#8b8589' : (d > 0.25 ? '#c7b2a3' : '#eab692');
    const skinShadow = d > 0.65 ? '#57534e' : '#b88664';
    const coatMain = d > 0.7 ? '#64748b' : '#e7dfc8';
    const coatDark = d > 0.7 ? '#475569' : '#c6b898';
    const pantsCol = d > 0.7 ? '#334155' : '#574c41';
    const beardCol = d > 0.7 ? '#cbd5e1' : '#f1f5f9';

    ctx.save();
    ctx.translate(x, y);
    if (rot) ctx.rotate(rot);
    // Тело заметно усыхает по вертикали и объёму по мере поглощения крови
    ctx.scale(1 - d * 0.08, 1 - d * 0.26);

    // 1. Ноги (объёмные брюки, колени и тёмные ботинки, естественно свисающие)
    const legDrop = 5 + sway * 2.2;
    ctx.strokeStyle = '#140e1f';
    ctx.lineWidth = 1.5;

    // Дальняя нога
    ctx.fillStyle = '#3f372f';
    ctx.beginPath();
    ctx.moveTo(-10, -2);
    ctx.lineTo(-34, 4 + legDrop * 0.6);
    ctx.lineTo(-52, 16 + legDrop);
    ctx.lineTo(-46, 22 + legDrop);
    ctx.lineTo(-28, 12 + legDrop * 0.6);
    ctx.lineTo(-8, 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Ближняя нога
    ctx.fillStyle = pantsCol;
    ctx.beginPath();
    ctx.moveTo(-6, -5);
    ctx.lineTo(-30, -1 + legDrop * 0.4);
    ctx.lineTo(-48, 11 + legDrop * 0.9);
    ctx.lineTo(-42, 18 + legDrop * 0.9);
    ctx.lineTo(-24, 8 + legDrop * 0.4);
    ctx.lineTo(-4, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Кожаные ботинки Джозефа
    ctx.fillStyle = '#1c1917';
    ctx.beginPath();
    ctx.ellipse(-52, 20 + legDrop, 7, 4.2, -0.4, 0, Math.PI * 2);
    ctx.ellipse(-48, 15 + legDrop * 0.9, 7.5, 4.4, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 2. Дальняя правая рука (свисает вниз с кистью)
    ctx.fillStyle = coatDark;
    ctx.beginPath();
    ctx.roundRect(8, 2, 10, 22 + sway, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = skinCol;
    ctx.beginPath();
    ctx.arc(13, 25 + sway, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 3. Объёмный торс: бежевый пиджак с лацканами, белая рубашка, зелёно-фиолетовый пояс и складки
    ctx.fillStyle = coatMain;
    ctx.beginPath();
    ctx.roundRect(-10, -14, 38, 24, 7);
    ctx.fill();
    ctx.stroke();

    // Теневая нижняя часть пиджака для 3D-объёма
    ctx.fillStyle = coatDark;
    ctx.beginPath();
    ctx.roundRect(-9, 1, 36, 9, 4);
    ctx.fill();

    // Белая рубашка в вырезе и лацканы пиджака
    ctx.fillStyle = d > 0.7 ? '#94a3b8' : '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(14, -12);
    ctx.lineTo(27, -7);
    ctx.lineTo(27, 4);
    ctx.lineTo(14, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Пояс / ремень с золотой пряжкой и фирменный шарф у шеи
    ctx.fillStyle = '#292524';
    ctx.fillRect(-9, -13, 5, 22);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-8.5, -4, 4, 6);
    ctx.fillStyle = d > 0.7 ? '#4c1d95' : '#7e22ce';
    ctx.fillRect(22, -13, 6.5, 22);
    ctx.strokeRect(22, -13, 6.5, 22);

    // 4. Голова пожилого Джозефа Джостара (профиль, борода, усы, густые брови, седые волосы, шляпа-федора)
    ctx.save();
    ctx.translate(38, -3 + sway * 0.5);
    ctx.rotate(0.18 + d * 0.25);

    // Шея
    ctx.fillStyle = skinShadow;
    ctx.fillRect(-13, -5, 8, 10);

    // Череп и 3D-затенение лица
    ctx.fillStyle = skinCol;
    ctx.beginPath();
    ctx.ellipse(0, 0, 12.2, 11.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Впалая щека при иссушении
    ctx.fillStyle = skinShadow;
    ctx.beginPath();
    ctx.ellipse(-2, 3, 5.5, 3.2 + d * 2, 0.2, 0, Math.PI * 2);
    ctx.fill();

    // Пышная седая борода и усы Джозефа
    ctx.fillStyle = beardCol;
    ctx.beginPath();
    ctx.moveTo(2, 11);
    ctx.quadraticCurveTo(13, 10, 13.5, 1);
    ctx.lineTo(7, 2);
    ctx.quadraticCurveTo(5, 7, -3, 7.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Густые седые брови и закрывающийся глаз
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(2, -5.5);
    ctx.lineTo(9.5, -4.5);
    ctx.stroke();
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(3, -2.2);
    ctx.lineTo(9, -1.8);
    ctx.stroke();

    // Седые волосы на висках и затылке
    ctx.fillStyle = beardCol;
    ctx.beginPath();
    ctx.arc(-3, -5, 9.5, Math.PI * 0.75, Math.PI * 1.95);
    ctx.fill();
    ctx.stroke();

    // Фирменная шляпа-федора Джозефа (сползает при иссушении)
    ctx.save();
    ctx.translate(-4 - d * 3, -10 - d * 2);
    ctx.rotate(-0.22 - d * 0.35);
    ctx.fillStyle = d > 0.7 ? '#475569' : '#d6c7a1';
    ctx.strokeStyle = '#140e1f';
    ctx.lineWidth = 1.4;
    // Поля шляпы
    ctx.beginPath();
    ctx.ellipse(0, 3, 16, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Тулья шляпы
    ctx.beginPath();
    ctx.roundRect(-10, -8, 20, 11, 4);
    ctx.fill();
    ctx.stroke();
    // Тёмная лента на шляпе
    ctx.fillStyle = '#3b2f2f';
    ctx.fillRect(-10, -1, 20, 3.2);
    ctx.restore();

    ctx.restore(); // конец головы

    // 5. Ближняя левая рука — культовый МЕХАНИЧЕСКИЙ ПРОТЕЗ Джозефа!
    ctx.save();
    ctx.translate(16, -2);
    ctx.rotate(0.45 + sway * 0.08);
    // Рукав пиджака
    ctx.fillStyle = coatMain;
    ctx.beginPath();
    ctx.roundRect(-4, 0, 9.5, 13, 4);
    ctx.fill();
    ctx.stroke();
    // Металлическое предплечье и сустав протеза
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.roundRect(-3.6, 12, 8.2, 11, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(-2, 14, 2.2, 7);
    // Механическая кисть с шарнирами
    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.arc(0.5, 25, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  };

  // Асфальтоукладчик Road Roller (ВСЕГДА ЦЕЛЫЙ + постепенная стилизованная лужа крови под катком!)
  FIGHTERS.drawRoadRoller = function (ctx, rr) {
    if (!rr) return;
    const vibeAmp = rr.phase === 'crush' ? (2.2 + (rr.vibe || 0) * 4.2) : 0;
    const shakeX = vibeAmp > 0 ? Math.sin(Date.now() * 0.095) * vibeAmp : 0;
    const shakeY = vibeAmp > 0 ? Math.abs(Math.cos(Date.now() * 0.11)) * (vibeAmp * 0.45) : 0;
    const alpha = rr.alpha !== undefined ? rr.alpha : 1;

    const gTilt = (window.G && G.currentTilt) ? G.currentTilt : 0;
    const gDir = (window.G && G.gravityDir) ? G.gravityDir : 0;

    ctx.save();
    ctx.globalAlpha = alpha;
    if (Math.abs(gTilt) > 0.002) {
      ctx.translate(rr.x, rr.y);
      ctx.rotate(-gTilt);
      ctx.translate(-rr.x, -rr.y);
    }

    // 1. Стилизованная красная лужа крови под катком (растёт постепенно по мере продавливания)
    const groundY = (window.G && G.groundY) ? G.groundY : rr.y;
    const layout = (gDir !== 0 && window.G && G.getGravityLayout) ? G.getGravityLayout(window.innerWidth || 1200, window.innerHeight || 720) : null;
    const wallX = layout ? (gDir === -1 ? layout.leftWallX : layout.rightWallX) : 0;
    const distGround = gDir !== 0 ? Math.max(0, Math.abs(wallX - rr.x)) : Math.max(0, groundY - rr.y);
    const bloodPool = rr.bloodPool || 0;
    if (bloodPool > 0.01) {
      const rx = 38 + bloodPool * 112;
      const ry = 5 + bloodPool * 11;
      const poolY = rr.y + distGround + 1;
      ctx.save();
      ctx.fillStyle = 'rgba(185, 28, 28, 0.72)';
      ctx.beginPath();
      ctx.ellipse(rr.x + (rr.facing || 1) * 8, poolY, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(127, 29, 29, 0.90)';
      ctx.beginPath();
      ctx.ellipse(rr.x + (rr.facing || 1) * 4, poolY, rx * 0.74, ry * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();

      // Стилизованные алые блики в стиле JoJo
      ctx.fillStyle = 'rgba(248, 113, 113, 0.45)';
      ctx.beginPath();
      ctx.ellipse(rr.x - rx * 0.25, poolY - 2, rx * 0.22, ry * 0.25, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.translate(rr.x + shakeX, rr.y + shakeY);
    ctx.scale(rr.facing || 1, 1);

    // Тень под асфальтоукладчиком на земле
    if (window.G) {
      const sRatio = Math.max(0.25, 1 - distGround / 440);
      ctx.fillStyle = `rgba(0, 0, 0, ${0.22 + sRatio * 0.45})`;
      ctx.beginPath();
      ctx.ellipse(0, distGround, 122 * sRatio, 14 * sRatio, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Дымовая труба
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.fillRect(24, -108, 12, 34);
    ctx.strokeRect(24, -108, 12, 34);

    // Целый 3D-корпус асфальтоукладчика (жёлто-золотой металл + верхняя подсветка и нижняя тень)
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(-84, -76, 134, 48, 8);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(-80, -74, 126, 10);
    ctx.fillStyle = '#b45309';
    ctx.fillRect(-80, -37, 126, 8);
    ctx.beginPath();
    ctx.roundRect(-84, -76, 134, 48, 8);
    ctx.stroke();

    // Верхняя кабина водителя
    ctx.fillStyle = '#eab308';
    ctx.beginPath();
    ctx.roundRect(-72, -104, 62, 30, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-62, -98, 42, 18);

    // Чёрно-жёлтые полосы опасности по борту
    ctx.save();
    ctx.beginPath();
    ctx.rect(-76, -44, 116, 11);
    ctx.clip();
    ctx.fillStyle = '#0f172a';
    for (let sx = -90; sx < 70; sx += 18) {
      ctx.beginPath();
      ctx.moveTo(sx, -44);
      ctx.lineTo(sx + 9, -44);
      ctx.lineTo(sx + 2, -33);
      ctx.lineTo(sx - 7, -33);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Заднее тяжёлое колесо с протектором
    ctx.fillStyle = '#111827';
    ctx.beginPath(); ctx.arc(-58, -24, 24, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.arc(-58, -24, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Огромный стальной барабан катка спереди
    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.arc(62, -26, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.arc(62, -34, 19, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(62, -26, 28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath(); ctx.arc(62, -26, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Вилка крепления барабана
    ctx.fillStyle = '#ca8a04';
    ctx.fillRect(36, -64, 34, 12);
    ctx.strokeRect(36, -64, 34, 12);
    ctx.fillRect(57, -56, 10, 32);
    ctx.strokeRect(57, -56, 10, 32);

    // Боевая подпись только во время активной ульты
    if (rr.phase && !rr.intact) {
      ctx.scale(rr.facing || 1, 1);
      ctx.font = 'italic 900 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 4.5;
      ctx.fillStyle = '#fde047';
      const shout = rr.phase === 'crush' ? 'MUDA MUDA MUDA!!' : 'ROAD ROLLER DA!!';
      ctx.strokeText(shout, 0, -138);
      ctx.fillText(shout, 0, -138);
    }

    ctx.restore();
  };

  FIGHTERS.drawDio = function (ctx, p) {
    if (p.dioOffscreen) return;

    const morph = p.dioHighForm ? 1 : (p.dioBlood && p.dioBlood.phase === 'drain' ? (p.dioBlood.morphRatio || 0) : 0);
    const highForm = morph >= 0.55;
    const inTs = Boolean(window.G && G.timeStop && G.timeStop.active && G.timeStop.owner === p);
    const mv = this.getMoveSpeed(p);
    const isBarrage = Boolean(p.dioBarrage && p.dioBarrage.timer > 0);
    const isTsIntro = Boolean(window.G && G.timeStop && G.timeStop.active && G.timeStop.owner === p && (G.timeStop.introTimer || 0) > 0);
    const isSpreadLaugh = isBarrage || isTsIntro;
    const isRunning = Math.abs(p.vx || 0) > 260;
    const moving = mv.isMoving && p.anim !== 'kick' && !isSpreadLaugh && !p.dioBlood && !p.dioRoadRoller && !(p.dioSign && p.dioSign.phase === 'prep');
    const walk = moving ? Math.sin(mv.walkPhase) * (isRunning ? 0.68 : 0.52) : 0;
    const t = Date.now() * 0.014;
    const breath = Math.sin(Date.now() * 0.0048);
    const crouchPrep = (p.dioSign && p.dioSign.phase === 'prep') ? 10 : 0;
    const bob = moving ? Math.abs(Math.cos(mv.walkPhase)) * (isRunning ? 4.4 : 2.8) : (breath * 1.6 - crouchPrep);

    const pk = p.pickup;
    const pkP = pk ? Math.min(1, pk.elapsed / Math.max(0.05, pk.duration)) : 0;
    const isKick = p.anim === 'kick' || p.anim === 'dioPowerKick';
    const isPowerKick = p.anim === 'dioPowerKick';
    const isPunch = p.anim === 'punch';
    const isThrow = p.anim === 'throw';
    const isKnifeJump = Boolean(p.dioKnifeJump && p.dioKnifeJump > 0);
    const isSign = Boolean(p.dioSign && (p.dioSign.phase === 'prep' || p.dioSign.phase === 'leap' || p.dioSign.phase === 'strike' || p.dioSign.phase === 'recover'));
    const isSignLeap = Boolean(p.dioSign && p.dioSign.phase === 'leap');
    const isRRCrush = Boolean(p.dioRoadRoller && p.dioRoadRoller.phase === 'crush');
    const isBlood = Boolean(p.dioBlood);
    const recoil = (p.dioRecoilTimer || 0) > 0 ? Math.sin((p.dioRecoilTimer / 0.24) * Math.PI) * 0.14 : 0;

    const kP = isKick ? Math.sin((1 - p.animTimer / Math.max(0.05, p.animDur)) * Math.PI) : 0;
    const pP = isPunch ? Math.sin((1 - p.animTimer / Math.max(0.05, p.animDur)) * Math.PI) : 0;
    const tP = isThrow ? Math.sin((1 - p.animTimer / Math.max(0.05, p.animDur)) * Math.PI) : 0;

    // Целевой наклон корпуса с плавной инерционной интерполяцией (без резкого переключения поз)
    let targetLean = moving ? (isRunning ? 0.17 : 0.09) : (isPunch ? 0.14 : (isKick ? -0.20 : 0.03 + breath * 0.02));
    if (!p.onGround && !isSignLeap && !isRRCrush) targetLean = (p.vy || 0) < 0 ? -0.10 : 0.12;
    if (pk) targetLean = pkP < 0.34 ? 0.34 : (0.34 * (1 - Math.min(1, (pkP - 0.34) / 0.56)));
    else if (isThrow) targetLean = 0.18 * tP;
    else if (isSpreadLaugh) targetLean = -0.36 + Math.sin(t * 2.4) * 0.07; // Культовая поза WRYYYY + смех
    else if (isKnifeJump) targetLean = -0.24 + (1 - p.dioKnifeJump / 0.56) * 0.34;
    else if (p.dioSign && p.dioSign.phase === 'prep') targetLean = 0.32;
    else if (isSign && p.dioSign.phase === 'strike') targetLean = 0.30;
    else if (isRRCrush) targetLean = 0.24 + Math.sin(t * 5.2) * 0.08;
    else if (isBlood && p.dioBlood.phase === 'drain') targetLean = 0.14 + Math.sin(t * 3) * 0.03;
    targetLean -= recoil;

    p.dioLeanSmooth = lerpNum(p.dioLeanSmooth || 0, targetLean, 0.26);
    const lean = p.dioLeanSmooth;

    ctx.save();
    ctx.translate(p.x, p.y);
    if (p.onGround && !p.dioRoadRoller) this.drawShadow(ctx, 30);

    // Оптимизированная аура (без createRadialGradient каждый кадр!)
    if (inTs || highForm || isBarrage || morph > 0.1) {
      const auraR = 64 + morph * 18 + Math.sin(t * 1.8) * 5;
      ctx.fillStyle = highForm ? 'rgba(250, 204, 21, 0.20)' : 'rgba(250, 204, 21, 0.15)';
      ctx.beginPath(); ctx.arc(0, -72, auraR, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = highForm ? 'rgba(239, 68, 68, 0.14)' : 'rgba(34, 197, 94, 0.12)';
      ctx.beginPath(); ctx.arc(0, -72, auraR * 0.65, 0, Math.PI * 2); ctx.fill();
    }

    ctx.translate(0, -bob);
    ctx.scale(p.facing, 1);

    // Вращение тела в воздухе во время прыжка со Знаком
    if (isSignLeap && p.dioSign.spin) {
      ctx.translate(0, -68);
      ctx.rotate(p.dioSign.spin);
      ctx.translate(0, 68);
    }

    const pantsCol = highForm ? '#eab308' : '#ca8a04';
    const pantsDark = highForm ? '#a16207' : '#854d0e';
    const bB = moving ? Math.max(0.16, -Math.sin(mv.walkPhase) * 0.52 + 0.3) : (p.onGround ? (0.16 + crouchPrep * 0.04) : 0.62);
    const bF = moving ? Math.max(0.16, Math.sin(mv.walkPhase) * 0.52 + 0.3) : (p.onGround ? (0.18 + crouchPrep * 0.04) : 0.45);

    // Развевающиеся полы жёлтого пиджака / плаща (реагируют на бег, прыжок и атаки)
    if (morph < 0.85) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - morph * 1.15);
      const coatDrag = Math.max(-18, Math.min(26, Math.abs(p.vx || 0) * 0.055 + (p.onGround ? 0 : 12) + (isSign ? 14 : 0)));
      const flap1 = Math.sin(t * 1.8) * (3 + coatDrag * 0.18);
      const flap2 = Math.cos(t * 1.5) * (2.5 + coatDrag * 0.15);
      ctx.fillStyle = '#ca8a04';
      ctx.strokeStyle = '#140e1f';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-12, -62);
      ctx.quadraticCurveTo(-22 - coatDrag * 0.5, -38 + flap1, -24 - coatDrag, -16 + flap2);
      ctx.lineTo(-10 - coatDrag * 0.45, -20 + flap1 * 0.6);
      ctx.lineTo(-4, -56);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(-9, -62);
      ctx.quadraticCurveTo(-17 - coatDrag * 0.4, -36 - flap2, -18 - coatDrag * 0.8, -14 + flap1);
      ctx.lineTo(-5 - coatDrag * 0.3, -18 - flap2 * 0.5);
      ctx.lineTo(-2, -56);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Ноги Дио с зелёными наколенниками-сердечками и заострёнными сапогами
    this.drawLeg(ctx, -5, -54, moving ? -walk : -0.18, bB, 26, 27, 13, 11, pantsDark, '#713f12', '#22c55e');
    const kickAng = isPowerKick ? 1.85 * kP : (isKick ? 1.58 * kP : (moving ? walk : 0.2));
    this.drawLeg(ctx, 5, -54, kickAng, isKick ? 0.06 : bF, 26, 27, 13.5, 11.5, pantsCol, '#854d0e', '#4ade80');

    // Золотой росчерк при Мощном ударе ногой
    if (isPowerKick && kP > 0.22) {
      ctx.save();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 5.5 * kP;
      ctx.beginPath();
      ctx.arc(16, -54, 56, -0.45, 0.65);
      ctx.stroke();
      ctx.restore();
    }

    // Корпус
    ctx.save();
    ctx.translate(0, -56);
    ctx.rotate(lean);
    ctx.translate(0, 56);

    const sleeveBack = highForm ? '#18181b' : '#eab308';
    const sleeveFront = highForm ? '#27272a' : '#facc15';

    // Задняя рука
    if (isSpreadLaugh) {
      this.drawArm(ctx, -8, -101, -0.92 + Math.sin(t * 3.2) * 0.14, 0.72, 20, 19, 10, 8.6, sleeveBack, '#f2cfb2', '#22c55e');
    } else if (isRRCrush) {
      const m1 = Math.sin(t * 7.5) * 0.85;
      this.drawArm(ctx, -8, -101, 0.35 + m1, 0.4, 21, 20, 10, 8.8, sleeveBack, '#f2cfb2', '#22c55e', true);
    } else if (isKnifeJump) {
      this.drawArm(ctx, -8, -101, -1.32, 0.22, 20, 19, 10, 8.6, sleeveBack, '#f2cfb2', '#22c55e');
    } else if (isBlood && (p.dioBlood.phase === 'return_joseph' || p.dioBlood.phase === 'hold_joseph' || p.dioBlood.phase === 'drain')) {
      // Левая рука поддерживает спину Джозефа
      this.drawArm(ctx, -7, -101, 0.95, 0.75, 20, 19, 10, 8.6, sleeveBack, '#f2cfb2', '#22c55e');
    } else {
      this.drawArm(ctx, -7, -101, moving ? -walk * 0.58 - 0.14 : -0.22 + breath * 0.06, 1.25, 19.5, 19, 9.6, 8.4, sleeveBack, '#f2cfb2', '#22c55e');
    }

    // Торс: жёлтый пиджак плавно сменяется тёмным жилетом High DIO с золотыми ремнями
    if (this.drawVTorso) {
      this.drawVTorso(
        ctx, -106, -54, 34, 22,
        highForm
          ? [[0, '#27272a'], [0.5, '#18181b'], [1, '#09090b']]
          : [[0, '#fef08a'], [0.45, '#facc15'], [1, '#ca8a04']],
        '#140e1f', 6
      );
    } else {
      ctx.fillStyle = highForm ? '#18181b' : '#facc15';
      ctx.fillRect(-15, -106, 30, 52);
    }

    if (!highForm) {
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.moveTo(-7, -106);
      ctx.lineTo(7, -106);
      ctx.lineTo(5, -62);
      ctx.lineTo(-5, -62);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-10, -105); ctx.lineTo(-7, -56);
      ctx.moveTo(10, -105); ctx.lineTo(7, -56);
      ctx.stroke();
    }

    // Пояс с зелёным сердцем
    ctx.fillStyle = '#140e1f';
    ctx.fillRect(-12, -59, 24, 5.5);
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.arc(0, -56.2, 4.2, 0, Math.PI * 2);
    ctx.fill();

    // Голова Дио
    const headTilt = isSpreadLaugh ? (-0.36 + Math.sin(t * 4) * 0.08) : (isSignLeap ? -0.14 : (isBlood && p.dioBlood.phase === 'drain' ? -0.18 : 0));
    this.drawDioHead(ctx, 0, -120, headTilt, morph, isSpreadLaugh || isRRCrush || (isBlood && p.dioBlood.phase === 'drain'), p.vx || 0);

    // Передняя рука + предметы/сцены
    if (p.blocking) {
      this.drawArm(ctx, 7, -101, 0.25, 1.85, 19.5, 19, 9.8, 8.6, sleeveFront, '#f2cfb2', '#22c55e');
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2.8;
      ctx.strokeRect(9, -114, 12, 36);
    } else if (isSpreadLaugh) {
      this.drawArm(ctx, 8, -101, 1.15 + Math.sin(t * 3.4) * 0.18, 0.62, 20, 19, 10, 8.8, sleeveFront, '#f2cfb2', '#22c55e');
    } else if (isRRCrush) {
      const m2 = Math.cos(t * 7.5) * 0.85;
      this.drawArm(ctx, 8, -101, 0.45 + m2, 0.38, 21, 20, 10, 8.8, sleeveFront, '#f2cfb2', '#22c55e', true);
    } else if (isKnifeJump) {
      const kProg = 1 - Math.min(1, p.dioKnifeJump / 0.56);
      const throwAng = kProg < 0.35 ? -0.4 : (1.55 * Math.min(1, (kProg - 0.35) / 0.45));
      this.drawArm(ctx, 8, -101, throwAng, 0.25, 20, 19, 10, 8.8, sleeveFront, '#f2cfb2', '#22c55e');
      // Веер из 3 блестящих ножей в руке Дио при выхватывании!
      if (kProg < 0.55) {
        const hx = 8 + Math.sin(throwAng) * 34;
        const hy = -101 + Math.cos(throwAng) * 34;
        for (let k = -1; k <= 1; k++) {
          this.drawDioKnife(ctx, { x: hx, y: hy, angle: -0.25 + k * 0.24, frozen: true, style: k + 1 });
        }
      }
    } else if (isSign) {
      const signAng = p.dioSign.phase === 'prep'
        ? -0.8
        : (p.dioSign.phase === 'leap' ? -2.4 : (p.dioSign.phase === 'strike' ? 1.52 : 0.9));
      this.drawArm(ctx, 7, -101, signAng, 0.25, 20, 19.5, 10, 8.8, sleeveFront, '#f2cfb2', '#22c55e');
      if (p.dioSign.phase !== 'prep') {
        const sx = 7 + Math.sin(signAng) * 35;
        const sy = -101 + Math.cos(signAng) * 35;
        const signRot = p.dioSign.phase === 'leap' ? -0.7 : (p.dioSign.phase === 'strike' ? 1.42 : 0.92);
        this.drawRoadSign(ctx, sx, sy, signRot);
      }
    } else if (isBlood && (p.dioBlood.phase === 'return_joseph' || p.dioBlood.phase === 'hold_joseph' || p.dioBlood.phase === 'drain')) {
      const isDraining = p.dioBlood.phase === 'drain';
      const dryRatio = isDraining ? Math.min(1, (p.dioBlood.elapsed || 0) / 1.60) : 0;
      const bodyX = p.dioBlood.phase === 'return_joseph' ? 24 : 30;
      const bodyY = p.dioBlood.phase === 'return_joseph' ? -76 : -82;

      // Полноценная модель Джозефа в руках Дио
      this.drawJosephBody(ctx, bodyX, bodyY, dryRatio, isDraining ? 0.08 : 0.14, t);

      // Правая рука Дио: при drain пальцы вонзаются прямо в шею Джозефа!
      const drainFingerAng = isDraining ? (1.28 + Math.sin(t * 4) * 0.05) : 0.92;
      this.drawArm(ctx, 7, -101, drainFingerAng, isDraining ? 0.22 : 0.65, 20, 19.5, 10, 8.8, sleeveFront, '#f2cfb2', '#22c55e');

      if (isDraining) {
        // Стилизованные рубиново-золотые потоки энергии/крови JoJo от шеи Джозефа к Дио
        ctx.save();
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 3.0;
        for (let sIdx = 0; sIdx < 3; sIdx++) {
          const wave = Math.sin(t * 4.2 + sIdx * 2.1) * 7;
          ctx.beginPath();
          ctx.moveTo(bodyX + 30, bodyY - 2 + sIdx * 2);
          ctx.quadraticCurveTo(bodyX + 12, bodyY - 18 + wave, 14, -95 + sIdx * 4);
          ctx.stroke();
        }
        // Золотое свечение восстановления здоровья вокруг Дио
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.72)';
        ctx.lineWidth = 2.0;
        const ringR = 26 + ((t * 14) % 34);
        ctx.beginPath();
        ctx.arc(0, -84, ringR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    } else if (pk) {
      const liftAng = pkP < 0.34 ? 0.52 : (0.52 + Math.min(1, (pkP - 0.34) / 0.56) * 0.58);
      this.drawArm(ctx, 7, -101, liftAng, 0.5, 19.5, 19, 9.8, 8.6, sleeveFront, '#f2cfb2', '#22c55e');
    } else if (isThrow) {
      this.drawArm(ctx, 7, -100, 0.2 + 1.5 * tP, 0.35, 21, 20, 10, 8.8, sleeveFront, '#f2cfb2', '#22c55e');
    } else if (isPunch) {
      this.drawArm(ctx, 7, -100, -0.25 + 1.85 * pP, 1.3 * (1 - pP) + 0.1, 22, 21.5, 10.4, 9, sleeveFront, '#f2cfb2', '#22c55e', true);
    } else if (p.item) {
      const holdAng = p.item.type === 'crate' ? 0.92 : 0.58;
      this.drawArm(ctx, 7, -101, holdAng, 0.68, 19.5, 19, 9.8, 8.6, sleeveFront, '#f2cfb2', '#22c55e');
    } else {
      // Фирменная гордая стойка Дио с лёгким дыханием
      this.drawArm(ctx, 7, -101, moving ? walk * 0.58 - 0.1 : 0.08 - breath * 0.05, 1.18, 19.5, 19, 9.8, 8.6, sleeveFront, '#f2cfb2', '#22c55e');
    }

    if (p.item) {
      if (window.RENDER && RENDER.drawItemModel) {
        const hx = p.item.type === 'crate' ? 28 : 24;
        const hy = p.item.type === 'crate' ? -84 : -80;
        RENDER.drawItemModel(ctx, p.item.type, hx, hy, { scale: p.item.type === 'crate' ? 0.92 : 0.95 });
      }
    }

    // Подпись смеха во время Шквала ударов
    if (isBarrage) {
      ctx.scale(p.facing, 1);
      ctx.font = 'italic 900 17px sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3.5;
      ctx.fillStyle = '#fde047';
      ctx.strokeText('WRYYYY! ХА-ХА-ХА!', 0, -154 + Math.sin(t * 2.8) * 5);
      ctx.fillText('WRYYYY! ХА-ХА-ХА!', 0, -154 + Math.sin(t * 2.8) * 5);
    }

    ctx.restore();
    ctx.restore();
  };

  FIGHTERS.drawTheWorld = function (ctx, p) {
    const s = p.stand;
    if (!s || !s.active || p.dioOffscreen) return;

    const isBarrage = Boolean(p.dioBarrage && p.dioBarrage.timer > 0);
    const isTsIntro = Boolean(window.G && G.timeStop && G.timeStop.active && G.timeStop.owner === p && (G.timeStop.introTimer || 0) > 0);
    const isSpreadLaugh = isBarrage || isTsIntro;
    const br = p.dioBarrage;
    const t = Date.now() * 0.007;
    const hover = Math.sin(t) * 5.2;
    const sx = (s.worldX !== undefined) ? s.worldX : (isBarrage ? (br.standX || (p.x + p.facing * 60)) : (p.x + p.facing * 48));
    const sy = ((s.worldY !== undefined) ? s.worldY : (p.y - 12)) + hover * (isBarrage ? 0.35 : 1);
    const sFacing = isBarrage ? (br.facing || p.facing) : p.facing;

    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(sFacing, 1);

    // Синхронный наклон корпуса The World с движением и стилем удара
    const stStyle = isBarrage ? (br.strikeStyle || 0) : -1;
    const stPulse = isBarrage ? (br.strikePulse || 0) : 0;
    const worldLean = isBarrage
      ? (stStyle === 2 ? -0.14 : (stStyle === 4 ? 0.24 : 0.14))
      : ((p.dioLeanSmooth || 0) * 0.7);
    ctx.translate(0, -64);
    ctx.rotate(worldLean);
    ctx.translate(0, 64);

    // Оптимизированная золотая аура The World (без градиента каждый кадр)
    ctx.fillStyle = 'rgba(250, 204, 21, 0.18)';
    ctx.beginPath(); ctx.arc(0, -76, 74, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(234, 179, 8, 0.14)';
    ctx.beginPath(); ctx.arc(0, -76, 48, 0, Math.PI * 2); ctx.fill();

    const isKick = s.anim === 'kick' || (isBarrage && stStyle === 3);
    const isPunch = s.anim === 'punch' || isBarrage;
    const kP = isBarrage && stStyle === 3
      ? Math.sin(stPulse * Math.PI)
      : (s.anim === 'kick' ? Math.sin((1 - s.animTimer / Math.max(0.05, s.animDur)) * Math.PI) : 0);
    const pP = isBarrage
      ? Math.sin(Math.min(1, stPulse) * Math.PI)
      : (s.anim === 'punch' ? Math.sin((1 - s.animTimer / Math.max(0.05, s.animDur)) * Math.PI) : 0);

    // Два серебряных баллона на спине The World
    ctx.fillStyle = '#cbd5e1';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.roundRect(-24, -104, 9, 34, 4); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.roundRect(-16, -106, 9, 34, 4); ctx.fill(); ctx.stroke();

    // Ноги The World
    this.drawLeg(ctx, -5, -52, -0.18, 0.28, 26, 27, 13.5, 11, '#ca8a04', '#713f12', '#22c55e');
    this.drawLeg(ctx, 5, -52, isKick ? 1.68 * kP : 0.22, isKick ? 0.08 : 0.32, 26, 27, 14, 11.5, '#facc15', '#854d0e', '#4ade80');

    // Уникальные углы рук для каждого из 12 ударов Шквала (прямой, апперкот, хук, кросс, удар с разворота, двойной финал)
    let backAng = -0.14;
    let backElbow = 1.3;
    let frontAng = -0.05;
    let frontElbow = 1.3;
    if (isBarrage) {
      if (stStyle === 0) {
        // Высокий правый прямой
        frontAng = -0.25 + 1.95 * pP; frontElbow = 1.15 * (1 - pP) + 0.08;
        backAng = -0.4; backElbow = 1.4;
      } else if (stStyle === 1) {
        // Левый кросс в корпус
        backAng = -0.1 + 1.85 * pP; backElbow = 1.1 * (1 - pP) + 0.1;
        frontAng = -0.35; frontElbow = 1.45;
      } else if (stStyle === 2) {
        // Правый апперкот снизу вверх
        frontAng = 0.55 + 1.65 * pP; frontElbow = 0.85 * (1 - pP) + 0.25;
        backAng = -0.5; backElbow = 1.3;
      } else if (stStyle === 3) {
        // Удар коленом/ногой + защитный замах
        frontAng = -0.5; frontElbow = 1.2;
        backAng = 0.4; backElbow = 1.1;
      } else if (stStyle === 4) {
        // Широкий хук левой сверху
        backAng = -0.7 + 2.3 * pP; backElbow = 0.65 * (1 - pP) + 0.2;
        frontAng = 0.2; frontElbow = 1.3;
      } else {
        // Двойной сокрушительный удар обеими руками!
        frontAng = -0.15 + 1.95 * pP; frontElbow = 1.0 * (1 - pP) + 0.08;
        backAng = -0.05 + 1.85 * pP; backElbow = 1.0 * (1 - pP) + 0.08;
      }
    } else if (isPunch) {
      frontAng = -0.2 + 1.85 * pP;
      frontElbow = 1.3 * (1 - pP) + 0.1;
    }

    // Задняя рука The World
    this.drawArm(
      ctx, -8, -102,
      backAng, backElbow,
      21.5, 21, 11.2, 9.6, '#eab308', '#facc15', '#94a3b8', isBarrage && (stStyle === 1 || stStyle === 4 || stStyle === 5)
    );

    // Мощный золотой V-торс с мускулатурой
    if (this.drawVTorso) {
      this.drawVTorso(ctx, -108, -52, 38, 22, [[0, '#fef08a'], [0.5, '#facc15'], [1, '#b45309']], '#0f172a', 6);
    }
    if (this.drawStandMuscles) {
      this.drawStandMuscles(ctx, -108, 'rgba(113, 63, 18, 0.5)', 'rgba(254, 249, 195, 0.85)');
    }
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(-13, -107, 4.5, 52);
    ctx.fillRect(8.5, -107, 4.5, 52);
    ctx.fillStyle = '#22c55e';
    ctx.beginPath(); ctx.arc(0, -56, 4.5, 0, Math.PI * 2); ctx.fill();

    // Культовая голова-шлем The World
    ctx.save();
    ctx.translate(0, -122);
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(-12, 8);
    ctx.lineTo(-14, -8);
    ctx.lineTo(-4, -22);
    ctx.lineTo(10, -22);
    ctx.lineTo(14, -6);
    ctx.lineTo(11, 10);
    ctx.lineTo(-4, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#1e293b';
    ctx.fillRect(1, -9, 11, 8);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(5, -7, 5.5, 3.2);
    ctx.fillStyle = '#22c55e';
    ctx.beginPath(); ctx.arc(6, 8, 2.8, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Передняя рука The World
    this.drawArm(
      ctx, 8, -102,
      frontAng, frontElbow,
      isPunch ? 23 : 21.5, isPunch ? 22.5 : 21, 11.4, 9.8,
      '#facc15', '#fef08a', '#94a3b8',
      isPunch && (!isBarrage || stStyle === 0 || stStyle === 2 || stStyle === 5)
    );

    ctx.restore();
  };
})();
