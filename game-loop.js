(function () {
  const C = window.GAME_CORE;
  if (!C) return;

  const {
    canvas,
    ctx,
    keys,
    remoteKeys,
    acts,
    createFighter,
    blurActive,
    setBattleUiVisible,
    maybeRebuildUI,
    initPucciQuestIfNeeded,
    interruptRemoteStand,
    dealDamageToTarget,
    detonateFighterBubble,
    applyExplosionKnockback,
    getCornerCoords,
    executeFighterAction,
    disconnectNet,
    sendNet
  } = C;

  let W = window.innerWidth;
  let H = window.innerHeight;

  function resize() {
    const prevW = W || window.innerWidth;
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = W;
    canvas.height = H;
    if (window.G) {
      G.groundY = Math.round(H * 0.82);
      if (G.p1) {
        G.p1.x = Math.max(52, Math.min(W - 52, (G.p1.x / prevW) * W));
        if (G.p1.onGround) G.p1.y = G.groundY;
      }
      if (G.enemy) {
        G.enemy.x = Math.max(52, Math.min(W - 52, (G.enemy.x / prevW) * W));
        if (G.enemy.onGround) G.enemy.y = G.groundY;
      }
    }
  }

  function startOnlineMatch(isHost, myChar, oppChar) {
    blurActive();
    for (const k in keys) keys[k] = false;
    for (const k in remoteKeys) remoteKeys[k] = false;

    G.gameMode = 'online';
    G.mode = 'play';
    G.charId = myChar;
    G.groundY = Math.round(H * 0.82);
    G.items = [];
    G.projectiles = [];
    G.history = [];
    G.historyTimer = 0;
    G.itemSpawnTimer = 5;
    G.gravityDir = 0;
    G.gravityTimer = 0;
    G.currentTilt = 0;
    G.mihFlashAlpha = 0;
    G.droppedDisc = null;
    G.net.firstSyncDone = false;
    G.net.lastUiKey = '';

    if (isHost) {
      G.p1 = createFighter(myChar, Math.round(W * 0.25), 1, true);
      G.enemy = createFighter(oppChar, Math.round(W * 0.75), -1, false);
    } else {
      G.p1 = createFighter(myChar, Math.round(W * 0.75), -1, true);
      G.enemy = createFighter(oppChar, Math.round(W * 0.25), 1, false);
    }

    initPucciQuestIfNeeded();

    const sel = document.getElementById('select-screen');
    const go = document.getElementById('gameover-screen');
    if (sel) sel.classList.add('hidden');
    if (go) go.classList.add('hidden');
    setBattleUiVisible(true);

    G.rebuildUI = () => maybeRebuildUI(true);
    maybeRebuildUI(true);
  }

  G.startOnlineMatch = startOnlineMatch;

  function applyHostState(data) {
    if (G.mode !== 'play' || !G.p1 || !G.enemy || G.net.isHost || !window.NET) return;
    NET.applyFighterState(G.enemy, data.host, false, W, H, G.groundY, G.net.firstSyncDone);
    NET.applyFighterState(G.p1, data.guest, true, W, H, G.groundY, G.net.firstSyncDone);
    G.net.firstSyncDone = true;

    G.items = (data.items || []).map((it) => ({
      x: it.nx * W,
      y: G.groundY - 12,
      type: it.type,
      taken: it.taken
    }));
    G.projectiles = (data.projectiles || []).map((pr) => ({
      x: pr.nx * W,
      y: G.groundY - pr.ny * H,
      vx: pr.vx,
      vy: pr.vy,
      type: pr.type,
      owner: pr.owner === 'p1' ? 'enemy' : 'p1'
    }));

    maybeRebuildUI(false);
  }

  function startMatch(selectedChar) {
    blurActive();
    disconnectNet();
    for (const k in keys) keys[k] = false;

    G.charId = selectedChar || G.charId;
    G.mode = 'play';
    G.groundY = Math.round(H * 0.82);
    G.items = [];
    G.projectiles = [];
    G.history = [];
    G.historyTimer = 0;
    G.itemSpawnTimer = 5;
    G.gravityDir = 0;
    G.gravityTimer = 0;
    G.currentTilt = 0;
    G.mihFlashAlpha = 0;
    G.droppedDisc = null;
    G.net.lastUiKey = '';

    const pool = ['jolyne', 'kira', 'pucci'].filter((id) => id !== G.charId);
    const enemyChar = pool[Math.floor(Math.random() * pool.length)];

    G.p1 = createFighter(G.charId, Math.round(W * 0.25), 1, true);
    G.enemy = createFighter(enemyChar, Math.round(W * 0.75), -1, false);
    G.p1.wallHitDone = false;
    G.enemy.wallHitDone = false;

    if (G.gameMode === 'dummy') {
      G.enemy.name = 'ТРЕНИРОВОЧНЫЙ МАНЕКЕН';
      G.enemy.maxHp = 9999;
      G.enemy.hp = 9999;
    }

    initPucciQuestIfNeeded();

    const sel = document.getElementById('select-screen');
    const go = document.getElementById('gameover-screen');
    if (sel) sel.classList.add('hidden');
    if (go) go.classList.add('hidden');
    setBattleUiVisible(true);

    G.rebuildUI = () => maybeRebuildUI(true);
    maybeRebuildUI(true);
  }

  G.startMatch = startMatch;

  function evolvePucciToCMoon(pucci) {
    pucci.pucciStage = 2;
    pucci.name = 'ENRICO PUCCI (C-MOON)';
    pucci.maxHp = 1500;
    pucci.hp = Math.min(1500, pucci.hp + 250);
    pucci.ultReq = 20;
    pucci.hits = 0;
    pucci.stand.maxStamina = 10.0;
    pucci.stand.stamina = 10.0;
    pucci.stand.active = true;
    pucci.stand.mode = 1;
    pucci.stand.remoteActive = false;
    G.mihFlashAlpha = 0.85;
    if (window.EFFECTS) EFFECTS.addExplosion(pucci.x, pucci.y - 70, '#4ade80', 140);
  }

  function evolvePucciToMIH(pucci) {
    pucci.pucciStage = 3;
    pucci.name = 'ENRICO PUCCI (MADE IN HEAVEN)';
    pucci.maxHp = 1100;
    pucci.hp = Math.min(1100, pucci.hp);
    pucci.cmoonFlying = false;
    pucci.stand.active = true;
    pucci.stand.mode = 1;
    pucci.mihAwakenTimer = 4.0;
    pucci.mihTime = 0;
    pucci.mihStepTimer = 0;
    pucci.mihDashCd = 0;
    pucci.mihDashTimer = 0;
    pucci.mihCorner = pucci.x < W * 0.5 ? 0 : 1;
    G.mihFlashAlpha = 1.0;
    if (window.SOUND && SOUND.playMihAwaken) {
      SOUND.playMihAwaken();
    }
    if (window.EFFECTS) {
      EFFECTS.shake(10, 0.45);
      EFFECTS.addMenacing(pucci.x, pucci.y - 110, '#fde047');
    }
  }

  function updatePucciEvolutionAndWorld(dt) {
    const q = G.pucciQuest;
    if (!q) return;

    const p1 = G.p1;
    const enemy = G.enemy;
    const pucci = (p1 && p1.charId === 'pucci') ? p1 : ((enemy && enemy.charId === 'pucci') ? enemy : null);
    if (!pucci || pucci.hp <= 0) return;

    const st = pucci.pucciStage || 1;

    if (st === 1) {
      if (!q.bone && !q.boneTaken && !q.ritualZone && !q.greenBaby) {
        q.boneSpawnTimer -= dt;
        if (q.boneSpawnTimer <= 0) {
          q.bone = { x: Math.round(W * (0.2 + Math.random() * 0.6)) };
        }
      }
      if (q.ritualTimer > 0) {
        q.ritualTimer -= dt;
        if (q.ritualTimer <= 0 && q.ritualZone) {
          q.greenBaby = { x: q.ritualZone.x };
          q.ritualZone = null;
        }
      }
      if (q.greenBaby && Math.abs(pucci.x - q.greenBaby.x) < 48 && Math.abs(pucci.y - G.groundY) < 55) {
        q.greenBaby = null;
        evolvePucciToCMoon(pucci);
        maybeRebuildUI(true);
      }
    }

    if (st === 2) {
      if (!q.skyBeam) {
        q.skyBeamTimer -= dt;
        if (q.skyBeamTimer <= 0) {
          q.skyBeam = {
            x: Math.round(W * (0.2 + Math.random() * 0.6)),
            targetY: 145,
            life: 11.0
          };
          q.skyBeamTimer = 18.0;
        }
      } else {
        q.skyBeam.life -= dt;
        if (Math.abs(pucci.x - q.skyBeam.x) < 48 && pucci.y <= q.skyBeam.targetY + 35) {
          q.skyBeam = null;
          evolvePucciToMIH(pucci);
          maybeRebuildUI(true);
        } else if (q.skyBeam.life <= 0) {
          q.skyBeam = null;
        }
      }
    }

    if (q.gravObjects && q.gravObjects.length > 0) {
      const curScale = 0.86;
      const visHalfW = (H / curScale) * 0.5;
      const leftWallX = Math.max(56, Math.round(W / 2 - visHalfW + 44));
      const rightWallX = Math.min(W - 56, Math.round(W / 2 + visHalfW - 44));

      for (let i = q.gravObjects.length - 1; i >= 0; i--) {
        const obj = q.gravObjects[i];
        obj.x += obj.vx * dt;
        if (!obj.hitDone) {
          [p1, enemy].forEach((victim) => {
            if (!victim || victim.hp <= 0 || victim === pucci) return;
            if (Math.abs(victim.x - obj.x) < 44 && Math.abs((victim.y - 60) - obj.y) < 54) {
              obj.hitDone = true;
              dealDamageToTarget(pucci, victim, obj.dmg, obj.x, obj.y, '#4ade80', true);
            }
          });
        }
        const hitLeft = obj.dir === -1 && obj.x <= leftWallX + 18;
        const hitRight = obj.dir === 1 && obj.x >= rightWallX - 18;
        if (hitLeft || hitRight || obj.x < 20 || obj.x > W - 20) {
          const hitX = obj.dir === -1 ? leftWallX : rightWallX;
          if (window.EFFECTS) EFFECTS.addHitSpark(hitX, obj.y, '#4ade80');
          q.gravObjects.splice(i, 1);
        }
      }
    }
  }

  function updateSingleFighterTimers(f, opponent, dt, inputMap, isLocalP1) {
    const s = f.stand;
    const isPucci = f.charId === 'pucci';
    const st = f.pucciStage || 1;
    const gravDir = G.gravityDir || 0;

    if (f.flash > 0) f.flash = Math.max(0, f.flash - dt);
    if (f.animTimer > 0) {
      f.animTimer -= dt;
      if (f.animTimer <= 0) f.anim = 'idle';
    }
    if (s.animTimer > 0) {
      s.animTimer -= dt;
      if (s.animTimer <= 0) s.anim = 'idle';
    }
    if (f.unravel > 0) f.unravel = Math.max(0, f.unravel - dt);
    if (f.unravelCd > 0) f.unravelCd = Math.max(0, f.unravelCd - dt);
    if (f.chokeCd > 0) f.chokeCd = Math.max(0, f.chokeCd - dt);
    if (s.mineCd > 0) s.mineCd = Math.max(0, s.mineCd - dt);
    if (s.bubbleCd > 0) s.bubbleCd = Math.max(0, s.bubbleCd - dt);
    if (s.shaCd > 0) s.shaCd = Math.max(0, s.shaCd - dt);
    if (s.btdLock > 0) s.btdLock = Math.max(0, s.btdLock - dt);
    if (s.btdTimer > 0) {
      s.btdTimer -= dt;
      if (s.btdTimer <= 0) s.btdPhase = 0;
    }

    if ((f.wsRushCd || 0) > 0) f.wsRushCd = Math.max(0, f.wsRushCd - dt);
    if ((f.wsDiscCd || 0) > 0) f.wsDiscCd = Math.max(0, f.wsDiscCd - dt);
    if ((f.wsGunCd || 0) > 0) f.wsGunCd = Math.max(0, f.wsGunCd - dt);
    if ((f.wsSleepCd || 0) > 0) f.wsSleepCd = Math.max(0, f.wsSleepCd - dt);
    if ((f.cmoonGravCd || 0) > 0) f.cmoonGravCd = Math.max(0, f.cmoonGravCd - dt);
    if ((f.cmoonFlyCd || 0) > 0) f.cmoonFlyCd = Math.max(0, f.cmoonFlyCd - dt);
    if ((f.mihDashCd || 0) > 0) f.mihDashCd = Math.max(0, f.mihDashCd - dt);

    if ((f.discStolenTimer || 0) > 0) {
      f.discStolenTimer = Math.max(0, f.discStolenTimer - dt);
      s.active = false;
      if (f.discStolenTimer === 0 && opponent) {
        G.droppedDisc = { x: Math.max(60, Math.min(W - 60, opponent.x + opponent.facing * 45)), owner: f };
      }
    }

    if ((f.wsSleepTimer || 0) > 0) {
      f.wsSleepTimer -= dt;
      if (inputMap) {
        const anyBtn = Boolean(inputMap['KeyA'] || inputMap['KeyD'] || inputMap['KeyW'] || inputMap['KeyS'] || inputMap['Space'] || inputMap['ArrowLeft'] || inputMap['ArrowRight'] || inputMap['ArrowUp'] || inputMap['ArrowDown']);
        if (anyBtn && !f.wsSleepHeldPrev) {
          f.wsSleepClicks = (f.wsSleepClicks || 0) + 1;
        }
        f.wsSleepHeldPrev = anyBtn;
      }
      if ((f.wsSleepClicks || 0) >= 20) {
        f.wsSleepTimer = 0;
        f.wsSleepClicks = 0;
      } else if (f.wsSleepTimer <= 0) {
        f.wsSleepTimer = 0;
        f.hp = Math.max(0, f.hp - 450);
        f.flash = 0.25;
        if (window.EFFECTS) EFFECTS.addExplosion(f.x, f.y - 65, '#f8fafc', 120);
      }
    }

    if ((f.cmoonStackDecay || 0) > 0) {
      f.cmoonStackDecay -= dt;
      if (f.cmoonStackDecay <= 0) f.cmoonStack = 0;
    }
    if ((f.cmoonInvertTimer || 0) > 0) {
      f.cmoonInvertTimer -= dt;
      if (f.cmoonInvertTimer <= 0) {
        f.cmoonInvertTimer = 0;
        f.hp = Math.max(0, f.hp - 150);
        f.flash = 0.22;
        if (window.EFFECTS) EFFECTS.addExplosion(f.x, f.y - 65, '#ef4444', 105);
      }
    }

    if ((f.cmoonSlamTimer || 0) > 0) {
      f.cmoonSlamTimer -= dt;
      f.cmoonSlamTick -= dt;
      if (f.cmoonSlamTick <= 0 && (f.cmoonSlamCount || 0) > 0) {
        f.cmoonSlamTick = 0.52;
        f.cmoonSlamCount -= 1;
        f.y = G.groundY;
        f.onGround = true;
        f.hp = Math.max(0, f.hp - 180);
        f.flash = 0.16;
        if (window.EFFECTS) EFFECTS.addExplosion(f.x, G.groundY - 15, '#4ade80', 110);
        if (f.cmoonSlamCount > 0) {
          setTimeout(() => { if (f.hp > 0) { f.y = G.groundY - 210; f.onGround = false; } }, 180);
        }
      }
      if (f.cmoonSlamTimer <= 0) {
        f.cmoonSlamTimer = 0;
        f.y = G.groundY;
        f.onGround = true;
      }
    }

    if (isPucci && st === 1 && s.remoteActive) {
      if ((s.remoteStunTimer || 0) > 0) {
        s.remoteStunTimer -= dt;
        if (s.remoteStunTimer <= 0) {
          s.remoteActive = false;
          s.remoteMode = '';
        }
      } else {
        s.remoteTimer -= dt;
        if (opponent) {
          s.remoteX = opponent.x - f.facing * 42;
          s.remoteY = opponent.y;
          s.remoteFacing = f.facing;
        }
        if (s.remoteMode === 'rush') {
          s.remoteTick -= dt;
          s.anim = 'punch';
          if (s.remoteTick <= 0 && opponent) {
            s.remoteTick = 0.22;
            if (window.EFFECTS) EFFECTS.addSlash(s.remoteX + f.facing * 35, opponent.y - 75, f.facing, '#e2e8f0', false);
            dealDamageToTarget(f, opponent, 19, opponent.x, opponent.y - 70, '#e2e8f0', false);
          }
        }
        if (s.remoteTimer <= 0) {
          if (s.remoteMode === 'disc' && opponent) {
            opponent.discStolenTimer = 5.0;
            opponent.stand.active = false;
            if (window.EFFECTS) EFFECTS.addHitSpark(opponent.x, opponent.y - 80, '#fde047');
          } else if (s.remoteMode === 'sleep' && opponent) {
            opponent.wsSleepTimer = 5.0;
            opponent.wsSleepClicks = 0;
            opponent.wsSleepHeldPrev = true;
          }
          s.remoteActive = false;
          s.remoteMode = '';
        }
      }
    }

    if (f.cmoonFlying) {
      f.cmoonFlyTimer -= dt;
      f.onGround = false;
      if (f.cmoonFlyTimer <= 0) {
        f.cmoonFlying = false;
      }
    }

    // --- СТАДИЯ 3: MADE IN HEAVEN ---
    if (isPucci && st === 3) {
      s.active = true;
      if ((f.mihAwakenTimer || 0) > 0) {
        f.mihAwakenTimer = Math.max(0, f.mihAwakenTimer - dt);
        f.vx = 0;
        f.vy = 0;
        f.y = G.groundY;
        f.onGround = true;
        // Полная неуязвимость во время 4-секундного парения в небе
        f.unravel = Math.max(f.unravel, 0.15);
        if (opponent) f.facing = opponent.x >= f.x ? 1 : -1;
        if (isLocalP1) maybeRebuildUI(false);
        return;
      }

      if ((f.mihTime || 0) < 25) {
        f.mihTime = Math.min(25, (f.mihTime || 0) + dt);
      }
      if ((f.mihDashTimer || 0) > 0) {
        f.mihDashTimer -= dt;
        const pRatio = 1 - Math.max(0, f.mihDashTimer / 0.32);
        f.x = f.mihDashStartX + (f.mihDashTargetX - f.mihDashStartX) * pRatio;
        f.y = f.mihDashStartY + (f.mihDashTargetY - f.mihDashStartY) * pRatio;
        f.onGround = f.y >= G.groundY - 5;

        if (!f.mihDashHitDone && opponent && Math.hypot(opponent.x - f.x, (opponent.y - 60) - (f.y - 60)) < 75) {
          f.mihDashHitDone = true;
          const dashDmg = Math.min(270, 160 + Math.floor(Math.max(0, (f.mihTime || 14) - 14)) * 10);
          dealDamageToTarget(f, opponent, dashDmg, opponent.x, opponent.y - 65, '#fde047', true);
        }
      } else if ((f.mihTime || 0) >= 14) {
        const cornerPt = getCornerCoords(f.mihCorner || 0);
        f.x += (cornerPt.x - f.x) * Math.min(1, dt * 15);
        f.y += (cornerPt.y - f.y) * Math.min(1, dt * 15);
        f.vy = 0;
        f.onGround = f.y >= G.groundY - 5;
        if (opponent) f.facing = opponent.x >= f.x ? 1 : -1;
      }
    }

    if (f.stringPull) {
      f.stringPull.timer -= dt;
      if (f.stringPull.timer <= 0) f.stringPull = null;
    }
    if (f.suspended > 0) f.suspended = Math.max(0, f.suspended - dt);

    if (f.choke > 0) {
      f.choke = Math.max(0, f.choke - dt);
      if (f.hp > 0) f.hp = Math.max(0, f.hp - 36 * dt);
      if (f.choke === 0) {
        f.chokeActions = 0;
        f.chokeBonusTotal = 0;
        f.chokeHeldPrev = false;
      }
    }

    if (f.oraTimer > 0 && opponent) {
      f.oraTimer -= dt;
      f.oraTick -= dt;
      const side = f.x <= opponent.x ? -1 : 1;
      const desiredX = Math.max(58, Math.min(W - 58, opponent.x + side * 115));
      f.x += (desiredX - f.x) * Math.min(1, dt * 14);
      f.facing = opponent.x >= f.x ? 1 : -1;
      s.active = true;
      s.anim = 'punch';
      s.animDur = 0.14;
      s.animTimer = 0.14;

      if (f.oraTick <= 0 && f.oraHitsLeft > 0) {
        f.oraTick = 0.16;
        f.oraHitsLeft -= 1;
        const oy = G.groundY - 120 + (Math.random() - 0.5) * 56;
        const ox = opponent.x + side * 24 + (Math.random() - 0.5) * 14;
        if (window.EFFECTS) {
          EFFECTS.addSlash(ox, oy, f.facing, '#38bdf8', false);
          EFFECTS.addHitSpark(ox, oy, '#38bdf8');
        }
        opponent.hp = Math.max(0, opponent.hp - 30);
        opponent.flash = 0.08;
      }
      if (f.oraTimer <= 0) {
        f.oraTimer = 0;
        opponent.suspended = 0;
      }
    }

    const bubbleActive = f.charId === 'kira' && Boolean(s.bubble);
    const infiniteStand = isPucci && st === 3;
    if (s.active) {
      if (!bubbleActive && !infiniteStand) {
        s.stamina -= dt;
        if (s.stamina <= 0) {
          s.stamina = 0;
          s.active = false;
          s.mode = 0;
          s.cd = 3.0;
          s.mine = null;
          s.sha.active = false;
          f.cmoonFlying = false;
          interruptRemoteStand(f);
          if (f.charId === 'jolyne') f.unravel = 0;
        }
      }
    } else {
      s.cd = Math.max(0, s.cd - dt);
      s.stamina = Math.min(s.maxStamina, s.stamina + dt * 1.6);
    }

    if (s.sha && s.sha.active) {
      const sha = s.sha;
      sha.timer -= dt;
      if (sha.stunTimer > 0) {
        sha.stunTimer -= dt;
      } else {
        const dir = opponent.x > sha.x ? 1 : -1;
        sha.facing = dir;
        sha.x += dir * 215 * dt;
        const heightAboveGround = G.groundY - opponent.y;
        if (Math.abs(opponent.x - sha.x) < 46 && heightAboveGround < 45) {
          if (window.EFFECTS) EFFECTS.addExplosion(sha.x, G.groundY - 25, '#ffbe0b', 120);
          dealDamageToTarget(f, opponent, 300, opponent.x, opponent.y - 60, '#ffbe0b', true);
          applyExplosionKnockback(opponent, sha.x, 430);
          sha.blasts += 1;
          if (sha.blasts >= 3) {
            sha.active = false;
            s.active = false;
            s.mode = 0;
          } else {
            sha.stunTimer = 3.2;
          }
        }
      }
      if (sha.timer <= 0) {
        sha.active = false;
        if (s.mode === 2) {
          s.active = false;
          s.mode = 0;
        }
      }
    }

    if (s.bubble) {
      const b = s.bubble;
      b.life -= dt;
      if (inputMap) {
        const up = inputMap['KeyW'] || inputMap['ArrowUp'];
        const down = inputMap['KeyS'] || inputMap['ArrowDown'];
        b.vy = up ? -240 : (down ? 240 : 0);
      }
      b.x += b.vx * dt;
      b.y = Math.max(90, Math.min(G.groundY - 14, b.y + b.vy * dt));

      if (Math.hypot(opponent.x - b.x, (opponent.y - 65) - b.y) < 42 || b.life <= 0 || b.x < 10 || b.x > W - 10) {
        detonateFighterBubble(f, opponent);
      }
    }

    const left = inputMap ? Boolean(inputMap['KeyA'] || inputMap['ArrowLeft']) : false;
    const right = inputMap ? Boolean(inputMap['KeyD'] || inputMap['ArrowRight']) : false;
    const down = inputMap ? Boolean(inputMap['KeyS'] || inputMap['ArrowDown']) : false;
    const up = inputMap ? Boolean(inputMap['KeyW'] || inputMap['ArrowUp'] || inputMap['Space']) : false;
    const anyMoveKey = Boolean(left || right || down || up);

    if (gravDir !== 0 && !f.cmoonFlying && !(isPucci && st === 3)) {
      const curScale = 0.86;
      const visHalfW = (H / curScale) * 0.5;
      const leftWallX = Math.max(56, Math.round(W / 2 - visHalfW + 44));
      const rightWallX = Math.min(W - 56, Math.round(W / 2 + visHalfW - 44));
      const wallX = gravDir === -1 ? leftWallX : rightWallX;

      const distToWall = Math.abs(f.x - wallX);
      const onWall = distToWall <= 18;
      const isCMoonOwner = isPucci && st === 2;

      if (!onWall) {
        f.vx += gravDir * 1950 * dt;
      } else {
        if (f.vx * gravDir > 0) f.vx = 0;
        f.x = wallX;
        if (!f.wallHitDone && !isCMoonOwner) {
          f.wallHitDone = true;
          f.hp = Math.max(0, f.hp - 100);
          f.flash = 0.22;
          if (window.EFFECTS) EFFECTS.addExplosion(f.x, f.y - 60, '#4ade80', 95);
        }
      }

      const canAct = f.choke <= 0 && f.suspended <= 0 && (f.wsSleepTimer || 0) <= 0;

      if (up && onWall && canAct) {
        f.vx = -gravDir * 720;
        f.x += -gravDir * 22;
      }

      if (canAct) {
        const wallSpd = s.active ? 380 : 310;
        if (left) {
          f.y += (gravDir === 1 ? wallSpd : -wallSpd) * dt;
          f.walkCycle += dt * 10;
          f.facing = -1;
        } else if (right) {
          f.y += (gravDir === 1 ? -wallSpd : wallSpd) * dt;
          f.walkCycle += dt * 10;
          f.facing = 1;
        } else if (opponent) {
          const dy = opponent.y - f.y;
          if (Math.abs(dy) > 8) {
            f.facing = dy > 0 ? (gravDir === 1 ? -1 : 1) : (gravDir === 1 ? 1 : -1);
          }
        }
      }

      const visHalfH = (W / curScale) * 0.5;
      const minWallY = Math.max(120, Math.round(H / 2 - visHalfH + 75));
      const maxWallY = Math.min(G.groundY - 16, Math.round(H / 2 + visHalfH - 35));
      f.y = Math.max(minWallY, Math.min(maxWallY, f.y));
      f.x = Math.max(leftWallX, Math.min(rightWallX, f.x + (f.vx + (f.kbVx || 0)) * dt));

      if (Math.abs(f.kbVx || 0) > 1) {
        f.kbVx *= Math.pow(0.06, dt);
        if (Math.abs(f.kbVx) < 8) f.kbVx = 0;
      }
      f.onGround = onWall;
      f.vy = 0;
    } else {
      f.wallHitDone = false;

      if (inputMap) {
        if (f.cmoonFlying) {
          const flySpd = 380;
          f.vx = left ? -flySpd : (right ? flySpd : 0);
          f.vy = up ? -flySpd : (down ? flySpd : 0);
          if (left) {
            f.facing = -1;
          } else if (right) {
            f.facing = 1;
          } else if (opponent) {
            f.facing = opponent.x >= f.x ? 1 : -1;
          }
          f.y = Math.max(120, Math.min(G.groundY, f.y + f.vy * dt));
        } else if (f.choke > 0) {
          if (anyMoveKey && !f.chokeHeldPrev && (f.chokeBonusTotal || 0) < 1.0) {
            const add = 0.25;
            f.choke += add;
            f.chokeBonusTotal = (f.chokeBonusTotal || 0) + add;
          }
          f.chokeHeldPrev = anyMoveKey;
          f.vx = 0;
          f.blocking = false;
        } else if (f.suspended > 0 || s.btdPhase > 0 || f.oraTimer > 0 || (f.wsSleepTimer || 0) > 0 || (f.cmoonSlamTimer || 0) > 0 || (isPucci && st === 3 && (f.mihTime || 0) >= 14)) {
          f.chokeHeldPrev = anyMoveKey;
          f.vx = 0;
          f.blocking = false;
        } else if (!bubbleActive) {
          f.chokeHeldPrev = anyMoveKey;
          f.blocking = Boolean(down && f.onGround && f.anim === 'idle');
          if (!f.blocking) {
            const mihSpdBonus = (isPucci && st === 3) ? Math.floor((f.mihTime || 0) / 2) * 35 : 0;
            const spd = (s.active ? 360 : 290) + mihSpdBonus;
            if (left) {
              f.vx = -spd;
              f.facing = -1;
              f.walkCycle += dt * 10;
            } else if (right) {
              f.vx = spd;
              f.facing = 1;
              f.walkCycle += dt * 10;
            } else {
              f.vx = 0;
              if (f.anim === 'idle') f.facing = opponent.x >= f.x ? 1 : -1;
            }
          } else {
            f.vx = 0;
          }
        } else {
          f.chokeHeldPrev = anyMoveKey;
          f.vx = 0;
        }
      }

      f.x += (f.vx + (f.kbVx || 0)) * dt;
      if (Math.abs(f.kbVx || 0) > 1) {
        f.kbVx *= Math.pow(0.06, dt);
        if (Math.abs(f.kbVx) < 8) f.kbVx = 0;
      }

      if (!f.onGround && !f.cmoonFlying && !(isPucci && st === 3 && (f.mihTime || 0) >= 14)) {
        f.vy += 1800 * dt;
        f.y += f.vy * dt;
        if (f.y >= G.groundY) {
          f.y = G.groundY;
          f.vy = 0;
          f.onGround = true;
        }
      } else if (f.y < G.groundY && !f.cmoonFlying && !(isPucci && st === 3 && (f.mihTime || 0) >= 14)) {
        f.onGround = false;
      }
      f.x = Math.max(52, Math.min(W - 52, f.x));
    }

    if (isLocalP1) maybeRebuildUI(false);
  }

  function updateFighters(dt) {
    const p1 = G.p1;
    const enemy = G.enemy;
    if (!p1 || !enemy) return;

    if (G.mihFlashAlpha > 0) {
      G.mihFlashAlpha = Math.max(0, G.mihFlashAlpha - dt * 1.4);
    }

    if ((G.gravityTimer || 0) > 0) {
      G.gravityTimer -= dt;
      if (G.gravityTimer <= 0) {
        G.gravityDir = 0;
        if (G.pucciQuest) G.pucciQuest.gravObjects = [];
        [p1, enemy].forEach((f) => {
          f.vx = 0;
          if (f.y < G.groundY - 5) {
            f.onGround = false;
            f.vy = 0;
          } else {
            f.y = G.groundY;
            f.onGround = true;
          }
        });
      }
    }

    if (p1.hp <= 0 || enemy.hp <= 0) {
      G.gravityDir = 0;
      G.gravityTimer = 0;
      [p1, enemy].forEach((f) => {
        f.vx = 0;
        f.kbVx = 0;
        f.blocking = false;
        f.unravel = 0;
        f.choke = 0;
        f.suspended = 0;
        f.oraTimer = 0;
        f.btdMarked = false;
        f.wsSleepTimer = 0;
        f.cmoonFlying = false;
        f.cmoonSlamTimer = 0;
        f.mihAwakenTimer = 0;
        if (f.stand) {
          f.stand.active = false;
          f.stand.mode = 0;
          f.stand.remoteActive = false;
          f.stand.mine = null;
          f.stand.bubble = null;
          f.stand.btdPhase = 0;
          if (f.stand.sha) f.stand.sha.active = false;
        }
        if (!f.onGround) {
          f.vy += 1800 * dt;
          f.y += f.vy * dt;
          if (f.y >= G.groundY) {
            f.y = G.groundY;
            f.vy = 0;
            f.onGround = true;
          }
        }
      });
      return;
    }

    G.net.uiCooldown = Math.max(0, G.net.uiCooldown - dt);

    if (G.gameMode === 'online' && !G.net.isHost) {
      const kA = Boolean(keys['KeyA'] || keys['ArrowLeft']);
      const kD = Boolean(keys['KeyD'] || keys['ArrowRight']);
      const kW = Boolean(keys['KeyW'] || keys['ArrowUp']);
      const kS = Boolean(keys['KeyS'] || keys['ArrowDown']);
      const kSp = Boolean(keys['Space']);
      const sig = `${kA ? 1 : 0}${kD ? 1 : 0}${kW ? 1 : 0}${kS ? 1 : 0}${kSp ? 1 : 0}`;

      G.net.inputTimer += dt;
      if (sig !== G.net.lastKeySig || G.net.inputTimer >= 0.035) {
        G.net.lastKeySig = sig;
        G.net.inputTimer = 0;
        sendNet('guest/keys', {
          keys: { KeyA: kA, KeyD: kD, KeyW: kW, KeyS: kS, Space: kSp }
        });
      }

      if (enemy._netX !== undefined) {
        enemy.x += (enemy._netX - enemy.x) * Math.min(1, dt * 16);
      }

      const bubbleActive = p1.charId === 'kira' && Boolean(p1.stand.bubble);
      if (p1.choke <= 0 && p1.suspended <= 0 && p1.stand.btdPhase <= 0 && !bubbleActive) {
        p1.blocking = Boolean(kS && p1.onGround && p1.anim === 'idle');
        if (!p1.blocking) {
          const spd = p1.stand.active ? 360 : 290;
          if (kA) {
            p1.vx = -spd;
            p1.facing = -1;
            p1.walkCycle += dt * 10;
          } else if (kD) {
            p1.vx = spd;
            p1.facing = 1;
            p1.walkCycle += dt * 10;
          } else {
            p1.vx = 0;
          }
        } else {
          p1.vx = 0;
        }
      } else {
        p1.vx = 0;
      }

      p1.x = Math.max(52, Math.min(W - 52, p1.x + p1.vx * dt));
      if (!p1.onGround) {
        p1.vy += 1800 * dt;
        p1.y += p1.vy * dt;
        if (p1.y >= G.groundY) {
          p1.y = G.groundY;
          p1.vy = 0;
          p1.onGround = true;
        }
      }
      return;
    }

    G.historyTimer += dt;
    if (G.historyTimer >= 0.25) {
      G.historyTimer = 0;
      G.history.push({
        p1X: p1.x, p1Y: p1.y, p1Hp: p1.hp,
        enemyX: enemy.x, enemyY: enemy.y, enemyHp: enemy.hp
      });
      while (G.history.length > 40) G.history.shift();
    }

    updatePucciEvolutionAndWorld(dt);
    updateSingleFighterTimers(p1, enemy, dt, keys, true);

    if (G.gameMode === 'online' && G.net.isHost) {
      updateSingleFighterTimers(enemy, p1, dt, remoteKeys, false);
    } else if (G.gameMode === 'bot') {
      updateSingleFighterTimers(enemy, p1, dt, null, false);
      if (typeof COMBAT !== 'undefined' && COMBAT.updateBot) {
        COMBAT.updateBot(G, dt);
      }
    } else if (G.gameMode === 'dummy') {
      updateSingleFighterTimers(enemy, p1, dt, null, false);
      enemy.vx = 0;
      if (enemy.hp < 1000) enemy.hp = enemy.maxHp;
    }

    [p1, enemy].forEach((victim) => {
      if (victim.btdMarked) {
        victim.btdCountdown -= dt;
        if (victim.btdCountdown <= 0) {
          victim.btdMarked = false;
          if (window.EFFECTS) EFFECTS.addExplosion(victim.x, victim.y - 70, '#ff006e', 220);
          victim.hp = 0;
        }
      }
    });

    for (let i = G.projectiles.length - 1; i >= 0; i--) {
      const pr = G.projectiles[i];
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      if (pr.type !== 'bullet' && (G.gravityDir || 0) === 0) {
        pr.vy += 650 * dt;
      }

      const target = pr.owner === 'p1' ? enemy : p1;
      const attacker = pr.owner === 'p1' ? p1 : enemy;
      const hitDistX = pr.type === 'bullet' ? 28 : 35;
      if (Math.abs(pr.x - target.x) < hitDistX && Math.abs(pr.y - (target.y - 65)) < 55) {
        const dmg = pr.type === 'bullet' ? 90 : (pr.type === 'brick' ? 55 : 40);
        dealDamageToTarget(attacker, target, dmg, pr.x, pr.y, pr.type === 'bullet' ? '#fde047' : '#ffbe0b', false);
        G.projectiles.splice(i, 1);
        continue;
      }
      if (pr.y >= G.groundY || pr.x < -40 || pr.x > W + 40) {
        G.projectiles.splice(i, 1);
      }
    }

    G.itemSpawnTimer -= dt;
    if (G.itemSpawnTimer <= 0) {
      G.itemSpawnTimer = 9.0;
      const activeItems = G.items.filter((it) => !it.taken);
      if (activeItems.length < 2) {
        G.items.push({
          x: Math.round(W * (0.2 + Math.random() * 0.6)),
          y: G.groundY - 12,
          type: Math.random() < 0.5 ? 'brick' : 'scrap',
          taken: false
        });
      }
    }

    if (G.gameMode === 'online' && G.net.isHost && G.net.connected && window.NET) {
      G.net.syncTimer += dt;
      if (G.net.syncTimer >= 0.032) {
        G.net.syncTimer = 0;
        sendNet('host/state', {
          hostChar: p1.charId,
          guestChar: enemy.charId,
          host: NET.serializeFighter(p1, W, H, G.groundY),
          guest: NET.serializeFighter(enemy, W, H, G.groundY),
          items: G.items.map((it) => ({ nx: it.x / W, type: it.type, taken: it.taken })),
          projectiles: G.projectiles.map((pr) => ({
            nx: pr.x / W,
            ny: (G.groundY - pr.y) / H,
            vx: pr.vx,
            vy: pr.vy,
            type: pr.type,
            owner: pr.owner
          }))
        });
      }
    }
  }

  function updateHUD() {
    const p1 = G.p1;
    const enemy = G.enemy;
    if (!p1 || !enemy) return;

    const p1Name = document.getElementById('p1-name');
    const p1HpText = document.getElementById('p1-hp-text');
    const p1HpBar = document.getElementById('p1-hp-bar');
    const p1StamText = document.getElementById('p1-stamina-text');
    const p1StamBar = document.getElementById('p1-stamina-bar');
    const p1UltText = document.getElementById('p1-ult-text');
    const p1UltBar = document.getElementById('p1-ult-bar');

    if (p1Name) p1Name.textContent = p1.name;
    if (p1HpText) p1HpText.textContent = `${Math.ceil(p1.hp)} / ${p1.maxHp}`;
    if (p1HpBar) p1HpBar.style.width = `${Math.max(0, (p1.hp / p1.maxHp) * 100)}%`;

    if (p1.charId === 'pucci' && (p1.pucciStage || 1) === 3) {
      if ((p1.mihAwakenTimer || 0) > 0) {
        if (p1StamText) p1StamText.textContent = 'MADE IN HEAVEN!';
        if (p1StamBar) p1StamBar.style.width = '100%';
        if (p1UltText) p1UltText.textContent = `ПРОБУЖДЕНИЕ: ${p1.mihAwakenTimer.toFixed(1)}с`;
        if (p1UltBar) p1UltBar.style.width = `${((4.0 - p1.mihAwakenTimer) / 4.0) * 100}%`;
      } else {
        if (p1StamText) p1StamText.textContent = `УСКОРЕНИЕ: ${Math.floor(p1.mihTime || 0)}/25с`;
        if (p1StamBar) p1StamBar.style.width = `${Math.min(100, ((p1.mihTime || 0) / 25) * 100)}%`;
        if (p1UltText) p1UltText.textContent = (p1.mihTime || 0) >= 14 ? 'РЫВКИ АКТИВНЫ' : `ЖДИТЕ 14с (${Math.floor(p1.mihTime || 0)}с)`;
        if (p1UltBar) p1UltBar.style.width = `${Math.min(100, ((p1.mihTime || 0) / 14) * 100)}%`;
      }
    } else {
      if (p1StamText) p1StamText.textContent = `${p1.stand.stamina.toFixed(1)}s`;
      if (p1StamBar) p1StamBar.style.width = `${(p1.stand.stamina / p1.stand.maxStamina) * 100}%`;

      const ultClamped = Math.min(p1.hits, p1.ultReq);
      if (p1UltText) {
        p1UltText.textContent = ultClamped >= p1.ultReq ? 'ГОТОВО [O/R]' : `${ultClamped} / ${p1.ultReq}`;
      }
      if (p1UltBar) p1UltBar.style.width = `${(ultClamped / p1.ultReq) * 100}%`;
    }

    const enName = document.getElementById('enemy-name');
    const enHpText = document.getElementById('enemy-hp-text');
    const enHpBar = document.getElementById('enemy-hp-bar');
    const enStamBar = document.getElementById('enemy-stamina-bar');

    if (enName) enName.textContent = enemy.name;
    if (enHpText) enHpText.textContent = `${Math.ceil(enemy.hp)} / ${enemy.maxHp}`;
    if (enHpBar) enHpBar.style.width = `${Math.max(0, (enemy.hp / enemy.maxHp) * 100)}%`;
    if (enStamBar) enStamBar.style.width = `${(enemy.stand.stamina / enemy.stand.maxStamina) * 100}%`;

    const banner = document.getElementById('status-banner');
    if (banner) {
      const parts = [];
      if (G.gameMode === 'online' && G.net.roomCode) {
        parts.push(`ОНЛАЙН (${G.net.roomCode})`);
      }
      if (enemy.btdMarked) {
        parts.push(`BTD: ${enemy.btdCountdown.toFixed(1)}с`);
      }
      if (p1.btdMarked) {
        parts.push(`ВНИМАНИЕ BTD: ${p1.btdCountdown.toFixed(1)}с`);
      }
      if ((p1.discStolenTimer || 0) > 0) {
        parts.push(`ДИСК УКРАДЕН: ${p1.discStolenTimer.toFixed(1)}с`);
      }
      banner.textContent = parts.join(' • ');
    }
  }

  let lastTime = performance.now();

  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    if (G.mode === 'play') {
      updateFighters(dt);
      if (typeof EFFECTS !== 'undefined' && EFFECTS.update) {
        EFFECTS.update(dt);
      }
      updateHUD();
    }

    if (typeof RENDER !== 'undefined' && RENDER.drawScene) {
      RENDER.drawScene(ctx, W, H, G);
    }

    const drawPull = (fighter) => {
      if (!fighter || !fighter.stringPull) return;
      const sp = fighter.stringPull;
      ctx.save();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(fighter.x + fighter.facing * 22, fighter.y - 84);
      ctx.lineTo(sp.x, sp.y);
      ctx.stroke();
      ctx.restore();
    };

    if (G.mode === 'play') {
      drawPull(G.p1);
      drawPull(G.enemy);
    }

    requestAnimationFrame(loop);
  }

  window.addEventListener('keydown', (e) => {
    if (document.activeElement && document.activeElement.tagName === 'INPUT') {
      if (e.code === 'Enter' && window.NET) {
        const inp = document.getElementById('input-room-code');
        if (inp) NET.joinRoom(G, remoteKeys, inp.value, { executeAction: executeFighterAction, startOnlineMatch, applyHostState });
      }
      return;
    }

    keys[e.code] = true;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault();
    }
    if (e.repeat) return;

    switch (e.code) {
      case 'KeyW':
      case 'Space':
        acts.jump();
        break;
      case 'KeyJ':
        acts.punch();
        break;
      case 'KeyK':
        acts.kick();
        break;
      case 'KeyE':
        acts.item();
        break;
      case 'KeyQ':
        acts.st1();
        break;
      case 'KeyU':
        acts.sp1();
        break;
      case 'KeyI':
        acts.sp2();
        break;
      case 'KeyX':
        acts.st2();
        break;
      case 'KeyO':
      case 'KeyR':
        acts.ult();
        break;
    }
  });

  window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
  });

  function bindGlobalButtons() {
    const netHandlers = { executeAction: executeFighterAction, startOnlineMatch, applyHostState };
    const btnCreateRoom = document.getElementById('btn-create-room');
    const btnJoinRoom = document.getElementById('btn-join-room');
    const inputRoomCode = document.getElementById('input-room-code');

    if (btnCreateRoom && !btnCreateRoom.dataset.bound) {
      btnCreateRoom.dataset.bound = '1';
      btnCreateRoom.addEventListener('click', () => {
        if (window.NET) NET.createRoom(G, remoteKeys, netHandlers);
      });
    }
    if (btnJoinRoom && !btnJoinRoom.dataset.bound) {
      btnJoinRoom.dataset.bound = '1';
      btnJoinRoom.addEventListener('click', () => {
        if (window.NET) NET.joinRoom(G, remoteKeys, inputRoomCode ? inputRoomCode.value : '', netHandlers);
      });
    }

    const btnMenu = document.getElementById('btn-menu');
    const btnToMenu = document.getElementById('btn-to-menu');
    const btnRematch = document.getElementById('btn-rematch');

    function returnToMenu() {
      disconnectNet();
      G.mode = 'select';
      setBattleUiVisible(false);
      const sel = document.getElementById('select-screen');
      const go = document.getElementById('gameover-screen');
      if (sel) sel.classList.remove('hidden');
      if (go) go.classList.add('hidden');
      if (window.MENU) MENU.resetLobby();
    }

    if (btnMenu && !btnMenu.dataset.bound) {
      btnMenu.dataset.bound = '1';
      btnMenu.addEventListener('click', returnToMenu);
    }
    if (btnToMenu && !btnToMenu.dataset.bound) {
      btnToMenu.dataset.bound = '1';
      btnToMenu.addEventListener('click', returnToMenu);
    }
    if (btnRematch && !btnRematch.dataset.bound) {
      btnRematch.dataset.bound = '1';
      btnRematch.addEventListener('click', () => {
        blurActive();
        if (G.gameMode === 'online') {
          if (G.net.isHost && G.enemy) {
            startOnlineMatch(true, G.charId, G.enemy.charId);
            sendNet('host/start', { hostChar: G.charId, guestChar: G.enemy.charId });
          } else {
            sendNet('guest/rematch', {});
          }
        } else {
          startMatch(G.charId);
        }
      });
    }

    const btnFs = document.getElementById('btn-fullscreen');
    if (btnFs && !btnFs.dataset.bound) {
      btnFs.dataset.bound = '1';
      btnFs.addEventListener('click', () => {
        blurActive();
        const wrap = document.getElementById('game-wrap') || document.documentElement;
        if (!document.fullscreenElement) {
          if (wrap.requestFullscreen) wrap.requestFullscreen().catch(() => {});
        } else {
          if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
        }
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindGlobalButtons);
  } else {
    bindGlobalButtons();
  }

  setBattleUiVisible(false);
  window.addEventListener('resize', resize);
  resize();
  requestAnimationFrame(loop);
})();
