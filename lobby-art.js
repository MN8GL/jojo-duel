// lobby-art.js — Заставка главного меню: Джотаро (Star Platinum) vs ДИО (The World)
(function () {
  const canvas = document.getElementById('lobby-bg');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  let W = 0;
  let H = 0;
  let dpr = 1;
  let mouseX = 0;
  let mouseY = 0;
  let targetMouseX = 0;
  let targetMouseY = 0;

  let staticCache = null;
  let cacheW = 0;
  let cacheH = 0;

  const particles = [];
  const menacing = [];

  function initParticles() {
    particles.length = 0;
    for (let i = 0; i < 65; i++) {
      const isLeft = i % 2 === 0;
      particles.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: 1.2 + Math.random() * 2.8,
        vx: (Math.random() - 0.5) * 24,
        vy: -18 - Math.random() * 42,
        alpha: 0.25 + Math.random() * 0.7,
        color: isLeft ? '#c084fc' : '#fbbf24'
      });
    }

    menacing.length = 0;
    const coords = [
      [0.06, 0.22], [0.28, 0.16], [0.05, 0.68], [0.27, 0.78],
      [0.72, 0.16], [0.93, 0.24], [0.73, 0.78], [0.94, 0.66]
    ];
    coords.forEach((c, idx) => {
      menacing.push({
        rx: c[0],
        ry: c[1],
        scale: 0.8 + (idx % 3) * 0.22,
        phase: idx * 1.15,
        isJotaro: idx < 4
      });
    });
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    if (particles.length === 0) initParticles();
    buildStaticCache();
  }

  function buildStaticCache() {
    if (W <= 0 || H <= 0) return;
    cacheW = W;
    cacheH = H;
    staticCache = document.createElement('canvas');
    staticCache.width = Math.floor(W * dpr);
    staticCache.height = Math.floor(H * dpr);
    const sctx = staticCache.getContext('2d');
    sctx.scale(dpr, dpr);

    // 1. Глубокий контрастный фон (фиолетовый слева / золотой справа)
    const bg = sctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#16092b');
    bg.addColorStop(0.32, '#0d0b1e');
    bg.addColorStop(0.5, '#090a14');
    bg.addColorStop(0.68, '#191208');
    bg.addColorStop(1, '#291b06');
    sctx.fillStyle = bg;
    sctx.fillRect(0, 0, W, H);

    // 2. Свечение ауры за Джотаро (слева) и ДИО (справа)
    const leftGlow = sctx.createRadialGradient(W * 0.18, H * 0.5, 10, W * 0.18, H * 0.5, H * 0.62);
    leftGlow.addColorStop(0, 'rgba(168, 85, 247, 0.36)');
    leftGlow.addColorStop(0.55, 'rgba(126, 34, 206, 0.14)');
    leftGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    sctx.fillStyle = leftGlow;
    sctx.fillRect(0, 0, W, H);

    const rightGlow = sctx.createRadialGradient(W * 0.82, H * 0.5, 10, W * 0.82, H * 0.5, H * 0.62);
    rightGlow.addColorStop(0, 'rgba(245, 158, 11, 0.36)');
    rightGlow.addColorStop(0.55, 'rgba(217, 119, 6, 0.14)');
    rightGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    sctx.fillStyle = rightGlow;
    sctx.fillRect(0, 0, W, H);

    // 3. Манга-лучи скорости из центра
    sctx.save();
    sctx.translate(W * 0.5, H * 0.5);
    const rayCount = 68;
    const maxR = Math.hypot(W, H) * 0.85;
    for (let i = 0; i < rayCount; i++) {
      const ang = (i / rayCount) * Math.PI * 2;
      const spread = (i % 4 === 0) ? 0.017 : 0.007;
      sctx.beginPath();
      sctx.moveTo(Math.cos(ang) * 140, Math.sin(ang) * 140);
      sctx.lineTo(Math.cos(ang - spread) * maxR, Math.sin(ang - spread) * maxR);
      sctx.lineTo(Math.cos(ang + spread) * maxR, Math.sin(ang + spread) * maxR);
      sctx.closePath();
      sctx.fillStyle = (i % 2 === 0) ? 'rgba(192, 132, 252, 0.045)' : 'rgba(251, 191, 36, 0.045)';
      sctx.fill();
    }
    sctx.restore();

    // 4. Полутоновая манга-сетка (Halftone) по краям
    sctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
    const step = 16;
    for (let x = 8; x < W; x += step) {
      const edgeDist = Math.min(x, W - x) / (W * 0.36);
      if (edgeDist >= 1) continue;
      const r = (1 - edgeDist) * 2.1;
      if (r < 0.35) continue;
      for (let y = 8; y < H; y += step) {
        sctx.beginPath();
        sctx.arc(x, y, r, 0, Math.PI * 2);
        sctx.fill();
      }
    }

    // 5. Центральный раскол молнии между Джотаро и ДИО
    sctx.save();
    sctx.strokeStyle = 'rgba(253, 224, 71, 0.22)';
    sctx.lineWidth = 2;
    sctx.beginPath();
    sctx.moveTo(W * 0.52, 0);
    sctx.lineTo(W * 0.49, H * 0.34);
    sctx.lineTo(W * 0.51, H * 0.52);
    sctx.lineTo(W * 0.48, H * 0.76);
    sctx.lineTo(W * 0.50, H);
    sctx.stroke();
    sctx.restore();
  }

  // Отрисовка стилизованного постера Джотаро + Star Platinum (слева)
  function drawJotaroPoster(ctx, cx, cy, scale) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    // Силуэт Star Platinum на заднем плане
    ctx.save();
    ctx.translate(-35, -35);
    ctx.shadowColor = '#a855f7';
    ctx.shadowBlur = 24;

    // Широкие плечи и торс Star Platinum
    const spGrad = ctx.createLinearGradient(-110, -140, 90, 160);
    spGrad.addColorStop(0, 'rgba(139, 92, 246, 0.52)');
    spGrad.addColorStop(0.5, 'rgba(88, 28, 135, 0.45)');
    spGrad.addColorStop(1, 'rgba(30, 10, 60, 0.25)');
    ctx.fillStyle = spGrad;
    ctx.strokeStyle = '#d8b4fe';
    ctx.lineWidth = 2.2;

    ctx.beginPath();
    ctx.moveTo(-115, -30);
    ctx.quadraticCurveTo(-85, -95, -25, -100);
    ctx.lineTo(35, -95);
    ctx.quadraticCurveTo(95, -80, 115, -20);
    ctx.lineTo(82, 130);
    ctx.lineTo(-78, 130);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Наплечники Star Platinum
    ctx.fillStyle = 'rgba(250, 204, 21, 0.45)';
    ctx.beginPath();
    ctx.ellipse(-98, -55, 28, 18, -0.35, 0, Math.PI * 2);
    ctx.ellipse(98, -50, 28, 18, 0.35, 0, Math.PI * 2);
    ctx.fill();

    // Голова и пышные волосы Star Platinum
    ctx.fillStyle = 'rgba(67, 20, 120, 0.75)';
    ctx.beginPath();
    ctx.moveTo(-36, -110);
    ctx.lineTo(-54, -155);
    ctx.lineTo(-28, -148);
    ctx.lineTo(-18, -182);
    ctx.lineTo(4, -156);
    ctx.lineTo(28, -185);
    ctx.lineTo(38, -150);
    ctx.lineTo(62, -160);
    ctx.lineTo(45, -105);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Повязка и профиль Star Platinum
    ctx.fillStyle = 'rgba(167, 139, 250, 0.65)';
    ctx.beginPath();
    ctx.moveTo(-26, -115);
    ctx.lineTo(34, -115);
    ctx.lineTo(38, -82);
    ctx.lineTo(12, -62);
    ctx.lineTo(-22, -74);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Светящийся глаз Star Platinum
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.ellipse(16, -96, 8, 3.5, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Передний план: Джотаро Куджо (фирменный силуэт в плаще и кепке)
    ctx.save();
    ctx.translate(22, 38);
    ctx.shadowColor = '#c084fc';
    ctx.shadowBlur = 20;

    // Развевающийся чёрный плащ Джотаро
    const coatGrad = ctx.createLinearGradient(-90, -80, 90, 170);
    coatGrad.addColorStop(0, '#1e1b4b');
    coatGrad.addColorStop(0.5, '#0f172a');
    coatGrad.addColorStop(1, '#050811');
    ctx.fillStyle = coatGrad;
    ctx.strokeStyle = '#c084fc';
    ctx.lineWidth = 2.6;

    ctx.beginPath();
    ctx.moveTo(-88, -28);
    ctx.lineTo(-42, -72);
    ctx.lineTo(46, -72);
    ctx.lineTo(95, -20);
    ctx.lineTo(112, 165);
    ctx.lineTo(-105, 165);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Высокий воротник плаща
    ctx.fillStyle = '#1e1b4b';
    ctx.beginPath();
    ctx.moveTo(-42, -72);
    ctx.lineTo(-52, -104);
    ctx.lineTo(-16, -86);
    ctx.lineTo(22, -86);
    ctx.lineTo(54, -104);
    ctx.lineTo(46, -72);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Знаменитая золотая цепь на воротнике Джотаро
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(14, -74);
    ctx.quadraticCurveTo(34, -44, 58, -58);
    ctx.stroke();
    for (let k = 0; k < 5; k++) {
      ctx.beginPath();
      ctx.arc(18 + k * 9, -66 + Math.sin(k * 0.8) * 10, 4.5, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Голова и культовая кепка Джотаро (переходящая сзади в волосы)
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#e9d5ff';
    ctx.lineWidth = 2.4;

    // Тулья кепки и растрёпанные пряди сзади
    ctx.beginPath();
    ctx.moveTo(-34, -125);
    ctx.lineTo(-30, -154);
    ctx.lineTo(36, -154);
    ctx.lineTo(42, -126);
    ctx.lineTo(-48, -116);
    ctx.lineTo(-40, -102);
    ctx.lineTo(-56, -94);
    ctx.lineTo(-32, -86);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Козырёк кепки, надвинутый на глаза
    ctx.fillStyle = '#090d16';
    ctx.beginPath();
    ctx.moveTo(-26, -128);
    ctx.lineTo(66, -114);
    ctx.lineTo(48, -104);
    ctx.lineTo(-22, -116);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Золотая эмблема ладони и прямоугольник на кепке
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(-6, -146, 12, 14);
    ctx.beginPath();
    ctx.arc(16, -139, 6.5, 0, Math.PI * 2);
    ctx.fill();

    // Скуластый профиль лица под козырьком
    ctx.fillStyle = '#312e81';
    ctx.beginPath();
    ctx.moveTo(-20, -115);
    ctx.lineTo(38, -107);
    ctx.lineTo(42, -84);
    ctx.lineTo(22, -68);
    ctx.lineTo(-16, -76);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Пронзительный взгляд из-под козырька
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(14, -104);
    ctx.lineTo(32, -101);
    ctx.lineTo(26, -96);
    ctx.lineTo(12, -99);
    ctx.closePath();
    ctx.fill();

    // Рука Джотаро, указывающая вперёд (культовый жест)
    ctx.fillStyle = '#1e1b4b';
    ctx.strokeStyle = '#c084fc';
    ctx.beginPath();
    ctx.moveTo(45, -18);
    ctx.lineTo(118, -32);
    ctx.lineTo(156, -36);
    ctx.lineTo(158, -26);
    ctx.lineTo(120, -18);
    ctx.lineTo(116, 4);
    ctx.lineTo(54, 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
    ctx.restore();
  }

  // Отрисовка стилизованного постера ДИО + The World (справа)
  function drawDioPoster(ctx, cx, cy, scale) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    // Задний план: The World
    ctx.save();
    ctx.translate(36, -36);
    ctx.shadowColor = '#f59e0b';
    ctx.shadowBlur = 24;

    const twGrad = ctx.createLinearGradient(-90, -140, 110, 160);
    twGrad.addColorStop(0, 'rgba(251, 191, 36, 0.54)');
    twGrad.addColorStop(0.5, 'rgba(180, 83, 9, 0.44)');
    twGrad.addColorStop(1, 'rgba(69, 26, 3, 0.25)');
    ctx.fillStyle = twGrad;
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2.2;

    // Мощный торс The World
    ctx.beginPath();
    ctx.moveTo(-105, -24);
    ctx.quadraticCurveTo(-85, -88, -28, -96);
    ctx.lineTo(32, -96);
    ctx.quadraticCurveTo(92, -88, 108, -24);
    ctx.lineTo(76, 130);
    ctx.lineTo(-76, 130);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Фирменный шлем-корона The World с треугольным гребнем
    ctx.fillStyle = 'rgba(217, 119, 6, 0.72)';
    ctx.beginPath();
    ctx.moveTo(-34, -108);
    ctx.lineTo(-22, -168);
    ctx.lineTo(0, -144);
    ctx.lineTo(22, -168);
    ctx.lineTo(34, -108);
    ctx.lineTo(24, -68);
    ctx.lineTo(-24, -68);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Огненно-красные глаза The World
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.ellipse(-14, -102, 8, 3.5, 0.2, 0, Math.PI * 2);
    ctx.ellipse(14, -102, 8, 3.5, -0.2, 0, Math.PI * 2);
    ctx.fill();

    // Сердце на шлеме и груди The World
    ctx.fillStyle = '#4ade80';
    ctx.beginPath();
    ctx.arc(0, -126, 6, 0, Math.PI * 2);
    ctx.arc(0, -48, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Передний план: ДИО Брандо
    ctx.save();
    ctx.translate(-22, 40);
    ctx.shadowColor = '#fbbf24';
    ctx.shadowBlur = 20;

    // Золотой пиджак ДИО с вырезом на груди
    const dioGrad = ctx.createLinearGradient(-90, -80, 90, 170);
    dioGrad.addColorStop(0, '#78350f');
    dioGrad.addColorStop(0.5, '#451a03');
    dioGrad.addColorStop(1, '#1c0a00');
    ctx.fillStyle = dioGrad;
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2.6;

    ctx.beginPath();
    ctx.moveTo(-92, -22);
    ctx.lineTo(-46, -72);
    ctx.lineTo(46, -72);
    ctx.lineTo(92, -22);
    ctx.lineTo(104, 165);
    ctx.lineTo(-104, 165);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Подтяжки и зелёные сердца ДИО
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-24, -70);
    ctx.lineTo(-18, 45);
    ctx.moveTo(24, -70);
    ctx.lineTo(18, 45);
    ctx.stroke();

    ctx.fillStyle = '#4ade80';
    ctx.beginPath();
    ctx.arc(0, -86, 7.5, 0, Math.PI * 2);
    ctx.arc(0, 56, 9, 0, Math.PI * 2);
    ctx.fill();

    // Золотые растрёпанные волосы ДИО
    ctx.fillStyle = '#f59e0b';
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-36, -104);
    ctx.lineTo(-56, -138);
    ctx.lineTo(-34, -136);
    ctx.lineTo(-28, -166);
    ctx.lineTo(-6, -146);
    ctx.lineTo(10, -170);
    ctx.lineTo(26, -144);
    ctx.lineTo(52, -154);
    ctx.lineTo(44, -118);
    ctx.lineTo(58, -102);
    ctx.lineTo(34, -92);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Лицо ДИО в профиль влево и зелёный ободок с сердцем
    ctx.fillStyle = '#92400e';
    ctx.beginPath();
    ctx.moveTo(-34, -116);
    ctx.lineTo(28, -116);
    ctx.lineTo(24, -76);
    ctx.lineTo(-14, -68);
    ctx.lineTo(-38, -86);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#4ade80';
    ctx.beginPath();
    ctx.arc(-18, -118, 6.5, 0, Math.PI * 2);
    ctx.fill();

    // Хищный красный глаз ДИО
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(-30, -102);
    ctx.lineTo(-14, -105);
    ctx.lineTo(-16, -99);
    ctx.lineTo(-28, -97);
    ctx.closePath();
    ctx.fill();

    // Поднятая рука ДИО (поза «WRYYY / ZA WARUDO»)
    ctx.fillStyle = '#78350f';
    ctx.strokeStyle = '#fbbf24';
    ctx.beginPath();
    ctx.moveTo(-52, -28);
    ctx.lineTo(-116, -68);
    ctx.lineTo(-136, -112);
    ctx.lineTo(-124, -118);
    ctx.lineTo(-98, -82);
    ctx.lineTo(-56, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
    ctx.restore();
  }

  function drawClockAndEffects(t) {
    // 1. Вращающийся золотой циферблат The World по центру
    ctx.save();
    ctx.translate(W * 0.5 + mouseX * 10, H * 0.5 + mouseY * 10);
    const dialR = Math.min(W, H) * 0.40;

    ctx.strokeStyle = 'rgba(251, 191, 36, 0.14)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, dialR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, dialR * 0.84, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + t * 0.08;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * dialR * 0.84, Math.sin(a) * dialR * 0.84);
      ctx.lineTo(Math.cos(a) * dialR, Math.sin(a) * dialR);
      ctx.stroke();
    }

    // Бегущие стрелки времени
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.22)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(t * 0.9) * dialR * 0.78, Math.sin(t * 0.9) * dialR * 0.78);
    ctx.stroke();

    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(t * 0.16) * dialR * 0.52, Math.sin(t * 0.16) * dialR * 0.52);
    ctx.stroke();
    ctx.restore();

    // 2. Постеры Джотаро (слева на 18% ширины) и ДИО (справа на 82% ширины)
    const posterScale = Math.max(0.62, Math.min(1.22, H / 640));
    const floatY = Math.sin(t * 1.6) * 7;

    drawJotaroPoster(
      ctx,
      W * 0.18 + mouseX * 22,
      H * 0.56 + floatY + mouseY * 14,
      posterScale
    );

    drawDioPoster(
      ctx,
      W * 0.82 + mouseX * 22,
      H * 0.56 - floatY + mouseY * 14,
      posterScale
    );

    // 3. Парящие символы «ゴゴゴ» (Menacing)
    ctx.save();
    ctx.font = '900 32px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    menacing.forEach((m) => {
      const mx = m.rx * W + Math.sin(t * 1.9 + m.phase) * 7 + mouseX * 28;
      const my = m.ry * H + Math.cos(t * 1.5 + m.phase) * 9 + mouseY * 20;
      const pulse = 0.45 + 0.35 * Math.sin(t * 3.0 + m.phase);
      ctx.save();
      ctx.translate(mx, my);
      ctx.rotate(Math.sin(t * 1.2 + m.phase) * 0.12 - 0.15);
      ctx.scale(m.scale, m.scale);
      ctx.shadowColor = m.isJotaro ? '#c084fc' : '#fbbf24';
      ctx.shadowBlur = 14;
      ctx.fillStyle = m.isJotaro
        ? `rgba(216, 180, 254, ${pulse})`
        : `rgba(253, 224, 71, ${pulse})`;
      ctx.fillText('ゴ', 0, 0);
      ctx.restore();
    });
    ctx.restore();
  }

  let lastTime = performance.now();
  function render(now) {
    requestAnimationFrame(render);
    const menuEl = document.getElementById('menu-overlay');
    if (menuEl && menuEl.classList.contains('hidden')) return;

    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    const t = now / 1000;

    if (!staticCache || cacheW !== W || cacheH !== H) {
      buildStaticCache();
    }

    mouseX += (targetMouseX - mouseX) * 0.08;
    mouseY += (targetMouseY - mouseY) * 0.08;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, W, H);

    if (staticCache) {
      ctx.drawImage(staticCache, 0, 0, W, H);
    }

    drawClockAndEffects(t);

    // Искры энергии
    particles.forEach((p) => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.y < -12) {
        p.y = H + 12;
        p.x = Math.random() * W;
      }
      if (p.x < -12) p.x = W + 12;
      if (p.x > W + 12) p.x = -12;

      ctx.save();
      ctx.globalAlpha = p.alpha * (0.65 + 0.35 * Math.sin(t * 4 + p.x));
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    ctx.restore();
  }

  window.addEventListener('mousemove', (e) => {
    if (W <= 0 || H <= 0) return;
    targetMouseX = (e.clientX / W - 0.5) * 2;
    targetMouseY = (e.clientY / H - 0.5) * 2;
  }, { passive: true });

  window.addEventListener('resize', resize);
  resize();
  requestAnimationFrame(render);
})();
