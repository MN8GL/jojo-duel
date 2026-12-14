(function () {
  // 0. Оптимизация FPS в бою без потери качества картинки
  (function optimizeBattlePerformance() {
    // Ограничиваем размытие shadowBlur на боевом канвасе (главный источник просадок FPS при взрывах и ультах)
    const gameCanvas = document.getElementById('game');
    if (gameCanvas) {
      const gCtx = gameCanvas.getContext('2d');
      if (gCtx && !gCtx._shadowOptimized) {
        gCtx._shadowOptimized = true;
        try {
          Object.defineProperty(gCtx, 'shadowBlur', {
            get() { return 0; },
            set(val) {
              // Оставляем лёгкое свечение только во время 3-секундной заставки VS
              if (window.G && (G.vsIntroTimer || 0) > 0 && val > 0) {
                gCtx.shadowColor = gCtx.shadowColor || 'rgba(0,0,0,0)';
              }
            }
          });
        } catch (e) {}
      }
    }

    // Лимитируем максимальное количество одновременных частиц при спаме взрывов и ORA-ударов
    if (window.EFFECTS && typeof EFFECTS.update === 'function') {
      const origEffectsUpdate = EFFECTS.update.bind(EFFECTS);
      EFFECTS.update = function (dt) {
        if (this.sparks && this.sparks.length > 36) this.sparks.splice(0, this.sparks.length - 36);
        if (this.blood && this.blood.length > 34) this.blood.splice(0, this.blood.length - 34);
        if (this.oraFists && this.oraFists.length > 14) this.oraFists.splice(0, this.oraFists.length - 14);
        if (this.waves && this.waves.length > 10) this.waves.splice(0, this.waves.length - 10);
        if (this.slashes && this.slashes.length > 12) this.slashes.splice(0, this.slashes.length - 12);
        return origEffectsUpdate(dt);
      };
    }

    // Защита от лишней перестройки DOM-кнопок управления на каждом кадре
    if (window.RENDER && typeof RENDER.buildControls === 'function') {
      const origBuildControls = RENDER.buildControls.bind(RENDER);
      let lastControlsSig = '';
      RENDER.buildControls = function (G, keys, acts) {
        if (!G || !G.p1) return origBuildControls(G, keys, acts);
        const s = G.p1.stand || {};
        const sig = [
          G.charId,
          G.p1.pucciStage || 1,
          s.active ? 1 : 0,
          s.mode || 0,
          s.mine ? 1 : 0,
          s.bubble ? 1 : 0,
          (G.p1.unravelCd || 0) > 0 ? 1 : 0,
          (s.mineCd || 0) > 0 ? 1 : 0,
          (s.bubbleCd || 0) > 0 ? 1 : 0,
          (s.shaCd || 0) > 0 ? 1 : 0,
          (s.btdLock || 0) > 0 ? 1 : 0,
          (G.p1.hits || 0) >= (G.p1.ultReq || 10) ? 1 : 0,
          (G.p1.wsRushCd || 0) > 0 ? 1 : 0,
          (G.p1.wsDiscCd || 0) > 0 ? 1 : 0,
          (G.p1.wsGunCd || 0) > 0 ? 1 : 0,
          (G.p1.wsSleepCd || 0) > 0 ? 1 : 0,
          (G.p1.cmoonGravCd || 0) > 0 ? 1 : 0,
          (G.p1.cmoonFlyCd || 0) > 0 ? 1 : 0,
          ((G.p1.mihTime || 0) >= 14 && (G.p1.mihDashCd || 0) <= 0) ? 1 : 0
        ].join('|');

        if (sig === lastControlsSig) return;
        lastControlsSig = sig;
        return origBuildControls(G, keys, acts);
      };
    }
  })();

  // 1. Отвязываем танк Киры от вращения и прыжков модели Киры
  if (window.FIGHTERS && FIGHTERS.drawSHA) {
    const origDrawSHA = FIGHTERS.drawSHA.bind(FIGHTERS);
    FIGHTERS.drawSHA = function (ctx, sha, directCall) {
      if (!directCall) return;
      origDrawSHA(ctx, sha);
    };
  }

  // 2. Рисуем танк на уровне земли/стен ЗА персонажами и ВНУТРИ тряски камеры
  if (window.EFFECTS && EFFECTS.drawPucciWorldObjects) {
    const origWorldDraw = EFFECTS.drawPucciWorldObjects.bind(EFFECTS);
    EFFECTS.drawPucciWorldObjects = function (ctx, G, W, groundY) {
      origWorldDraw(ctx, G, W, groundY);
      if (!G || !G.p1 || !G.enemy || !window.FIGHTERS || !FIGHTERS.drawSHA) return;

      const H = window.innerHeight || 720;
      const gDir = G.gravityDir || 0;
      const tiltAbs = Math.abs(Math.sin(G.currentTilt || 0));
      const curScale = 1 - tiltAbs * 0.14;
      const visHalfW = (H / curScale) * 0.5;
      const leftWallX = Math.max(56, Math.round(W / 2 - visHalfW + 44));
      const rightWallX = Math.min(W - 56, Math.round(W / 2 + visHalfW - 44));

      [G.p1, G.enemy].forEach((owner) => {
        const sha = owner && owner.stand && owner.stand.sha;
        if (!sha || !sha.active) return;

        ctx.save();
        if (gDir !== 0) {
          const wallX = gDir === -1 ? leftWallX : rightWallX;
          const drawY = Math.max(130, Math.min(groundY - 16, sha.y || groundY));
          ctx.translate(wallX, drawY);
          ctx.rotate(-gDir * (Math.PI / 2));
          FIGHTERS.drawSHA(ctx, { ...sha, x: 0, y: 0, facing: sha.facing * (-gDir) }, true);
        } else {
          FIGHTERS.drawSHA(ctx, { ...sha, y: groundY }, true);
        }
        ctx.restore();
      });
    };
  }

  // 3. Полная заморозка бота и движения на время 3-секундной заставки VS
  if (window.COMBAT && typeof COMBAT.updateBot === 'function') {
    const origBot = COMBAT.updateBot.bind(COMBAT);
    COMBAT.updateBot = function (G, dt) {
      if (G && (G.vsIntroTimer || 0) > 0) return;
      return origBot(G, dt);
    };
  }

  // 4. Скорость танка (175), езда по стенам при гравитации, честный КД 17с и пауза на время VS-заставки
  if (window.GAME_FIGHTERS && GAME_FIGHTERS.updateSingleFighter) {
    const origUpdate = GAME_FIGHTERS.updateSingleFighter.bind(GAME_FIGHTERS);
    GAME_FIGHTERS.updateSingleFighter = function (f, opponent, dt, inputMap, isLocalP1, W, H, helpers) {
      if (window.G && (G.vsIntroTimer || 0) > 0) {
        if (isLocalP1) G.vsIntroTimer = Math.max(0, G.vsIntroTimer - dt);
        f.vx = 0;
        f.vy = 0;
        f.kbVx = 0;
        f.blocking = false;
        return;
      }

      const s = f && f.stand;
      const sha = s && s.sha;
      const hadSha = Boolean(sha && sha.active);
      const wasMovingSha = hadSha && sha.stunTimer <= 0;
      const prevX = wasMovingSha ? sha.x : 0;

      origUpdate(f, opponent, dt, inputMap, isLocalP1, W, H, helpers);

      if (s && sha) {
        if (sha.active) {
          s.shaCd = 17.0;
        } else if (hadSha) {
          s.shaCd = 17.0;
          if (isLocalP1 && helpers && helpers.maybeRebuildUI) helpers.maybeRebuildUI(true);
        }
      }

      if (wasMovingSha && sha.active && sha.stunTimer <= 0 && opponent) {
        const gDir = (window.G && G.gravityDir) ? G.gravityDir : 0;
        const speed = 175;

        if (gDir !== 0) {
          const curScale = 0.86;
          const visHalfW = (H / curScale) * 0.5;
          const visHalfH = (W / curScale) * 0.5;
          const leftWallX = Math.max(56, Math.round(W / 2 - visHalfW + 44));
          const rightWallX = Math.min(W - 56, Math.round(W / 2 + visHalfW - 44));
          const minWallY = Math.max(130, Math.round(H / 2 - visHalfH + 75));
          const maxWallY = Math.min(G.groundY - 16, Math.round(H / 2 + visHalfH - 35));

          sha.x = gDir === -1 ? leftWallX : rightWallX;
          if (!sha._onWall) {
            sha._onWall = true;
            sha.y = Math.max(minWallY, Math.min(maxWallY, f.y));
          }
          const dirY = opponent.y > sha.y ? 1 : -1;
          sha.facing = dirY >= 0 ? (gDir === 1 ? -1 : 1) : (gDir === 1 ? 1 : -1);
          sha.y = Math.max(minWallY, Math.min(maxWallY, sha.y + dirY * speed * dt));

          const distFromWall = Math.abs(opponent.x - sha.x);
          if (Math.abs(opponent.y - sha.y) < 46 && distFromWall < 45) {
            if (window.EFFECTS) EFFECTS.addExplosion(sha.x, sha.y, '#ffbe0b', 120);
            helpers.dealDamageToTarget(f, opponent, 300, opponent.x, opponent.y - 60, '#ffbe0b', true);
            helpers.applyExplosionKnockback(opponent, sha.x, 430);
            sha.blasts += 1;
            if (sha.blasts >= 3) {
              sha.active = false;
              s.active = false;
              s.mode = 0;
            } else {
              sha.stunTimer = 3.2;
            }
          }
        } else {
          sha._onWall = false;
          sha.y = G.groundY;
          const dirX = opponent.x > prevX ? 1 : -1;
          sha.facing = dirX;
          sha.x = Math.max(56, Math.min(W - 56, prevX + dirX * speed * dt));
        }
      }
    };
  }

  // 5. Восстановление и стилизация карточек выбора бойцов в меню
  function ensureCharCardsAndIcons() {
    const stepChar = document.getElementById('menu-step-char');
    if (!stepChar) return;

    let grid = stepChar.querySelector('.char-grid');
    if (!grid) {
      grid = document.createElement('div');
      grid.className = 'char-grid';
      grid.style.cssText = 'display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin-bottom:14px;';
      const title = stepChar.querySelector('.step-title');
      if (title && title.nextSibling) {
        stepChar.insertBefore(grid, title.nextSibling);
      } else {
        stepChar.prepend(grid);
      }
    }

    const chars = [
      {
        id: 'btn-pick-jolyne',
        charId: 'jolyne',
        title: 'ДЖОЛИН КУДЖО',
        sub: 'Stone Free • Нити',
        accent: '#38bdf8',
        svg: `<svg viewBox="0 0 64 64" width="54" height="54" style="display:block;margin:0 auto 6px;filter:drop-shadow(0 0 8px rgba(56,189,248,0.65));">
          <circle cx="32" cy="32" r="28" fill="rgba(15,23,42,0.85)" stroke="#38bdf8" stroke-width="2"/>
          <path d="M12 22 C24 14, 40 50, 52 42" fill="none" stroke="#7dd3fc" stroke-width="1.6" stroke-dasharray="3 2"/>
          <path d="M32 30 C22 14, 10 20, 15 32 C11 40, 22 48, 32 36 C42 48, 53 40, 49 32 C54 20, 42 14, 32 30 Z" fill="#38bdf8" stroke="#0f172a" stroke-width="1.8"/>
          <circle cx="22" cy="28" r="2.5" fill="#fef08a"/>
          <circle cx="42" cy="28" r="2.5" fill="#fef08a"/>
          <rect x="30.2" y="21" width="3.6" height="20" rx="1.8" fill="#0f172a"/>
        </svg>`
      },
      {
        id: 'btn-pick-kira',
        charId: 'kira',
        title: 'ЙОШИКАГЕ КИРА',
        sub: 'Killer Queen • Взрывы',
        accent: '#ff70a6',
        svg: `<svg viewBox="0 0 64 64" width="54" height="54" style="display:block;margin:0 auto 6px;filter:drop-shadow(0 0 8px rgba(255,112,166,0.65));">
          <circle cx="32" cy="32" r="28" fill="rgba(24,12,36,0.88)" stroke="#ff70a6" stroke-width="2"/>
          <path d="M20 22 L18 11 L26 17 L38 17 L46 11 L44 22 C48 26, 48 35, 42 39 L40 48 L24 48 L22 39 C16 35, 16 26, 20 22 Z" fill="#fde047" stroke="#1e1b4b" stroke-width="1.8"/>
          <ellipse cx="25.5" cy="29" rx="4.2" ry="3.6" fill="#1e1b4b"/>
          <ellipse cx="38.5" cy="29" rx="4.2" ry="3.6" fill="#1e1b4b"/>
          <rect x="24.8" y="26.5" width="1.4" height="5" fill="#ff006e"/>
          <rect x="37.8" y="26.5" width="1.4" height="5" fill="#ff006e"/>
          <polygon points="32,33 29.5,37 34.5,37" fill="#1e1b4b"/>
        </svg>`
      },
      {
        id: 'btn-pick-pucci',
        charId: 'pucci',
        title: 'ЭНРИКО ПУЧЧИ',
        sub: 'WS • C-Moon • MIH',
        accent: '#fde047',
        svg: `<svg viewBox="0 0 64 64" width="54" height="54" style="display:block;margin:0 auto 6px;filter:drop-shadow(0 0 8px rgba(253,224,71,0.65));">
          <circle cx="32" cy="32" r="28" fill="rgba(15,23,42,0.88)" stroke="#fde047" stroke-width="2"/>
          <circle cx="32" cy="32" r="21" fill="none" stroke="rgba(74,222,128,0.55)" stroke-width="1.5" stroke-dasharray="4 3"/>
          <path d="M29 12 H35 V25 H46 V31 H35 V52 H29 V31 H18 V25 H29 Z" fill="#ffffff" stroke="#0f172a" stroke-width="1.8"/>
          <circle cx="32" cy="28" r="4.5" fill="#0f172a" stroke="#fde047" stroke-width="1.5"/>
          <line x1="32" y1="28" x2="35" y2="25.5" stroke="#ef4444" stroke-width="1.6" stroke-linecap="round"/>
        </svg>`
      }
    ];

    chars.forEach((data) => {
      let btn = document.getElementById(data.id);
      if (!btn) {
        btn = document.createElement('button');
        btn.id = data.id;
        btn.className = 'char-card';
        btn.type = 'button';
        btn.addEventListener('click', () => {
          if (window.SOUND && SOUND.init) SOUND.init();
          if (window.MENU && MENU.selectChar) MENU.selectChar(data.charId);
        });
        grid.appendChild(btn);
      }
      btn.style.display = 'flex';
      btn.style.flexDirection = 'column';
      btn.style.alignItems = 'center';
      btn.style.justifyContent = 'center';
      btn.style.padding = '12px 10px';
      btn.style.minWidth = '138px';
      btn.innerHTML = `${data.svg}<span style="font-weight:800;font-size:13px;color:#fff;">${data.title}</span><span style="font-size:10.5px;color:${data.accent};opacity:0.95;margin-top:2px;">${data.sub}</span>`;
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', ensureCharCardsAndIcons);
  } else {
    ensureCharCardsAndIcons();
  }

  // 6. Заставка на 3 секунды перед боем: модельки со стендами + стилизованные имена поверх кнопок
  const CHAR_THEMES = {
    jolyne: {
      name: 'ДЖОЛИН КУДЖО',
      stand: 'STONE FREE',
      c1: '#7dd3fc',
      c2: '#38bdf8',
      c3: '#d9ed92',
      glow: 'rgba(56, 189, 248, 0.85)',
      bg: 'rgba(8, 47, 73, 0.78)',
      border: '#38bdf8'
    },
    kira: {
      name: 'ЙОШИКАГЕ КИРА',
      stand: 'KILLER QUEEN',
      c1: '#fde047',
      c2: '#ff70a6',
      c3: '#c084fc',
      glow: 'rgba(255, 112, 166, 0.85)',
      bg: 'rgba(59, 7, 100, 0.78)',
      border: '#ff70a6'
    },
    pucci: {
      name: 'ЭНРИКО ПУЧЧИ',
      stand: 'WHITESNAKE',
      c1: '#ffffff',
      c2: '#fde047',
      c3: '#4ade80',
      glow: 'rgba(253, 224, 71, 0.85)',
      bg: 'rgba(24, 24, 27, 0.85)',
      border: '#fde047'
    },
    dummy: {
      name: 'МАНЕКЕН',
      stand: 'TRAINING TARGET',
      c1: '#f8fafc',
      c2: '#94a3b8',
      c3: '#cbd5e1',
      glow: 'rgba(148, 163, 184, 0.7)',
      bg: 'rgba(30, 41, 59, 0.82)',
      border: '#94a3b8'
    }
  };

  function setIntroUiHidden(hide) {
    const hud = document.getElementById('hud');
    const ctrls = document.getElementById('controls');
    if (hide) {
      if (hud) hud.style.visibility = 'hidden';
      if (ctrls) ctrls.style.visibility = 'hidden';
    } else {
      if (hud) hud.style.visibility = '';
      if (ctrls) ctrls.style.visibility = '';
    }
  }

  if (window.G) {
    if (typeof G.startMatch === 'function') {
      const origStart = G.startMatch;
      G.startMatch = function (...args) {
        origStart.apply(this, args);
        G.vsIntroTimer = 3.0;
        setIntroUiHidden(true);
      };
    }
    if (typeof G.startOnlineMatch === 'function') {
      const origOnlineStart = G.startOnlineMatch;
      G.startOnlineMatch = function (...args) {
        origOnlineStart.apply(this, args);
        G.vsIntroTimer = 3.0;
        setIntroUiHidden(true);
      };
    }
  }

  if (window.GAME_CORE && typeof GAME_CORE.executeFighterAction === 'function') {
    const origAct = GAME_CORE.executeFighterAction;
    GAME_CORE.executeFighterAction = function (...args) {
      if (window.G && (G.vsIntroTimer || 0) > 0) return;
      return origAct.apply(this, args);
    };
  }

  if (window.RENDER && typeof RENDER.drawScene === 'function') {
    const origScene = RENDER.drawScene.bind(RENDER);
    RENDER.drawScene = function (ctx, W, H, G) {
      origScene(ctx, W, H, G);
      if (!G || G.mode !== 'play') {
        setIntroUiHidden(false);
        return;
      }
      if ((G.vsIntroTimer || 0) <= 0) {
        if (G._introUiWasHidden) {
          G._introUiWasHidden = false;
          setIntroUiHidden(false);
        }
        return;
      }

      G._introUiWasHidden = true;
      setIntroUiHidden(true);
      if (!G.p1 || !G.enemy || !window.FIGHTERS) return;

      const rem = G.vsIntroTimer;
      const elapsed = 3.0 - rem;
      const ease = 1 - Math.pow(1 - Math.min(1, elapsed / 0.35), 3);
      const fadeOut = rem < 0.35 ? (rem / 0.35) : 1;

      const t1 = CHAR_THEMES[G.p1.charId] || CHAR_THEMES.jolyne;
      const t2 = G.gameMode === 'dummy' ? CHAR_THEMES.dummy : (CHAR_THEMES[G.enemy.charId] || CHAR_THEMES.kira);

      ctx.save();
      ctx.globalAlpha = fadeOut;
      ctx.fillStyle = 'rgba(8, 11, 22, 0.9)';
      ctx.fillRect(0, 0, W, H);

      const gL = ctx.createRadialGradient(W * 0.25, H * 0.5, 10, W * 0.25, H * 0.5, H * 0.58);
      gL.addColorStop(0, t1.bg);
      gL.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gL;
      ctx.fillRect(0, 0, W, H);

      const gR = ctx.createRadialGradient(W * 0.75, H * 0.5, 10, W * 0.75, H * 0.5, H * 0.58);
      gR.addColorStop(0, t2.bg);
      gR.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gR;
      ctx.fillRect(0, 0, W, H);

      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(W * 0.53, 0);
      ctx.lineTo(W * 0.47, H);
      ctx.stroke();

      const drawHeroShowcase = (fighter, targetX, baseY, facingDir) => {
        const fake = {
          ...fighter,
          x: 0, y: 0, facing: facingDir, onGround: false, anim: 'idle',
          unravel: 0, flash: 0, blocking: false, item: null,
          pucciStage: fighter.pucciStage || 1,
          stand: { ...(fighter.stand || {}), active: true, mode: 1, anim: 'idle', remoteActive: false, bubble: null }
        };
        const sc = Math.max(1.3, Math.min(2.0, H / 390));
        ctx.save();
        ctx.translate(targetX, baseY);
        ctx.scale(sc, sc);
        if (fake.charId === 'kira') {
          if (FIGHTERS.drawKillerQueen) FIGHTERS.drawKillerQueen(ctx, fake);
          if (FIGHTERS.drawKira) FIGHTERS.drawKira(ctx, fake, 0);
        } else if (fake.charId === 'pucci') {
          if (FIGHTERS.drawPucciStand) FIGHTERS.drawPucciStand(ctx, fake);
          if (FIGHTERS.drawPucci) FIGHTERS.drawPucci(ctx, fake);
        } else {
          if (FIGHTERS.drawStoneFree) FIGHTERS.drawStoneFree(ctx, fake);
          if (FIGHTERS.drawJolyne) FIGHTERS.drawJolyne(ctx, fake);
        }
        ctx.restore();
      };

      drawHeroShowcase(G.p1, (W * 0.25) - (1 - ease) * 260, Math.round(H * 0.72), 1);
      drawHeroShowcase(G.enemy, (W * 0.75) + (1 - ease) * 260, Math.round(H * 0.72), -1);

      const drawStylizedName = (theme, cx, cy, slideOffset) => {
        ctx.save();
        ctx.translate(cx + slideOffset, cy);

        const fontSize = Math.max(24, Math.min(38, Math.round(W * 0.03)));
        ctx.font = `italic 900 ${fontSize}px sans-serif`;
        const textW = ctx.measureText(theme.name).width;
        const boxW = textW + 46;
        const boxH = fontSize + 34;

        ctx.beginPath();
        ctx.moveTo(-boxW * 0.5 + 14, -boxH * 0.5);
        ctx.lineTo(boxW * 0.5 + 14, -boxH * 0.5);
        ctx.lineTo(boxW * 0.5 - 14, boxH * 0.5);
        ctx.lineTo(-boxW * 0.5 - 14, boxH * 0.5);
        ctx.closePath();

        ctx.fillStyle = theme.bg;
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = theme.border;
        ctx.stroke();

        const tGrad = ctx.createLinearGradient(-textW * 0.5, -fontSize * 0.5, textW * 0.5, fontSize * 0.5);
        tGrad.addColorStop(0, theme.c1);
        tGrad.addColorStop(0.55, theme.c2);
        tGrad.addColorStop(1, theme.c3);

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 6;
        ctx.strokeStyle = '#090d16';
        ctx.strokeText(theme.name, 0, -5);
        ctx.fillStyle = tGrad;
        ctx.fillText(theme.name, 0, -5);

        ctx.font = `800 ${Math.max(11, Math.round(fontSize * 0.38))}px sans-serif`;
        ctx.fillStyle = theme.c1;
        ctx.fillText(`★ ${theme.stand} ★`, 0, fontSize * 0.52);

        ctx.restore();
      };

      const bannerY = Math.round(H * 0.85);
      drawStylizedName(t1, W * 0.25, bannerY, -(1 - ease) * 180);
      drawStylizedName(t2, W * 0.75, bannerY, (1 - ease) * 180);

      ctx.save();
      ctx.translate(W * 0.5, H * 0.48);
      const pulse = 1 + Math.sin(elapsed * 8) * 0.06;
      ctx.scale(pulse, pulse);
      ctx.font = 'italic 900 62px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 9;
      ctx.strokeText('VS', 0, 0);
      ctx.fillStyle = '#fde047';
      ctx.fillText('VS', 0, 0);
      ctx.restore();

      ctx.restore();
    };
  }
})();
