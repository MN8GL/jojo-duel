window.RENDER = {
  _tintCanvas: null,

  getTintBuffer() {
    if (!this._tintCanvas) {
      this._tintCanvas = document.createElement('canvas');
      this._tintCanvas.width = 260;
      this._tintCanvas.height = 260;
    }
    return this._tintCanvas;
  },

  buildControls(G, keys, acts) {
    const lp = document.getElementById('left-pad');
    const rp = document.getElementById('right-pad');
    if (!lp || !rp || !G.p1) return;
    const { p1, charId } = G, s = p1.stand;
    const bubbleMode = charId === 'kira' && s.bubble;

    lp.innerHTML = bubbleMode
      ? `<button class="btn" data-k="ArrowUp">▲ ВВЕРХ</button><button class="btn" data-k="ArrowDown">▼ ВНИЗ</button>`
      : `<button class="btn" data-k="ArrowLeft">◀</button><button class="btn" data-k="ArrowRight">▶</button><button class="btn" data-act="jump">▲ ПРЫЖ</button><button class="btn" data-k="ArrowDown">🛡 БЛОК</button>`;

    let rightHtml = `<button class="btn" data-act="punch">${bubbleMode ? '💥 БАХ' : '👊 РУКА'}</button><button class="btn" data-act="kick">🦵 НОГА</button><button class="btn" data-act="item">📦 ВЕЩЬ</button>`;

    if (charId === 'jolyne') {
      rightHtml += `<button class="btn stand ${s.active ? 'stand-on' : ''}" data-act="st1">${s.active ? '✖ ОТЗОВ' : '★ СТЕНД'}</button><button class="btn" data-act="sp1" ${!s.active ? 'disabled' : ''}>~ ДУШИТЬ</button><button class="btn" data-act="sp2" ${p1.unravelCd > 0 ? 'disabled' : ''}>🌀 НИТИ</button><button class="btn ${p1.hits >= p1.ultReq ? 'ult-ready' : ''}" data-act="ult" ${p1.hits < p1.ultReq ? 'disabled' : ''}>⚡ УЛЬТА</button>`;
    } else if (charId === 'kira') {
      const m1 = s.active && s.mode === 1, m2 = s.active && s.mode === 2;
      rightHtml += `<button class="btn kira-m ${m1 ? 'stand-on' : ''}" data-act="st1" ${m2 || s.btdLock > 0 ? 'disabled' : ''}>${m1 ? '✖ ОТЗОВ' : '🐱 РЕЖ 1'}</button><button class="btn ${s.mine ? 'detonate' : ''}" data-act="sp1" ${!m1 || (!s.mine && s.mineCd > 0) ? 'disabled' : ''}>${s.mine ? '💥 ВЗРЫВ' : '💣 МИНА'}</button><button class="btn" data-act="sp2" ${!m1 || s.bubbleCd > 0 || s.bubble ? 'disabled' : ''}>O ПУЗЫРЬ</button><button class="btn kira-m ${m2 ? 'stand-on' : ''}" data-act="st2" ${m1 || s.shaCd > 0 || s.btdLock > 0 ? 'disabled' : ''}>${m2 ? '✖ ОТЗОВ' : '💣 ТАНК'}</button><button class="btn ${p1.hits >= p1.ultReq ? 'ult-ready' : ''}" data-act="ult" ${p1.hits < p1.ultReq ? 'disabled' : ''}>⏳ BTD</button>`;
    } else {
      const st = p1.pucciStage || 1;
      if (st === 1) {
        rightHtml += `<button class="btn stand ${s.active ? 'stand-on' : ''}" data-act="st1">${s.active ? '✖ ОТЗОВ' : '✝ WS'}</button>`;
        rightHtml += `<button class="btn" data-act="st2" ${!s.active || (p1.wsRushCd || 0) > 0 ? 'disabled' : ''}>⚡ ПОДЛЁТ</button>`;
        rightHtml += `<button class="btn" data-act="sp1" ${!s.active || (p1.wsDiscCd || 0) > 0 ? 'disabled' : ''}>💿 ДИСК</button>`;
        rightHtml += `<button class="btn" data-act="sp2" ${!s.active || (p1.wsGunCd || 0) > 0 ? 'disabled' : ''}>🔫 ОГОНЬ</button>`;
        rightHtml += `<button class="btn ${p1.hits >= p1.ultReq && (p1.wsSleepCd || 0) <= 0 ? 'ult-ready' : ''}" data-act="ult" ${p1.hits < p1.ultReq || (p1.wsSleepCd || 0) > 0 ? 'disabled' : ''}>💤 СОН</button>`;
      } else if (st === 2) {
        rightHtml += `<button class="btn stand ${s.active ? 'stand-on' : ''}" data-act="st1">${s.active ? '✖ ОТЗОВ' : '🌑 C-MOON'}</button>`;
        rightHtml += `<button class="btn" data-act="sp1" ${!s.active || (p1.cmoonGravCd || 0) > 0 ? 'disabled' : ''}>🌀 ГРАВИ</button>`;
        rightHtml += `<button class="btn" data-act="sp2" ${!s.active || (p1.cmoonFlyCd || 0) > 0 ? 'disabled' : ''}>🕊 ПОЛЁТ</button>`;
        rightHtml += `<button class="btn ${p1.hits >= p1.ultReq ? 'ult-ready' : ''}" data-act="ult" ${p1.hits < p1.ultReq ? 'disabled' : ''}>💥 УДАР</button>`;
      } else {
        const canDash = (p1.mihTime || 0) >= 14 && (p1.mihDashCd || 0) <= 0;
        rightHtml += `<button class="btn ${canDash ? 'ult-ready' : ''}" data-act="sp1" ${!canDash ? 'disabled' : ''}>➡ ГОРИЗ [U]</button>`;
        rightHtml += `<button class="btn ${canDash ? 'ult-ready' : ''}" data-act="sp2" ${!canDash ? 'disabled' : ''}>⬆ ВЕРТ [I]</button>`;
        rightHtml += `<button class="btn ${canDash ? 'ult-ready' : ''}" data-act="st2" ${!canDash ? 'disabled' : ''}>↗ ДИАГ [X]</button>`;
      }
    }
    rp.innerHTML = rightHtml;

    document.querySelectorAll('#controls .btn').forEach(btn => {
      const k = btn.dataset.k, act = btn.dataset.act;
      const down = e => {
        e.preventDefault(); btn.classList.add('pressed');
        if (k) keys[k] = true;
        if (act && acts[act]) acts[act]();
      };
      const up = e => { e.preventDefault(); btn.classList.remove('pressed'); if (k) keys[k] = false; };
      btn.addEventListener('pointerdown', down); btn.addEventListener('pointerup', up); btn.addEventListener('pointerleave', up);
    });
  },

  drawScene(ctx, W, H, G) {
    ctx.clearRect(0, 0, W, H);
    if (G.mode !== 'play') return;
    const { p1, enemy, groundY } = G;
    if (!p1 || !enemy) return;
    ctx.save();
    if (window.EFFECTS) EFFECTS.applyCamera(ctx);

    const targetTilt = (G.gravityDir || 0) * (Math.PI / 2);
    G.currentTilt = (G.currentTilt || 0) + (targetTilt - (G.currentTilt || 0)) * 0.16;
    const tiltAbs = Math.abs(Math.sin(G.currentTilt));
    const curScale = 1 - tiltAbs * 0.14;

    if (Math.abs(G.currentTilt) > 0.005) {
      ctx.translate(W / 2, H / 2);
      ctx.rotate(G.currentTilt);
      ctx.scale(curScale, curScale);
      ctx.translate(-W / 2, -H / 2);
    }

    if (window.BACKGROUNDS) {
      BACKGROUNDS.draw(ctx, W, H, G);
    } else {
      const g = ctx.createLinearGradient(0, 0, 0, groundY);
      g.addColorStop(0, '#131829'); g.addColorStop(1, '#232c47');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, groundY);
      ctx.fillStyle = '#1b2030';
      ctx.fillRect(0, groundY, W, H - groundY);
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, groundY); ctx.lineTo(W, groundY); ctx.stroke();
    }

    if (tiltAbs > 0.05) {
      const visHalfW = (H / curScale) * 0.5;
      const visHalfH = (W / curScale) * 0.5;
      const leftWallX = Math.max(56, Math.round(W / 2 - visHalfW + 44));
      const rightWallX = Math.min(W - 56, Math.round(W / 2 + visHalfW - 44));
      const wallTopY = Math.round(H / 2 - visHalfH - 80);
      const wallBotY = Math.round(H / 2 + visHalfH + 80);

      ctx.save();
      ctx.globalAlpha = Math.min(1, tiltAbs * 1.4);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(leftWallX - 320, wallTopY, 320, wallBotY - wallTopY);
      ctx.fillRect(rightWallX, wallTopY, 320, wallBotY - wallTopY);

      ctx.strokeStyle = (G.gravityDir || 0) !== 0 ? '#4ade80' : '#38bdf8';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(leftWallX, wallTopY);
      ctx.lineTo(leftWallX, wallBotY);
      ctx.moveTo(rightWallX, wallTopY);
      ctx.lineTo(rightWallX, wallBotY);
      ctx.stroke();
      ctx.restore();
    }

    if (window.EFFECTS && EFFECTS.drawPucciWorldObjects) {
      EFFECTS.drawPucciWorldObjects(ctx, G, W, groundY);
    }

    if (G.droppedDisc) {
      ctx.save();
      ctx.translate(G.droppedDisc.x, groundY - 8 + Math.sin(Date.now() * 0.01) * 3);
      ctx.fillStyle = '#e2e8f0';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath(); ctx.arc(0, 0, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    for (const it of G.items) if (!it.taken) { ctx.fillStyle = it.type === 'brick' ? '#bc4749' : '#adb5bd'; ctx.fillRect(it.x - 12, it.y, 24, 12); }
    if (p1.stand.mine) { ctx.fillStyle = '#ffbe0b'; ctx.beginPath(); ctx.arc(p1.stand.mine.x, groundY - 3, 8, Math.PI, 0); ctx.fill(); }
    if (enemy.stand.mine) { ctx.fillStyle = '#ff006e'; ctx.beginPath(); ctx.arc(enemy.stand.mine.x, groundY - 3, 8, Math.PI, 0); ctx.fill(); }

    const renderFighterModel = (targetCtx, fighter, liftVal) => {
      if (fighter.charId === 'kira') {
        FIGHTERS.drawKira(targetCtx, fighter, liftVal);
        FIGHTERS.drawKillerQueen(targetCtx, fighter);
        FIGHTERS.drawSHA(targetCtx, fighter.stand.sha);
      } else if (fighter.charId === 'pucci') {
        if (FIGHTERS.drawPucci) {
          FIGHTERS.drawPucci(targetCtx, fighter);
          FIGHTERS.drawPucciStand(targetCtx, fighter);
        }
      } else {
        FIGHTERS.drawJolyne(targetCtx, fighter);
        FIGHTERS.drawStoneFree(targetCtx, fighter);
      }
    };

    const drawFighterWithKo = (fighter, liftVal) => {
      ctx.save();
      const isInverted = (fighter.cmoonInvertTimer || 0) > 0;
      const isSleepingInGoo = (fighter.wsSleepTimer || 0) > 0;

      if (fighter.hp <= 0) {
        ctx.save();
        const poolGrad = ctx.createRadialGradient(fighter.x, groundY + 1, 4, fighter.x, groundY + 1, 58);
        poolGrad.addColorStop(0, 'rgba(120, 0, 0, 0.92)');
        poolGrad.addColorStop(0.65, 'rgba(193, 18, 31, 0.78)');
        poolGrad.addColorStop(1, 'rgba(193, 18, 31, 0)');
        ctx.fillStyle = poolGrad;
        ctx.beginPath();
        ctx.ellipse(fighter.x + fighter.facing * 12, groundY + 1, 58, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.translate(fighter.x, groundY - 12);
        ctx.rotate(-fighter.facing * (Math.PI / 2));
        ctx.translate(-fighter.x, -fighter.y);
      } else if (fighter.suspended > 0) {
        const gDir = G.gravityDir || 0;
        const maxSusp = fighter.suspendedMax || 3.1;
        const elapsed = Math.max(0, maxSusp - fighter.suspended);
        const rawT = Math.min(1, elapsed / 0.45);
        const liftEase = 1 - Math.pow(1 - rawT, 3);
        const flipAngle = liftEase * Math.PI;
        const struggleWobble = rawT < 1 ? Math.sin(elapsed * 32) * (1 - rawT) * 7 : Math.sin(Date.now() * 0.008) * 1.5;

        if (gDir !== 0) {
          const startCenterX = fighter.x - gDir * 65;
          const endCenterX = fighter.x - gDir * 120;
          const cx = startCenterX + (endCenterX - startCenterX) * liftEase;
          const cy = fighter.y + struggleWobble;
          ctx.translate(cx, cy);
          ctx.rotate(-gDir * (Math.PI / 2) + flipAngle);
          ctx.translate(-fighter.x, -(fighter.y - 65));
        } else {
          const startCenterY = fighter.y - 65;
          const endCenterY = groundY - 120;
          const cy = startCenterY + (endCenterY - startCenterY) * liftEase;
          ctx.translate(fighter.x + struggleWobble, cy);
          ctx.rotate(flipAngle);
          ctx.translate(-fighter.x, -(fighter.y - 65));
        }
      } else {
        const isMih = fighter.charId === 'pucci' && (fighter.pucciStage || 1) === 3;
        if ((G.gravityDir || 0) !== 0 && !fighter.cmoonFlying && !isMih) {
          ctx.translate(fighter.x, fighter.y);
          ctx.rotate(-G.gravityDir * (Math.PI / 2));
          ctx.translate(-fighter.x, -fighter.y);
        }

        // Судорожное дёрганье и сгибание при удушье нитями Джолин
        if (fighter.choke > 0) {
          const tChoke = Date.now() * 0.036;
          const resist = 1 + (fighter.chokeBonusTotal || 0) * 1.3;
          const thrashX = Math.sin(tChoke * 1.35) * 4.5 * resist;
          const crouchY = 7 + Math.abs(Math.sin(tChoke * 0.9)) * 4.5;
          const bendAng = fighter.facing * (0.16 + Math.sin(tChoke * 1.15) * 0.11 * resist);
          ctx.translate(fighter.x + thrashX, fighter.y + crouchY);
          ctx.rotate(bendAng);
          ctx.scale(1 + Math.sin(tChoke * 2) * 0.03, 0.93);
          ctx.translate(-fighter.x, -fighter.y);
        }

        if (isInverted) {
          const tPulse = Date.now() * 0.025;
          const scalePulse = 1 + Math.sin(tPulse) * 0.04;
          ctx.translate(fighter.x + (Math.random() - 0.5) * 6, fighter.y);
          ctx.scale(scalePulse, 1 - (scalePulse - 1) * 0.6);
          ctx.translate(-fighter.x, -fighter.y);
        }

        if (isSleepingInGoo) {
          ctx.beginPath();
          ctx.rect(fighter.x - 140, fighter.y - 240, 280, 242);
          ctx.clip();

          const tGoo = Date.now() * 0.008;
          const sink = Math.min(1, (5.0 - fighter.wsSleepTimer) / 1.2) * 18;
          ctx.translate(fighter.x, fighter.y + sink);
          ctx.rotate(Math.sin(tGoo) * 0.14);
          ctx.translate(-fighter.x, -fighter.y);
        }
      }

      if (isInverted && fighter.hp > 0) {
        const buf = this.getTintBuffer();
        const bctx = buf.getContext('2d');
        bctx.clearRect(0, 0, buf.width, buf.height);
        bctx.save();
        bctx.translate(130 - fighter.x, 220 - fighter.y);
        renderFighterModel(bctx, fighter, liftVal);
        bctx.restore();

        bctx.save();
        bctx.globalCompositeOperation = 'source-atop';
        const meatGrad = bctx.createLinearGradient(0, 50, 0, 220);
        meatGrad.addColorStop(0, 'rgba(220, 38, 38, 0.78)');
        meatGrad.addColorStop(0.5, 'rgba(185, 28, 28, 0.85)');
        meatGrad.addColorStop(1, 'rgba(127, 29, 29, 0.88)');
        bctx.fillStyle = meatGrad;
        bctx.fillRect(0, 0, buf.width, buf.height);
        bctx.restore();

        ctx.drawImage(buf, fighter.x - 130, fighter.y - 220);
      } else {
        renderFighterModel(ctx, fighter, liftVal);
      }
      ctx.restore();

      if (window.EFFECTS && EFFECTS.drawPucciDebuffs) {
        ctx.save();
        if ((G.gravityDir || 0) !== 0 && !fighter.cmoonFlying) {
          ctx.translate(fighter.x, fighter.y);
          ctx.rotate(-G.gravityDir * (Math.PI / 2));
          ctx.translate(-fighter.x, -fighter.y);
        }
        EFFECTS.drawPucciDebuffs(ctx, fighter);
        ctx.restore();
      }
    };

    const enemyLift = enemy.stand.btdPhase === 1 ? 110 : 0;

    if (G.gameMode === 'dummy') {
      ctx.save();
      if (enemy.suspended > 0) {
        const maxSusp = enemy.suspendedMax || 3.1;
        const elapsed = Math.max(0, maxSusp - enemy.suspended);
        const rawT = Math.min(1, elapsed / 0.45);
        const liftEase = 1 - Math.pow(1 - rawT, 3);
        const startCenterY = groundY - 62;
        const endCenterY = groundY - 120;
        const cy = startCenterY + (endCenterY - startCenterY) * liftEase;
        ctx.translate(enemy.x, cy);
        ctx.rotate(liftEase * Math.PI);
        ctx.translate(-enemy.x, -(groundY - 62));
      } else if (enemy.choke > 0) {
        const tChoke = Date.now() * 0.036;
        const thrashX = Math.sin(tChoke * 1.35) * 5;
        ctx.translate(enemy.x + thrashX, groundY);
        ctx.rotate(Math.sin(tChoke * 1.15) * 0.14);
        ctx.translate(-enemy.x, -groundY);
      }
      ctx.strokeStyle = '#6c757d'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(enemy.x, 0); ctx.lineTo(enemy.x, groundY - 125); ctx.stroke();
      ctx.fillStyle = enemy.flash > 0 ? '#fff' : '#d62828'; ctx.beginPath(); ctx.roundRect(enemy.x - 22, groundY - 125, 44, 105, 16); ctx.fill();
      ctx.restore();
      if (window.EFFECTS) {
        EFFECTS.drawChokeStrings(ctx, p1, enemy);
        EFFECTS.drawJolyneCocoon(ctx, enemy, groundY);
        if (EFFECTS.drawPucciDebuffs) EFFECTS.drawPucciDebuffs(ctx, enemy);
      }
    } else {
      drawFighterWithKo(enemy, enemyLift);
      if (window.EFFECTS) {
        EFFECTS.drawChokeStrings(ctx, p1, enemy);
        EFFECTS.drawJolyneCocoon(ctx, enemy, groundY);
      }
    }

    const lift = p1.stand.btdPhase === 1 ? 110 : 0;
    drawFighterWithKo(p1, lift);

    if (window.EFFECTS) {
      EFFECTS.drawChokeStrings(ctx, enemy, p1);
      EFFECTS.drawJolyneCocoon(ctx, p1, groundY);
    }

    const drawBubble = (b) => {
      if (!b) return;
      ctx.save(); ctx.fillStyle = 'rgba(128,237,153,0.35)'; ctx.strokeStyle = '#80ed99'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(b.x, b.y, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore();
    };
    drawBubble(p1.stand.bubble);
    drawBubble(enemy.stand.bubble);

    for (const pr of G.projectiles) {
      if (pr.type === 'bullet') {
        ctx.fillStyle = '#fde047';
        ctx.fillRect(pr.x - 9, pr.y - 2.5, 18, 5);
      } else {
        ctx.fillStyle = pr.type === 'brick' ? '#bc4749' : '#adb5bd';
        ctx.fillRect(pr.x - 10, pr.y - 6, 20, 12);
      }
    }
    if (window.EFFECTS) EFFECTS.draw(ctx);

    let whiteAlpha = G.mihFlashAlpha || 0;
    [p1, enemy].forEach((f) => {
      if (!f || !f.stand) return;
      if (f.stand.btdPhase === 1 && f.stand.btdTimer <= 0.65) {
        whiteAlpha = Math.max(whiteAlpha, 1 - (f.stand.btdTimer / 0.65));
      } else if (f.stand.btdPhase === 0 && f.stand.btdLock > 7.2 && f.stand.btdLock <= 8.0) {
        whiteAlpha = Math.max(whiteAlpha, (f.stand.btdLock - 7.2) / 0.8);
      }
    });
    if (whiteAlpha > 0) {
      ctx.save();
      ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(1, whiteAlpha)})`;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }

    if (p1.hp <= 0 || enemy.hp <= 0) {
      ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = p1.hp > 0 ? '#52b788' : '#e63946'; ctx.font = 'bold 34px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(p1.hp > 0 ? 'ПОБЕДА!' : 'ПОРАЖЕНИЕ', W / 2, H / 2 - 20);
    }
    ctx.restore();
  }
};
