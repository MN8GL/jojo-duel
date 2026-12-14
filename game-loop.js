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
    G.itemSpawnTimer = 5;
    G.gravityDir = 0;
    G.gravityTimer = 0;
    G.currentTilt = 0;
    G.mihFlashAlpha = 0;
    G.droppedDisc = null;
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
    G.net.finalStateSent = false;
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

  function pushHostSnapshot(p1, enemy) {
    if (G.gameMode !== 'online' || !G.net.isHost || !G.net.connected || !window.NET) return;
    sendNet('host/state', {
      gravityDir: G.gravityDir || 0,
      gravityTimer: +(G.gravityTimer || 0).toFixed(2),
      host: NET.serializeFighter(p1, W, H, G.groundY),
      guest: NET.serializeFighter(enemy, W, H, G.groundY),
      items: G.items.map((it) => ({ nx: +(it.x / W).toFixed(4), type: it.type, taken: it.taken })),
      projectiles: G.projectiles.map((pr) => ({
        nx: +(pr.x / W).toFixed(4),
        ny: +((G.groundY - pr.y) / H).toFixed(4),
        vx: Math.round(pr.vx),
        vy: Math.round(pr.vy),
        type: pr.type,
        owner: pr.owner
      }))
    });
  }

  function updateGuestClient(dt) {
    const { p1, enemy } = G;

    if (p1.flash > 0) p1.flash = Math.max(0, p1.flash - dt);
    if (enemy.flash > 0) enemy.flash = Math.max(0, enemy.flash - dt);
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
        p1.vx = kA ? -flySpd : (kD ? flySpd : 0);
        p1.vy = (kW || kSp) ? -flySpd : (kS ? flySpd : 0);
        if (kA) p1.facing = -1;
        else if (kD) p1.facing = 1;
        p1.y = Math.max(120, Math.min(G.groundY, p1.y + p1.vy * dt));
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
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      if (pr.type !== 'bullet' && (G.gravityDir || 0) === 0) {
        pr.vy += 650 * dt;
      }
    }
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
      GAME_FIGHTERS.updatePucciEvolutionAndWorld(dt, W, H, fighterHelpers);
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
      const syncRate = NET.p2pReady ? 0.02 : 0.045;
      G.net.syncTimer += dt;
      if (G.net.syncTimer >= syncRate) {
        G.net.syncTimer = 0;
        pushHostSnapshot(p1, enemy);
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
        const modeTag = (window.NET && NET.p2pReady) ? 'P2P' : 'MQTT';
        parts.push(`ОНЛАЙН [${modeTag}] (${G.net.roomCode})`);
      }
      if (enemy.btdMarked) parts.push(`BTD: ${enemy.btdCountdown.toFixed(1)}с`);
      if (p1.btdMarked) parts.push(`ВНИМАНИЕ BTD: ${p1.btdCountdown.toFixed(1)}с`);
      if ((p1.discStolenTimer || 0) > 0) parts.push(`ДИСК УКРАДЕН: ${p1.discStolenTimer.toFixed(1)}с`);
      banner.textContent = parts.join(' • ');
    }
  }

  let lastTime = performance.now();

  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    if (G.mode === 'play') {
      updateFighters(dt);
      if (typeof EFFECTS !== 'undefined' && EFFECTS.update) EFFECTS.update(dt);
      updateHUD();
    }

    if (typeof RENDER !== 'undefined' && RENDER.drawScene) RENDER.drawScene(ctx, W, H, G);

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
