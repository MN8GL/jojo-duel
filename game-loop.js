(function () {
  const C = window.GAME_CORE;
  if (!C) return;

  const {
    canvas,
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

  // Создаём производительный 2D-контекст без лишнего alpha-композитинга страницы
  const ctx = canvas.getContext('2d', { alpha: false, desynchronized: true }) || C.ctx;

  const fighterHelpers = {
    maybeRebuildUI,
    interruptRemoteStand,
    dealDamageToTarget,
    detonateFighterBubble,
    applyExplosionKnockback,
    getCornerCoords
  };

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
    G.itemSpawnTimer = 3.0;
    G.gravityDir = 0;
    G.gravityTimer = 0;
    G.currentTilt = 0;
    G.mihFlashAlpha = 0;
    G.droppedDisc = null;
    if (G.resetTimeStop) G.resetTimeStop();
    G.vsIntroTimer = 3.0;
    G.net.firstSyncDone = false;
    G.net.finalStateSent = false;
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

    G.gravityDir = data.gravityDir || 0;
    G.gravityTimer = data.gravityTimer || 0;

    NET.applyFighterState(G.enemy, data.host, false, W, H, G.groundY, G.net.firstSyncDone);
    NET.applyFighterState(G.p1, data.guest, true, W, H, G.groundY, G.net.firstSyncDone);
    G.net.firstSyncDone = true;

    G.items = (data.items || []).map((it) => ({
      x: it.nx * W,
      y: G.groundY,
      type: it.type,
      taken: it.taken,
      beingPickedUp: Boolean(it.beingPickedUp)
    }));
    G.projectiles = (data.projectiles || []).map((pr) => ({
      x: pr.nx * W,
      y: G.groundY - pr.ny * H,
      vx: pr.vx,
      vy: pr.vy,
      rot: pr.rot || 0,
      rotSpeed: pr.rotSpeed || 0,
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
    G.itemSpawnTimer = 3.0;
    G.gravityDir = 0;
    G.gravityTimer = 0;
    G.currentTilt = 0;
    G.mihFlashAlpha = 0;
    G.droppedDisc = null;
    if (G.resetTimeStop) G.resetTimeStop();
    G.vsIntroTimer = 3.0;
    G.net.finalStateSent = false;
    G.net.lastUiKey = '';

    const pool = ['jolyne', 'kira', 'pucci', 'dio'].filter((id) => id !== G.charId);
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
  G.stepFighters = updateFighters;

  function pushHostSnapshot(p1, enemy) {
    if (G.gameMode !== 'online' || !G.net.isHost || !G.net.connected || !window.NET) return;
    sendNet('host/state', {
      gravityDir: G.gravityDir || 0,
      gravityTimer: +(G.gravityTimer || 0).toFixed(2),
      host: NET.serializeFighter(p1, W, H, G.groundY),
      guest: NET.serializeFighter(enemy, W, H, G.groundY),
      items: G.items.map((it) => ({ nx: +(it.x / W).toFixed(4), type: it.type, taken: it.taken, beingPickedUp: !!it.beingPickedUp })),
      projectiles: G.projectiles.map((pr) => ({
        nx: +(pr.x / W).toFixed(4),
        ny: +((G.groundY - pr.y) / H).toFixed(4),
        vx: Math.round(pr.vx),
        vy: Math.round(pr.vy),
        rot: +(pr.rot || 0).toFixed(2),
        rotSpeed: +(pr.rotSpeed || 0).toFixed(2),
        type: pr.type,
        owner: pr.owner
      }))
    });
  }

  function updateGuestClient(dt) {
    const { p1, enemy } = G;

    if (p1.flash > 0) p1.flash = Math.max(0, p1.flash - dt);
    if (enemy.flash > 0) enemy.flash = Math.max(0, enemy.flash - dt);
    if ((p1.attackCd || 0) > 0) p1.attackCd = Math.max(0, p1.attackCd - dt);
    if (p1.animTimer > 0) {
      p1.animTimer -= dt;
      if (p1.animTimer <= 0) p1.anim = 'idle';
    }
    if (p1.stand && p1.stand.animTimer > 0) {
      p1.stand.animTimer -= dt;
      if (p1.stand.animTimer <= 0) p1.stand.anim = 'idle';
    }

    const kA = Boolean(keys['KeyA'] || keys['ArrowLeft']);
    const kD = Boolean(keys['KeyD'] || keys['ArrowRight']);
    const kW = Boolean(keys['KeyW'] || keys['ArrowUp']);
    const kS = Boolean(keys['KeyS'] || keys['ArrowDown']);
    const kSp = Boolean(keys['Space']);
    const sig = `${kA ? 1 : 0}${kD ? 1 : 0}${kW ? 1 : 0}${kS ? 1 : 0}${kSp ? 1 : 0}`;

    const inputInterval = (window.NET && NET.p2pReady) ? 0.02 : 0.04;
    G.net.inputTimer += dt;
    if (sig !== G.net.lastKeySig || G.net.inputTimer >= inputInterval) {
      G.net.lastKeySig = sig;
      G.net.inputTimer = 0;
      sendNet('guest/keys', {
        keys: { KeyA: kA, KeyD: kD, KeyW: kW, KeyS: kS, Space: kSp }
      });
    }

    if (enemy._netX !== undefined) {
      const predictedX = enemy.x + (enemy._netVx || 0) * dt;
      enemy.x = predictedX + (enemy._netX - predictedX) * Math.min(1, dt * 18);
    }
    if (enemy._netY !== undefined) {
      const predictedY = enemy.y + (enemy._netVy || 0) * dt;
      enemy.y = predictedY + (enemy._netY - predictedY) * Math.min(1, dt * 18);
    }
    if (Math.abs(enemy._netVx || 0) > 5) {
      enemy.walkCycle = (enemy.walkCycle || 0) + dt * 10;
    }

    const isPucci = p1.charId === 'pucci';
    const st = p1.pucciStage || 1;
    const bubbleActive = p1.charId === 'kira' && Boolean(p1.stand.bubble);
    const canMove = (p1.choke || 0) <= 0 && (p1.suspended || 0) <= 0 && (p1.wsSleepTimer || 0) <= 0 && (p1.stand.btdPhase || 0) <= 0 && !bubbleActive;

    if (canMove) {
      if (p1.cmoonFlying) {
        const flySpd = 380;
        const gDir = G.gravityDir || 0;
        if (gDir !== 0 && G.getGravityLayout) {
          const layout = G.getGravityLayout(W, H);
          const dxM = (kW || kSp) ? -gDir * flySpd : (kS ? gDir * flySpd : 0);
          const dyM = kA ? (gDir === 1 ? flySpd : -flySpd) : (kD ? (gDir === 1 ? -flySpd : flySpd) : 0);
          if (kA) p1.facing = -1;
          else if (kD) p1.facing = 1;
          p1.vx = dxM;
          p1.vy = dyM;
          p1.x = Math.max(layout.leftWallX + 12, Math.min(layout.rightWallX - 12, p1.x + dxM * dt));
          p1.y = Math.max(layout.minWallY, Math.min(layout.maxWallY, p1.y + dyM * dt));
        } else {
          p1.vx = kA ? -flySpd : (kD ? flySpd : 0);
          p1.vy = (kW || kSp) ? -flySpd : (kS ? flySpd : 0);
          if (kA) p1.facing = -1;
          else if (kD) p1.facing = 1;
          p1.y = Math.max(110, Math.min(G.groundY, p1.y + p1.vy * dt));
        }
      } else {
        p1.blocking = Boolean(kS && p1.onGround && p1.anim === 'idle');
        if (!p1.blocking) {
          const mihSpdBonus = (isPucci && st === 3) ? Math.floor((p1.mihTime || 0) / 2) * 35 : 0;
          const spd = (p1.stand.active ? 360 : 290) + mihSpdBonus;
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
            if (p1.anim === 'idle') p1.facing = enemy.x >= p1.x ? 1 : -1;
          }
        } else {
          p1.vx = 0;
        }
      }
    } else {
      p1.vx = 0;
    }

    p1.x = Math.max(52, Math.min(W - 52, p1.x + p1.vx * dt));
    if (!p1.onGround && !p1.cmoonFlying) {
      p1.vy += 1800 * dt;
      p1.y += p1.vy * dt;
      if (p1.y >= G.groundY) {
        p1.y = G.groundY;
        p1.vy = 0;
        p1.onGround = true;
      }
    }

    for (let i = G.projectiles.length - 1; i >= 0; i--) {
      const pr = G.projectiles[i];
      const spec = G.getItemSpec ? G.getItemSpec(pr.type) : null;
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      if (pr.type !== 'bullet') {
        pr.rot = (pr.rot || 0) + (pr.rotSpeed || 0) * dt;
        if ((G.gravityDir || 0) === 0) {
          pr.vy += (spec ? spec.gravity : 650) * dt;
        }
      }
    }
  }

  function updateFighters(dt) {
    const p1 = G.p1;
    const enemy = G.enemy;
    if (!p1 || !enemy) return;

    if ((G.vsIntroTimer || 0) > 0) {
      G.vsIntroTimer = Math.max(0, G.vsIntroTimer - dt);
      p1.vx = 0;
      p1.vy = 0;
      p1.kbVx = 0;
      p1.blocking = false;
      enemy.vx = 0;
      enemy.vy = 0;
      enemy.kbVx = 0;
      enemy.blocking = false;
      return;
    }

    if (G.mihFlashAlpha > 0) {
      G.mihFlashAlpha = Math.max(0, G.mihFlashAlpha - dt * 1.4);
    }

    // Таймеры и волны Остановки Времени Дио (гарантированное завершение даже во время других способностей)
    if (G.timeStop) {
      if (G.timeStop.waveIn > 0) G.timeStop.waveIn = Math.max(0, G.timeStop.waveIn - dt * 1.9);
      if (G.timeStop.waveOut > 0) G.timeStop.waveOut = Math.max(0, G.timeStop.waveOut - dt * 1.9);
      if (G.timeStop.rewindTimer > 0) G.timeStop.rewindTimer = Math.max(0, G.timeStop.rewindTimer - dt);
      if (G.timeStop.active && !G.timeStop.isUlt) {
        G.timeStop.timer -= dt;
        if (G.timeStop.timer <= 0) {
          if (G.endTimeStop) G.endTimeStop(true);
        }
      }
    }

    const worldFrozen = Boolean(G.timeStop && G.timeStop.active);

    if (!worldFrozen && (G.gravityTimer || 0) > 0) {
      G.gravityTimer -= dt;
      if (G.gravityTimer <= 0) {
        G.gravityTimer = 0;
        G.gravityDir = 0;
        if (G.pucciQuest) G.pucciQuest.gravObjects = [];
        [p1, enemy].forEach((f) => {
          f.vx = 0;
          f.kbVx = 0;
          f.x = Math.max(52, Math.min(W - 52, f.x));
          f.y = Math.max(110, Math.min(G.groundY, f.y));
          if (f.y < G.groundY - 5 && !f.cmoonFlying) {
            f.onGround = false;
            f.vy = 0;
          } else if (!f.cmoonFlying) {
            f.y = G.groundY;
            f.onGround = true;
          }
        });
      }
    }

    if (p1.hp <= 0 || enemy.hp <= 0) {
      G.gravityDir = 0;
      G.gravityTimer = 0;
      const keepRemnant = G.dioRoadRollerRemnant && !G.dioRoadRollerRemnant.fadeOut ? G.dioRoadRollerRemnant : null;
      if (G.resetTimeStop) G.resetTimeStop();
      if (keepRemnant) G.dioRoadRollerRemnant = keepRemnant;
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
        f.mihDashTimer = 0;
        f.attackCd = 0;
        f.dioOffscreen = false;
        f.dioSign = null;
        f.dioBarrage = null;
        f.dioKnifeJump = 0;
        f.dioRoadRoller = null;
        f.dioBlood = null;
        f.roadRollerTrapped = 0;
        f.roadRollerClicks = 0;
        if (f.pickup && G.cancelFighterPickup) G.cancelFighterPickup(f);
        if (f.stand) {
          f.stand.active = false;
          f.stand.mode = 0;
          f.stand.remoteActive = false;
          f.stand.remoteMode = '';
          f.stand.remoteTimer = 0;
          f.stand.remoteStunTimer = 0;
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

      if (G.gameMode === 'online' && G.net.isHost && !G.net.finalStateSent) {
        G.net.finalStateSent = true;
        pushHostSnapshot(p1, enemy);
        setTimeout(() => pushHostSnapshot(p1, enemy), 120);
      }
      return;
    }

    G.net.uiCooldown = Math.max(0, G.net.uiCooldown - dt);

    if (G.gameMode === 'online' && !G.net.isHost) {
      updateGuestClient(dt);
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

    if (window.GAME_FIGHTERS) {
      if (!worldFrozen) GAME_FIGHTERS.updatePucciEvolutionAndWorld(dt, W, H, fighterHelpers);
      GAME_FIGHTERS.updateSingleFighter(p1, enemy, dt, keys, true, W, H, fighterHelpers);
    }

    if (G.gameMode === 'online' && G.net.isHost) {
      if (window.GAME_FIGHTERS) {
        GAME_FIGHTERS.updateSingleFighter(enemy, p1, dt, remoteKeys, false, W, H, fighterHelpers);
      }
    } else if (G.gameMode === 'bot') {
      if (window.GAME_FIGHTERS) {
        GAME_FIGHTERS.updateSingleFighter(enemy, p1, dt, null, false, W, H, fighterHelpers);
      }
      if (typeof COMBAT !== 'undefined' && COMBAT.updateBot) COMBAT.updateBot(G, dt);
    } else if (G.gameMode === 'dummy') {
      if (window.GAME_FIGHTERS) {
        GAME_FIGHTERS.updateSingleFighter(enemy, p1, dt, null, false, W, H, fighterHelpers);
      }
      enemy.vx = 0;
      if (enemy.hp < 1000) enemy.hp = enemy.maxHp;
    }

    if (!worldFrozen) {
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
    }

    if (!worldFrozen) {
      for (let i = G.projectiles.length - 1; i >= 0; i--) {
        const pr = G.projectiles[i];
        if (pr.hitDone) {
          G.projectiles.splice(i, 1);
          continue;
        }
        const spec = G.getItemSpec ? G.getItemSpec(pr.type) : null;
        pr.x += pr.vx * dt;
        pr.y += pr.vy * dt;
        if (pr.type !== 'bullet') {
          pr.rot = (pr.rot || 0) + (pr.rotSpeed || 0) * dt;
          if ((G.gravityDir || 0) === 0) {
            const grav = pr.gravity !== undefined ? pr.gravity : (spec ? spec.gravity : 650);
            pr.vy += grav * dt;
          }
        }

        const target = pr.owner === 'p1' ? enemy : p1;
        const attacker = pr.owner === 'p1' ? p1 : enemy;
        const hitDistX = pr.type === 'bullet' ? 28 : (spec ? spec.hitRadiusX : 35);
        const hitDistY = pr.type === 'bullet' ? 55 : (spec ? spec.hitRadiusY : 55);
        const halfH = pr.type === 'bullet' ? 3 : (spec ? spec.halfH : 6);

        if (Math.abs(pr.x - target.x) < hitDistX && Math.abs(pr.y - (target.y - 65)) < hitDistY) {
          pr.hitDone = true;
          const dmg = pr.type === 'bullet' ? 90 : (spec ? spec.damage : (pr.type === 'brick' ? 55 : 40));
          const isHeavy = pr.type === 'crate';
          const hitCol = pr.type === 'bullet' ? '#fde047' : (pr.type === 'crate' ? '#d4a373' : '#c85a3a');
          dealDamageToTarget(attacker, target, dmg, pr.x, pr.y, hitCol, false);
          if (isHeavy) {
            applyExplosionKnockback(target, pr.x, spec ? spec.knockback : 360);
          }
          if (window.EFFECTS) {
            if (pr.type === 'crate' && EFFECTS.addCrateShatter) {
              EFFECTS.addCrateShatter(pr.x, pr.y, pr.vx, pr.vy);
            } else if (pr.type === 'brick' && EFFECTS.addBrickShatter) {
              EFFECTS.addBrickShatter(pr.x, pr.y, pr.vx, pr.vy);
            }
          }
          G.projectiles.splice(i, 1);
          continue;
        }

        const hitGround = pr.y + halfH >= G.groundY;
        const hitWall = pr.x < 18 || pr.x > W - 18;
        if (hitGround || hitWall) {
          if (window.EFFECTS) {
            const sx = Math.max(22, Math.min(W - 22, pr.x));
            const sy = Math.min(G.groundY - 4, pr.y);
            if (pr.type === 'crate' && EFFECTS.addCrateShatter) {
              EFFECTS.addCrateShatter(sx, sy, pr.vx, pr.vy);
            } else if (pr.type === 'brick' && EFFECTS.addBrickShatter) {
              EFFECTS.addBrickShatter(sx, sy, pr.vx, pr.vy);
            }
          }
          G.projectiles.splice(i, 1);
        }
      }
    }

    // Ножи Дио: плавно занимают позиции вокруг врага, замирают до окончания ОВ, затем синхронно ускоряются к цели (65 урона каждый)
    if (G.dioKnives && G.dioKnives.length > 0) {
      for (let i = G.dioKnives.length - 1; i >= 0; i--) {
        const kn = G.dioKnives[i];
        if (kn.frozen) {
          if ((kn.spawnProg || 0) < 1) {
            kn.spawnProg = Math.min(1, (kn.spawnProg || 0) + dt * 4.4);
            const ease = 1 - Math.pow(1 - kn.spawnProg, 3);
            kn.x = kn.startX + (kn.targetX - kn.startX) * ease;
            kn.y = kn.startY + (kn.targetY - kn.startY) * ease;
          }
          continue;
        }
        kn.accel = Math.min(1.4, (kn.accel || 0.55) + dt * 5.0);
        kn.x += kn.vx * kn.accel * dt;
        kn.y += kn.vy * kn.accel * dt;
        const target = kn.owner === 'p1' ? enemy : p1;
        const attacker = kn.owner === 'p1' ? p1 : enemy;
        if (!kn.hitDone && target && target.hp > 0 && Math.abs(kn.x - target.x) < 34 && Math.abs(kn.y - (target.y - 65)) < 64) {
          kn.hitDone = true;
          dealDamageToTarget(attacker, target, kn.dmg || 65, kn.x, kn.y, '#e2e8f0', false);
          if (window.EFFECTS) EFFECTS.addSlash(kn.x, kn.y, kn.vx >= 0 ? 1 : -1, '#e2e8f0', false);
          const removed = G.dioKnives.splice(i, 1)[0];
          if (G.releaseDioKnife) G.releaseDioKnife(removed);
          continue;
        }
        if (kn.y >= G.groundY || kn.x < -60 || kn.x > W + 60 || kn.y < -120) {
          const removed = G.dioKnives.splice(i, 1)[0];
          if (G.releaseDioKnife) G.releaseDioKnife(removed);
        }
      }
    }

    // Целый асфальтоукладчик после завершения Road Roller (не разрушается!)
    if (G.dioRoadRollerRemnant) {
      const rem = G.dioRoadRollerRemnant;
      if (rem.fadeOut) {
        rem.timer -= dt;
        rem.x -= (rem.facing || 1) * 42 * dt;
        rem.alpha = Math.max(0, rem.timer / Math.max(0.1, rem.maxTimer || 1.4));
        if (rem.timer <= 0) {
          G.dioRoadRollerRemnant = null;
        }
      }
    }

    // Отброшенное тело Джозефа после трансформации High DIO: летит по дуге и рассыпается
    if (G.dioJosephBody) {
      const jb = G.dioJosephBody;
      jb.timer -= dt;
      jb.x += jb.vx * dt;
      jb.y += jb.vy * dt;
      jb.vy += 880 * dt;
      jb.rot += jb.vr * dt;
      if (jb.y >= G.groundY - 12 || jb.x < 24 || jb.x > W - 24 || jb.timer <= 0) {
        if (window.EFFECTS && EFFECTS.addJosephShatter) {
          EFFECTS.addJosephShatter(Math.max(24, Math.min(W - 24, jb.x)), Math.min(G.groundY - 10, jb.y));
        }
        G.dioJosephBody = null;
      }
    }

    if (!worldFrozen) G.itemSpawnTimer -= dt;
    if (G.itemSpawnTimer <= 0) {
      G.itemSpawnTimer = 7.5;
      const activeItems = G.items.filter((it) => !it.taken && !it.beingPickedUp);
      if (activeItems.length < 3) {
        const hasCrate = activeItems.some((it) => it.type === 'crate');
        const hasBrick = activeItems.some((it) => it.type === 'brick');
        let nextType = Math.random() < 0.5 ? 'crate' : 'brick';
        if (!hasCrate && hasBrick) nextType = 'crate';
        else if (hasCrate && !hasBrick) nextType = 'brick';

        let spawnX = Math.round(W * (0.2 + Math.random() * 0.6));
        for (let attempt = 0; attempt < 5; attempt++) {
          const cand = Math.round(W * (0.18 + Math.random() * 0.64));
          if (!activeItems.some((it) => Math.abs(it.x - cand) < 70)) {
            spawnX = cand;
            break;
          }
        }
        G.items.push({
          x: spawnX,
          y: G.groundY,
          type: nextType,
          taken: false,
          beingPickedUp: false
        });
      }
    }

    if (G.gameMode === 'online' && G.net.isHost && G.net.connected && window.NET) {
      const syncRate = NET.p2pReady ? 0.02 : 0.045;
      G.net.syncTimer += dt;
      if (G.net.syncTimer >= syncRate) {
        G.net.syncTimer = 0;
        pushHostSnapshot(p1, enemy);
      }
    }
  }

  let _hudCache = {};
  function setTextCached(id, val) {
    if (_hudCache[id] === val) return;
    _hudCache[id] = val;
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  }
  function setWidthCached(id, val) {
    if (_hudCache[id] === val) return;
    _hudCache[id] = val;
    const el = document.getElementById(id);
    if (el) el.style.width = val;
  }

  function updateHUD() {
    const p1 = G.p1;
    const enemy = G.enemy;
    if (!p1 || !enemy) return;

    setTextCached('p1-name', p1.name);
    setTextCached('p1-hp-text', `${Math.ceil(p1.hp)} / ${p1.maxHp}`);
    setWidthCached('p1-hp-bar', `${Math.max(0, (p1.hp / p1.maxHp) * 100).toFixed(1)}%`);

    if (p1.charId === 'pucci' && (p1.pucciStage || 1) === 3) {
      if ((p1.mihAwakenTimer || 0) > 0) {
        setTextCached('p1-stamina-text', 'MADE IN HEAVEN!');
        setWidthCached('p1-stamina-bar', '100%');
        setTextCached('p1-ult-text', `ПРОБУЖДЕНИЕ: ${p1.mihAwakenTimer.toFixed(1)}с`);
        setWidthCached('p1-ult-bar', `${(((4.0 - p1.mihAwakenTimer) / 4.0) * 100).toFixed(1)}%`);
      } else {
        setTextCached('p1-stamina-text', `УСКОРЕНИЕ: ${Math.floor(p1.mihTime || 0)}/25с`);
        setWidthCached('p1-stamina-bar', `${Math.min(100, ((p1.mihTime || 0) / 25) * 100).toFixed(1)}%`);
        setTextCached('p1-ult-text', (p1.mihTime || 0) >= 14 ? 'РЫВКИ АКТИВНЫ' : `ЖДИТЕ 14с (${Math.floor(p1.mihTime || 0)}с)`);
        setWidthCached('p1-ult-bar', `${Math.min(100, ((p1.mihTime || 0) / 14) * 100).toFixed(1)}%`);
      }
    } else {
      setTextCached('p1-stamina-text', `${p1.stand.stamina.toFixed(1)}s`);
      setWidthCached('p1-stamina-bar', `${((p1.stand.stamina / p1.stand.maxStamina) * 100).toFixed(1)}%`);

      const ultClamped = Math.min(p1.hits, p1.ultReq);
      if (p1.charId === 'dio' && G.canDioBloodDrain && G.canDioBloodDrain(p1)) {
        setTextCached('p1-ult-text', 'КРОВЬ ДЖОЗЕФА [O/R]');
        setWidthCached('p1-ult-bar', '100%');
      } else {
        setTextCached('p1-ult-text', ultClamped >= p1.ultReq ? 'ГОТОВО [O/R]' : `${ultClamped} / ${p1.ultReq}`);
        setWidthCached('p1-ult-bar', `${((ultClamped / p1.ultReq) * 100).toFixed(1)}%`);
      }
    }

    setTextCached('enemy-name', enemy.name);
    setTextCached('enemy-hp-text', `${Math.ceil(enemy.hp)} / ${enemy.maxHp}`);
    setWidthCached('enemy-hp-bar', `${Math.max(0, (enemy.hp / enemy.maxHp) * 100).toFixed(1)}%`);
    setWidthCached('enemy-stamina-bar', `${((enemy.stand.stamina / enemy.stand.maxStamina) * 100).toFixed(1)}%`);

    const parts = [];
    if (G.gameMode === 'online' && G.net.roomCode) {
      const modeTag = (window.NET && NET.p2pReady) ? 'P2P' : 'MQTT';
      parts.push(`ОНЛАЙН [${modeTag}] (${G.net.roomCode})`);
    }
    if (enemy.btdMarked) parts.push(`BTD: ${enemy.btdCountdown.toFixed(1)}с`);
    if (p1.btdMarked) parts.push(`ВНИМАНИЕ BTD: ${p1.btdCountdown.toFixed(1)}с`);
    if ((p1.discStolenTimer || 0) > 0) parts.push(`ДИСК УКРАДЕН: ${p1.discStolenTimer.toFixed(1)}с`);
    if (G.timeStop && G.timeStop.active && !G.timeStop.isUlt) {
      parts.push(`ZA WARUDO: ${Math.max(0, G.timeStop.timer).toFixed(1)}с`);
    }
    if ((p1.roadRollerTrapped || 0) > 0) {
      parts.push(`ROAD ROLLER! ЖМИ [J/K]: ${p1.roadRollerClicks || 0}/${p1.roadRollerReq || 25} (${p1.roadRollerTrapped.toFixed(1)}с)`);
    } else if ((enemy.roadRollerTrapped || 0) > 0) {
      parts.push(`ROAD ROLLER: ${enemy.roadRollerClicks || 0}/${enemy.roadRollerReq || 25} (${enemy.roadRollerTrapped.toFixed(1)}с)`);
    }
    setTextCached('status-banner', parts.join(' • '));
  }

  function updateEffectsWithCap(dt) {
    if (typeof EFFECTS === 'undefined') return;
    if (EFFECTS.sparks && EFFECTS.sparks.length > 36) EFFECTS.sparks.splice(0, EFFECTS.sparks.length - 36);
    if (EFFECTS.blood && EFFECTS.blood.length > 34) EFFECTS.blood.splice(0, EFFECTS.blood.length - 34);
    if (EFFECTS.oraFists && EFFECTS.oraFists.length > 14) EFFECTS.oraFists.splice(0, EFFECTS.oraFists.length - 14);
    if (EFFECTS.waves && EFFECTS.waves.length > 10) EFFECTS.waves.splice(0, EFFECTS.waves.length - 10);
    if (EFFECTS.slashes && EFFECTS.slashes.length > 12) EFFECTS.slashes.splice(0, EFFECTS.slashes.length - 12);
    if (EFFECTS.debris && EFFECTS.debris.length > 64) EFFECTS.debris.splice(0, EFFECTS.debris.length - 64);
    if (EFFECTS.dust && EFFECTS.dust.length > 36) EFFECTS.dust.splice(0, EFFECTS.dust.length - 36);
    const worldFrozen = Boolean(G.timeStop && G.timeStop.active);
    if (EFFECTS.update) EFFECTS.update(dt, worldFrozen);
  }

  let lastTime = performance.now();

  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    if (G.mode === 'play') {
      updateFighters(dt);
      updateEffectsWithCap(dt);
      updateHUD();
      if (typeof RENDER !== 'undefined' && RENDER.drawScene) RENDER.drawScene(ctx, W, H, G);

      if ((G.vsIntroTimer || 0) <= 0) {
        if (window.EFFECTS && EFFECTS.drawItemStringPull) {
          EFFECTS.drawItemStringPull(ctx, G.p1);
          EFFECTS.drawItemStringPull(ctx, G.enemy);
        }
      }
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
    if (e.repeat || (G.vsIntroTimer || 0) > 0) return;

    switch (e.code) {
      case 'KeyW':
      case 'Space': acts.jump(); break;
      case 'KeyJ': acts.punch(); break;
      case 'KeyK': acts.kick(); break;
      case 'KeyE': acts.item(); break;
      case 'KeyQ': acts.st1(); break;
      case 'KeyU': acts.sp1(); break;
      case 'KeyI': acts.sp2(); break;
      case 'KeyX': acts.st2(); break;
      case 'KeyO':
      case 'KeyR': acts.ult(); break;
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
      if (G.resetTimeStop) G.resetTimeStop();
      G.mode = 'select';
      G.vsIntroTimer = 0;
      _hudCache = {};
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
        _hudCache = {};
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
