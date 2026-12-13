(function () {
  function initLobbyArt() {
    const sel = document.getElementById('select-screen');
    if (!sel) return;

    let canvas = document.getElementById('lobby-bg-canvas');
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.id = 'lobby-bg-canvas';
      Object.assign(canvas.style, {
        position: 'absolute',
        inset: '0',
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: '0',
        opacity: '0.88'
      });
      sel.style.position = 'fixed';
      sel.insertBefore(canvas, sel.firstChild);
    }

    const ctx = canvas.getContext('2d');
    let W = window.innerWidth;
    let H = window.innerHeight;

    function resize() {
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = W;
      canvas.height = H;
    }
    window.addEventListener('resize', resize);
    resize();

    const particles = Array.from({ length: 24 }, (_, i) => ({
      x: Math.random() * W,
      y: Math.random() * H,
      vy: 14 + Math.random() * 22,
      size: 14 + Math.random() * 14,
      side: i % 2 === 0 ? 'jotaro' : 'dio',
      alpha: 0.15 + Math.random() * 0.35
    }));

    function drawStarPlatinum(ctx, t) {
      ctx.save();
      const hover = Math.sin(t * 2.2) * 8;
      ctx.translate(-55, -25 + hover);
      ctx.globalAlpha = 0.48;
      ctx.shadowColor = '#a855f7';
      ctx.shadowBlur = 24;

      // Мощный торс стенда
      const grad = ctx.createLinearGradient(-45, -180, 45, 20);
      grad.addColorStop(0, '#c084fc');
      grad.addColorStop(0.5, '#7e22ce');
      grad.addColorStop(1, '#3b0764');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-48, -155);
      ctx.lineTo(48, -155);
      ctx.lineTo(30, -35);
      ctx.lineTo(-30, -35);
      ctx.closePath();
      ctx.fill();

      // Наплечники с золотой окантовкой
      ctx.fillStyle = '#581c87';
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(-52, -148, 22, 0, Math.PI * 2);
      ctx.arc(52, -148, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Шарф
      ctx.fillStyle = '#9333ea';
      ctx.beginPath();
      ctx.ellipse(0, -162, 34, 12, 0, 0, Math.PI * 2);
      ctx.fill();

      // Голова и длинные развевающиеся волосы
      ctx.fillStyle = '#1e1b4b';
      for (let i = -3; i <= 3; i++) {
        ctx.beginPath();
        ctx.moveTo(i * 7, -210);
        ctx.lineTo(i * 13 - 18 + Math.sin(t * 4 + i) * 5, -255 - Math.abs(i) * 4);
        ctx.lineTo(i * 9 + 6, -205);
        ctx.fill();
      }

      ctx.fillStyle = '#a855f7';
      ctx.beginPath();
      ctx.arc(0, -190, 21, 0, Math.PI * 2);
      ctx.fill();

      // Золотая повязка и светящиеся глаза
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(-20, -200, 40, 6);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(3, -193, 9, 4);
      ctx.fillRect(-11, -193, 9, 4);

      // Мускулистая рука вперёд
      ctx.fillStyle = '#9333ea';
      ctx.beginPath();
      ctx.roundRect(36, -145, 58, 24, 10);
      ctx.fill();
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(82, -143, 8, 20);

      ctx.restore();
    }

    function drawJotaro(ctx, x, y, scale, t) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);

      drawStarPlatinum(ctx, t);

      // Аура Джотаро
      const aura = ctx.createRadialGradient(0, -120, 20, 0, -120, 175);
      aura.addColorStop(0, 'rgba(139, 92, 246, 0.26)');
      aura.addColorStop(0.6, 'rgba(56, 189, 248, 0.1)');
      aura.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = aura;
      ctx.fillRect(-180, -300, 360, 340);

      // Длинный чёрный плащ (гакуран)
      const coatGrad = ctx.createLinearGradient(-45, -165, 55, 20);
      coatGrad.addColorStop(0, '#1e293b');
      coatGrad.addColorStop(0.5, '#0f172a');
      coatGrad.addColorStop(1, '#020617');
      ctx.fillStyle = coatGrad;
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;

      const coatSway = Math.sin(t * 2.5) * 8;
      ctx.beginPath();
      ctx.moveTo(-36, -155);
      ctx.lineTo(36, -155);
      ctx.lineTo(56 + coatSway, 25);
      ctx.lineTo(-48 + coatSway * 0.7, 25);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Бордовая рубашка внутри и два ремня с неоновыми треугольниками
      ctx.fillStyle = '#7f1d1d';
      ctx.beginPath();
      ctx.moveTo(-14, -155);
      ctx.lineTo(14, -155);
      ctx.lineTo(18, -50);
      ctx.lineTo(-18, -50);
      ctx.closePath();
      ctx.fill();

      // Двойной пояс
      ctx.fillStyle = '#090d16';
      ctx.fillRect(-24, -76, 48, 9);
      ctx.fillRect(-24, -64, 48, 9);
      ctx.fillStyle = '#4ade80';
      ctx.fillRect(-16, -74, 8, 5);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(4, -62, 8, 5);

      // Высокий воротник и массивная золотая цепь
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#475569';
      ctx.beginPath();
      ctx.moveTo(-24, -155);
      ctx.lineTo(-28, -176);
      ctx.lineTo(-10, -168);
      ctx.moveTo(24, -155);
      ctx.lineTo(28, -176);
      ctx.lineTo(10, -168);
      ctx.stroke();

      ctx.strokeStyle = '#fbbf24';
      ctx.shadowColor = '#f59e0b';
      ctx.shadowBlur = 8;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(14, -162);
      ctx.quadraticCurveTo(32, -142, 18, -118);
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Руки: левая в кармане, правая указывает вперёд (фирменная поза)
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-46, -150, 18, 68, 8);
      ctx.fill();
      ctx.stroke();

      // Правая рука вперёд
      ctx.beginPath();
      ctx.roundRect(26, -148, 58, 19, 8);
      ctx.fill();
      ctx.stroke();

      // Кисть с указательным пальцем
      ctx.fillStyle = '#e2b48a';
      ctx.beginPath();
      ctx.arc(86, -138, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(88, -142, 14, 4.5);

      // Голова и суровое лицо JoJo
      ctx.fillStyle = '#e2b48a';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -188, 19, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Штрихи на скулах
      ctx.strokeStyle = 'rgba(69, 39, 25, 0.65)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(4, -184); ctx.lineTo(9, -179);
      ctx.moveTo(-6, -184); ctx.lineTo(-3, -179);
      ctx.stroke();

      // Глаза из-под тени козырька
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(5, -191, 7, 3.5);
      ctx.fillStyle = '#14b8a6';
      ctx.fillRect(8, -191, 3.5, 3.5);
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(4, -194); ctx.lineTo(13, -192);
      ctx.stroke();

      // Фирменная фуражка, сливающаяся с волосами
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(-2, -195, 20, Math.PI * 0.9, Math.PI * 2.05);
      ctx.lineTo(25, -193);
      ctx.lineTo(-22, -190);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Золотой значок ладони и пластина на фуражке
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(10, -203, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(-2, -206, 8, 5);

      ctx.restore();
    }

    function drawTheWorld(ctx, t) {
      ctx.save();
      const hover = Math.cos(t * 2.2) * 8;
      ctx.translate(58, -28 + hover);
      ctx.globalAlpha = 0.5;
      ctx.shadowColor = '#facc15';
      ctx.shadowBlur = 26;

      // Мощный золотой торс The World
      const grad = ctx.createLinearGradient(-46, -175, 46, 15);
      grad.addColorStop(0, '#fef08a');
      grad.addColorStop(0.5, '#eab308');
      grad.addColorStop(1, '#a16207');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-48, -155);
      ctx.lineTo(48, -155);
      ctx.lineTo(28, -35);
      ctx.lineTo(-28, -35);
      ctx.closePath();
      ctx.fill();

      // Баллоны за спиной
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(-22, -175, 12, 55);
      ctx.fillRect(10, -175, 12, 55);

      // Зелёные сердца на коленях и поясе
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.arc(0, -45, 8, 0, Math.PI * 2);
      ctx.fill();

      // Шлем-фараон The World
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(-22, -180);
      ctx.lineTo(-14, -222);
      ctx.lineTo(14, -222);
      ctx.lineTo(22, -180);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-13, -195, 9, 4);
      ctx.fillRect(4, -195, 9, 4);

      ctx.restore();
    }

    function drawDio(ctx, x, y, scale, t) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale, scale);

      drawTheWorld(ctx, t);

      // Золотая аура ДИО
      const aura = ctx.createRadialGradient(0, -120, 20, 0, -120, 180);
      aura.addColorStop(0, 'rgba(250, 204, 21, 0.28)');
      aura.addColorStop(0.6, 'rgba(234, 88, 12, 0.12)');
      aura.addColorStop(1, 'rgba(15, 23, 42, 0)');
      ctx.fillStyle = aura;
      ctx.fillRect(-180, -300, 360, 340);

      // Жёлтый жилет и открытый мускулистый торс
      const vestGrad = ctx.createLinearGradient(-40, -160, 40, -20);
      vestGrad.addColorStop(0, '#fde047');
      vestGrad.addColorStop(0.6, '#eab308');
      vestGrad.addColorStop(1, '#ca8a04');

      // Чёрная водолазка под жилетом
      ctx.fillStyle = '#18181b';
      ctx.beginPath();
      ctx.roundRect(-24, -155, 48, 95, 6);
      ctx.fill();

      // Жёлтый пиджак-жилет
      ctx.fillStyle = vestGrad;
      ctx.strokeStyle = '#422006';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-36, -156);
      ctx.lineTo(-14, -156);
      ctx.lineTo(-10, -60);
      ctx.lineTo(-42, 15);
      ctx.lineTo(-22, 15);
      ctx.moveTo(36, -156);
      ctx.lineTo(14, -156);
      ctx.lineTo(10, -60);
      ctx.lineTo(42, 15);
      ctx.lineTo(22, 15);
      ctx.fill();
      ctx.stroke();

      // Подтяжки и зелёные сердечки на поясе
      ctx.strokeStyle = '#16a34a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-12, -154); ctx.lineTo(-12, -62);
      ctx.moveTo(12, -154); ctx.lineTo(12, -62);
      ctx.stroke();

      ctx.fillStyle = '#22c55e';
      ctx.strokeStyle = '#052e16';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, -62, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Руки: драматическая поза WRYYY / ухмылка
      ctx.fillStyle = '#f3c69f';
      ctx.strokeStyle = '#422006';
      ctx.lineWidth = 2;
      // Левая рука поднята к лицу/вперёд
      ctx.beginPath();
      ctx.roundRect(-72, -152, 46, 17, 8);
      ctx.fill();
      ctx.stroke();

      // Зелёный браслет
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(-66, -153, 8, 19);

      // Правая рука отведена в сторону
      ctx.fillStyle = '#f3c69f';
      ctx.beginPath();
      ctx.roundRect(28, -145, 44, 17, 8);
      ctx.fill();
      ctx.stroke();

      // Голова ДИО с ухмылкой
      ctx.fillStyle = '#f3c69f';
      ctx.strokeStyle = '#422006';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -188, 19, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Растрёпанные золотые волосы ДИО
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#713f12';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-22, -186);
      ctx.lineTo(-30, -206);
      ctx.lineTo(-16, -202);
      ctx.lineTo(-14, -220);
      ctx.lineTo(-2, -208);
      ctx.lineTo(8, -222);
      ctx.lineTo(15, -205);
      ctx.lineTo(28, -210);
      ctx.lineTo(22, -188);
      ctx.lineTo(10, -196);
      ctx.lineTo(-10, -196);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Зелёная повязка с сердечком на лбу
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(-18, -199, 36, 5);
      ctx.beginPath();
      ctx.arc(0, -197, 5, 0, Math.PI * 2);
      ctx.fill();

      // Красные вампирские глаза и злодейская ухмылка
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-12, -191, 7, 3.5);
      ctx.fillRect(3, -191, 7, 3.5);

      ctx.strokeStyle = '#450a0a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(-2, -180, 8, 0.15, Math.PI - 0.15);
      ctx.stroke();

      ctx.restore();
    }

    function render() {
      if (window.G && window.G.mode === 'play') {
        requestAnimationFrame(render);
        return;
      }

      ctx.clearRect(0, 0, W, H);
      const t = performance.now() * 0.001;

      // Парящие символы ゴゴゴ
      ctx.save();
      ctx.font = '900 18px sans-serif';
      for (const p of particles) {
        p.y -= p.vy * 0.016;
        if (p.y < -30) {
          p.y = H + 20;
          p.x = p.side === 'jotaro' ? Math.random() * (W * 0.35) : W - Math.random() * (W * 0.35);
        }
        ctx.fillStyle = p.side === 'jotaro' ? `rgba(168, 85, 247, ${p.alpha})` : `rgba(250, 204, 21, ${p.alpha})`;
        ctx.fillText('ゴゴゴ', p.x + Math.sin(t * 2 + p.y * 0.03) * 6, p.y);
      }
      ctx.restore();

      const scale = Math.max(0.85, Math.min(1.45, H / 620));
      const leftX = Math.max(135, W * 0.15);
      const rightX = Math.min(W - 135, W * 0.85);
      const baseY = H - 15;

      drawJotaro(ctx, leftX, baseY, scale, t);
      drawDio(ctx, rightX, baseY, scale, t);

      requestAnimationFrame(render);
    }

    requestAnimationFrame(render);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initLobbyArt);
  } else {
    initLobbyArt();
  }
})();
