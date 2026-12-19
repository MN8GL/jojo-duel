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

  let W = (window.G && G.viewW) || window.innerWidth;
  let H = (window.G && G.viewH) || window.innerHeight;
  let groundRatio = 0.82;

  function resize() {
    const prevW = W || window.innerWidth;
    const vp = (window.G && G.computeLogicalViewport)
      ? G.computeLogicalViewport()
      : { cssW: window.innerWidth, cssH: window.innerHeight, viewW: window.innerWidth, viewH: window.innerHeight, isCompact: false, groundRatio: 0.82 };
    W = vp.viewW;
    H = vp.viewH;
    groundRatio = vp.groundRatio;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(vp.cssW * dpr));
    canvas.height = Math.max(1, Math.round(vp.cssH * dpr));
    if (window.G) {
      G.viewW = W;
      G.viewH = H;
      G.isMobileLayout = vp.isCompact;
      G.groundY = Math.round(H * groundRatio);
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

  function startOnlineMatch(isHost, myChar, oppChar, matchId) {
    blurActive();
    for (const k in keys) keys[k] = false;
    for (const k in remoteKeys) remoteKeys[k] = false;

    G.gameMode = 'online';
    G.mode = 'play';
    G.charId = myChar;
    G.groundY = Math.round(H * groundRatio);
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
    G.dioKnives = [];
    G.dioJosephBody = null;
    G.dioRoadRollerRemnant = null;
    G.dioCamZoom = 0;
    G.matchElapsed = 0;
    G.requiemArrowSpawned = false;
    G.requiemArrow = null;
    G.giornoButterflies = [];
    G.giornoSnakes = [];
    G.giornoPiranhas = [];
    G.giornoSlowState = null;
    G.gerLoop = null;
    if (G.resetTimeStop) G.resetTimeStop();
    if (G.resetGiornoWorldState) G.resetGiornoWorldState();
    G.vsIntroTimer = 3.0;

    const mId = matchId || ('m_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6));
    G.net.matchId = mId;
    G.net.firstSyncDone = false;
    G.net.finalStateSent = false;
    G.net.lastUiKey = '';
    G.net.pendingEvents = [];
    G.net.nextEventId = 1;
    G.net.dirtyState = false;
    G.net.lastSnapshotSig = '';
    G.net.idleSyncTimer = 0;
    G.net.opponentLeft = false;
    if (window.NET) NET.resetSeqs(mId);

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
    if (data.vsIntroTimer !== undefined) G.vsIntroTimer = data.vsIntroTimer;
    if (data.mihFlashAlpha !== undefined) G.mihFlashAlpha = data.mihFlashAlpha;
    if (data.dioCamZoom !== undefined) G.dioCamZoom = data.dioCamZoom;
    G.droppedDisc = data.droppedDisc ? { x: data.droppedDisc.nx * W } : null;

    if (G.timeStop) {
      if (data.ts) {
        const wasActive = !!G.timeStop.active;
        G.timeStop.active = !!data.ts.active;
        G.timeStop.owner = data.ts.owner === 'host' ? G.enemy : (data.ts.owner === 'guest' ? G.p1 : null);
        G.timeStop.timer = data.ts.timer || 0;
        G.timeStop.maxTimer = data.ts.maxTimer || 5;
        G.timeStop.baseDuration = data.ts.baseDuration || 5;
        G.timeStop.elapsed = data.ts.elapsed || 0;
        G.timeStop.introTimer = data.ts.introTimer || 0;
        G.timeStop.waveInDur = data.ts.waveInDur || 3.0;
        G.timeStop.waveIn = data.ts.waveIn || 0;
        G.timeStop.waveOut = data.ts.waveOut || 0;
        G.timeStop.rewindTimer = data.ts.rewindTimer || 0;
        G.timeStop.isUlt = !!data.ts.isUlt;
        G.timeStop.originX = (data.ts.ox !== undefined ? data.ts.ox * W : (G.timeStop.owner ? G.timeStop.owner.x : W * 0.5));
        G.timeStop.originY = (data.ts.oy !== undefined ? (G.groundY - data.ts.oy * H) : (G.timeStop.owner ? G.timeStop.owner.y - 70 : G.groundY - 70));
        if (!wasActive && G.timeStop.active && window.SOUND && SOUND.playTimeStop) {
          SOUND.playTimeStop(G.timeStop.owner ? G.timeStop.owner.dioHighForm : false);
        } else if (wasActive && !G.timeStop.active && window.SOUND && SOUND.playTimeResume) {
          SOUND.playTimeResume();
        }
      } else if (G.timeStop.active) {
        G.timeStop.active = false;
        G.timeStop.owner = null;
        if (window.SOUND && SOUND.playTimeResume) SOUND.playTimeResume();
      }
    }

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

    G.dioKnives = (data.knives || []).map((kn) => ({
      x: kn.nx * W,
      y: G.groundY - kn.ny * H,
      vx: kn.vx || 0,
      vy: kn.vy || 0,
      rot: kn.rot || 0,
      frozen: !!kn.frozen,
      accel: kn.accel || 0.55,
      owner: kn.owner === 'host' ? 'enemy' : 'p1'
    }));

    G.dioRoadRollerRemnant = data.remnant ? {
      x: data.remnant.nx * W,
      y: G.groundY - data.remnant.ny * H,
      facing: data.remnant.facing || 1,
      fadeOut: !!data.remnant.fadeOut,
      timer: data.remnant.timer || 0,
      maxTimer: data.remnant.maxTimer || 1.4,
      alpha: data.remnant.alpha !== undefined ? data.remnant.alpha : 1
    } : null;

    G.dioJosephBody = data.joseph ? {
      x: data.joseph.nx * W,
      y: G.groundY - data.joseph.ny * H,
      vx: 0,
      vy: 0,
      vr: 0,
      rot: data.joseph.rot || 0,
      timer: 1
    } : null;

    if (data.pq && G.pucciQuest) {
      G.pucciQuest.bone = data.pq.bone ? { x: data.pq.bone.nx * W } : null;
      G.pucciQuest.ritualZone = data.pq.rz ? { x: data.pq.rz.nx * W } : null;
      G.pucciQuest.greenBaby = data.pq.gb ? { x: data.pq.gb.nx * W } : null;
      G.pucciQuest.skyBeam = data.pq.sb ? { x: data.pq.sb.nx * W, targetY: 145, life: data.pq.sb.life || 5 } : null;
      G.pucciQuest.gravObjects = (data.pq.go || []).map((o) => ({
        type: o.type,
        x: o.nx * W,
        y: G.groundY - o.ny * H,
        rot: o.rot || 0,
        dir: o.dir || 1
      }));
    }

    G.giornoButterflies = (data.gbf || []).map((b) => ({
      x: b.nx * W,
      y: G.groundY - b.ny * H,
      phase: b.phase || 0,
      life: b.life || 5
    }));
    G.giornoSnakes = (data.gsn || []).map((s) => ({
      x: s.nx * W,
      y: G.groundY - s.ny * H,
      vx: s.vx || 0,
      vy: s.vy || 0,
      phase: s.phase || 'chase',
      morphRatio: s.morphRatio !== undefined ? s.morphRatio : 1
    }));
    G.giornoPiranhas = (data.gpr || []).map((p) => ({
      x: p.nx * W,
      y: G.groundY - p.ny * H,
      vx: p.vx || 0,
      vy: p.vy || 0,
      biteAnim: p.biteAnim || 0
    }));

    if (data.gslow && data.gslow.active) {
      const slowOwner = data.gslow.owner === 'host' ? G.enemy : G.p1;
      const slowTarget = slowOwner === G.enemy ? G.p1 : G.enemy;
      G.giornoSlowState = {
        active: true,
        owner: slowOwner,
        target: slowTarget,
        hitsRemaining: data.gslow.hitsRemaining || 0,
        bodyX: (data.gslow.bx || 0.5) * W,
        bodyY: G.groundY - (data.gslow.by || 0) * H,
        bodyFacing: data.gslow.bf || 1
      };
    } else {
      G.giornoSlowState = null;
    }

    if (data.gerLoop && data.gerLoop.active) {
      const gOwner = data.gerLoop.owner === 'host' ? G.enemy : G.p1;
      const gVictim = gOwner === G.enemy ? G.p1 : G.enemy;
      G.gerLoop = {
        active: true,
        gerOwner: gOwner,
        victim: gVictim,
        timer: data.gerLoop.timer || 1
      };
    } else {
      G.gerLoop = null;
    }

    G.requiemArrow = data.rArr ? {
      active: !!data.rArr.active,
      state: data.rArr.state || 'landed',
      x: data.rArr.nx * W,
      y: G.groundY - data.rArr.ny * H,
      rot: data.rArr.rot || 0,
      destroyed: !!data.rArr.destroyed,
      pickedUpBy: data.rArr.pickedUpBy ? (data.rArr.pickedUpBy === 'host' ? G.enemy : G.p1) : null
    } : null;

    if (data.events && data.events.length > 0 && window.EFFECTS) {
      for (let i = 0; i < data.events.length; i++) {
        const ev = data.events[i];
        if (!ev || ev.id <= NET._lastEventId) continue;
        NET._lastEventId = ev.id;
        if (ev.type === 'hit') {
          const ex = (ev.nx !== undefined ? ev.nx : 0.5) * W;
          const ey = G.groundY - (ev.ny !== undefined ? ev.ny : 0.1) * H;
          if (ev.heavy) EFFECTS.addExplosion(ex, ey, ev.color || '#ffffff', 95);
          else EFFECTS.addHitSpark(ex, ey, ev.color || '#ffffff');
        }
      }
    }

    maybeRebuildUI(false);
  }

  function startMatch(selectedChar) {
    blurActive();
    disconnectNet();
    for (const k in keys) keys[k] = false;

    G.charId = selectedChar || G.charId;
    G.mode = 'play';
    G.groundY = Math.round(H * groundRatio);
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
    if (G.resetGiornoWorldState) G.resetGiornoWorldState();
    G.vsIntroTimer = 3.0;
    G.net.finalStateSent = false;
    G.net.lastUiKey = '';

    const pool = ['jolyne', 'kira', 'pucci', 'dio', 'giorno'].filter((id) => id !== G.charId);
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

  function pushHostSnapshot(p1, enemy, force) {
    if (G.gameMode !== 'online' || !G.net.isHost || !window.NET) return;
    if (!G.net.connected && !NET.p2pReady) return;

    const hostSer = NET.serializeFighter(p1, W, H, G.groundY);
    const guestSer = NET.serializeFighter(enemy, W, H, G.groundY);
    const events = (G.net.pendingEvents && G.net.pendingEvents.length > 0) ? G.net.pendingEvents.slice() : null;
    if (events) G.net.pendingEvents.length = 0;

    const sig = `${hostSer.nx}|${hostSer.ny}|${hostSer.anim}|${hostSer.aSeq}|${hostSer.hp}|${hostSer.stand.active}|${hostSer.stand.aSeq}|${guestSer.nx}|${guestSer.ny}|${guestSer.anim}|${guestSer.aSeq}|${guestSer.hp}|${guestSer.stand.active}|${guestSer.stand.aSeq}|${G.gravityDir || 0}|${G.items.length}|${G.projectiles.length}|${G.dioKnives.length}|${G.timeStop && G.timeStop.active ? 1 : 0}`;
    if (!force && !events && !G.net.dirtyState && sig === G.net.lastSnapshotSig && (G.net.idleSyncTimer || 0) < 0.22) {
      return;
    }
    G.net.lastSnapshotSig = sig;
    G.net.dirtyState = false;
    G.net.idleSyncTimer = 0;

    const payload = {
      seq: ++NET._txStateSeq,
      matchId: G.net.matchId || '',
      gravityDir: G.gravityDir || 0,
      gravityTimer: +(G.gravityTimer || 0).toFixed(2),
      vsIntroTimer: +(G.vsIntroTimer || 0).toFixed(2),
      mihFlashAlpha: +(G.mihFlashAlpha || 0).toFixed(2),
      dioCamZoom: +(G.dioCamZoom || 0).toFixed(2),
      host: hostSer,
      guest: guestSer,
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
    };

    if (G.droppedDisc) payload.droppedDisc = { nx: +(G.droppedDisc.x / W).toFixed(4) };
    if (G.timeStop && (G.timeStop.active || G.timeStop.waveIn > 0 || G.timeStop.waveOut > 0 || G.timeStop.rewindTimer > 0)) {
      payload.ts = {
        active: !!G.timeStop.active,
        owner: G.timeStop.owner === p1 ? 'host' : (G.timeStop.owner === enemy ? 'guest' : null),
        timer: +(G.timeStop.timer || 0).toFixed(2),
        maxTimer: G.timeStop.maxTimer || 5,
        baseDuration: G.timeStop.baseDuration || 5,
        elapsed: +(G.timeStop.elapsed || 0).toFixed(2),
        introTimer: +(G.timeStop.introTimer || 0).toFixed(2),
        waveInDur: G.timeStop.waveInDur || 3.0,
        waveIn: +(G.timeStop.waveIn || 0).toFixed(3),
        waveOut: +(G.timeStop.waveOut || 0).toFixed(3),
        rewindTimer: +(G.timeStop.rewindTimer || 0).toFixed(2),
        isUlt: !!G.timeStop.isUlt,
        ox: +((G.timeStop.originX || p1.x) / W).toFixed(4),
        oy: +((G.groundY - (G.timeStop.originY || p1.y - 70)) / H).toFixed(4)
      };
    }
    if (G.dioKnives && G.dioKnives.length > 0) {
      payload.knives = G.dioKnives.map((kn) => ({
        nx: +(kn.x / W).toFixed(4),
        ny: +((G.groundY - kn.y) / H).toFixed(4),
        vx: Math.round(kn.vx || 0),
        vy: Math.round(kn.vy || 0),
        rot: +(kn.rot || 0).toFixed(2),
        frozen: !!kn.frozen,
        accel: +(kn.accel || 0.55).toFixed(2),
        owner: kn.owner === 'p1' ? 'host' : 'guest'
      }));
    }
    if (G.dioRoadRollerRemnant) {
      const r = G.dioRoadRollerRemnant;
      payload.remnant = {
        nx: +(r.x / W).toFixed(4),
        ny: +((G.groundY - r.y) / H).toFixed(4),
        facing: r.facing || 1,
        fadeOut: !!r.fadeOut,
        timer: +(r.timer || 0).toFixed(2),
        maxTimer: r.maxTimer || 1.4,
        alpha: +(r.alpha !== undefined ? r.alpha : 1).toFixed(2)
      };
    }
    if (G.dioJosephBody) {
      payload.joseph = {
        nx: +(G.dioJosephBody.x / W).toFixed(4),
        ny: +((G.groundY - G.dioJosephBody.y) / H).toFixed(4),
        rot: +(G.dioJosephBody.rot || 0).toFixed(2)
      };
    }
    if (G.pucciQuest) {
      const q = G.pucciQuest;
      if (q.bone || q.ritualZone || q.greenBaby || q.skyBeam || (q.gravObjects && q.gravObjects.length > 0)) {
        payload.pq = {
          bone: q.bone ? { nx: +(q.bone.x / W).toFixed(4) } : null,
          rz: q.ritualZone ? { nx: +(q.ritualZone.x / W).toFixed(4) } : null,
          gb: q.greenBaby ? { nx: +(q.greenBaby.x / W).toFixed(4) } : null,
          sb: q.skyBeam ? { nx: +(q.skyBeam.x / W).toFixed(4), life: +q.skyBeam.life.toFixed(1) } : null,
          go: (q.gravObjects || []).map((o) => ({
            type: o.type,
            nx: +(o.x / W).toFixed(4),
            ny: +((G.groundY - o.y) / H).toFixed(4),
            rot: +(o.rot || 0).toFixed(2),
            dir: o.dir || 1
          }))
        };
      }
    }
    if (G.giornoButterflies && G.giornoButterflies.length > 0) {
      payload.gbf = G.giornoButterflies.map((b) => ({
        nx: +(b.x / W).toFixed(4),
        ny: +((G.groundY - b.y) / H).toFixed(4),
        phase: +(b.phase || 0).toFixed(2),
        life: +(b.life || 5).toFixed(1)
      }));
    }
    if (G.giornoSnakes && G.giornoSnakes.length > 0) {
      payload.gsn = G.giornoSnakes.map((s) => ({
        nx: +(s.x / W).toFixed(4),
        ny: +((G.groundY - s.y) / H).toFixed(4),
        vx: Math.round(s.vx || 0),
        vy: Math.round(s.vy || 0),
        phase: s.phase || 'chase',
        morphRatio: +(s.morphRatio !== undefined ? s.morphRatio : 1).toFixed(2)
      }));
    }
    if (G.giornoPiranhas && G.giornoPiranhas.length > 0) {
      payload.gpr = G.giornoPiranhas.map((p) => ({
        nx: +(p.x / W).toFixed(4),
        ny: +((G.groundY - p.y) / H).toFixed(4),
        vx: Math.round(p.vx || 0),
        vy: Math.round(p.vy || 0),
        biteAnim: +(p.biteAnim || 0).toFixed(2)
      }));
    }
    if (G.giornoSlowState && G.giornoSlowState.active) {
      payload.gslow = {
        active: true,
        owner: G.giornoSlowState.owner === p1 ? 'host' : 'guest',
        hitsRemaining: G.giornoSlowState.hitsRemaining || 0,
        bx: +((G.giornoSlowState.bodyX || W * 0.5) / W).toFixed(4),
        by: +((G.groundY - (G.giornoSlowState.bodyY || G.groundY)) / H).toFixed(4),
        bf: G.giornoSlowState.bodyFacing || 1
      };
    }
    if (G.gerLoop && G.gerLoop.active) {
      payload.gerLoop = {
        active: true,
        owner: G.gerLoop.gerOwner === p1 ? 'host' : 'guest',
        timer: +(G.gerLoop.timer || 1).toFixed(2)
      };
    }
    if (G.requiemArrow) {
      const a = G.requiemArrow;
      payload.rArr = {
        active: !!a.active,
        state: a.state || 'landed',
        nx: +(a.x / W).toFixed(4),
        ny: +((G.groundY - a.y) / H).toFixed(4),
        rot: +(a.rot || 0).toFixed(2),
        destroyed: !!a.destroyed,
        pickedUpBy: a.pickedUpBy ? (a.pickedUpBy === p1 ? 'host' : 'guest') : null
      };
    }
    if (events) payload.events = events;

    sendNet('host/state', payload);
  }

  function updateGuestClient(dt) {
    const { p1, enemy } = G;

    if (p1.flash > 0) p1.flash = Math.max(0, p1.flash - dt);
    if (enemy.flash > 0) enemy.flash = Math.max(0, enemy.flash - dt);
    if ((p1.attackCd || 0) > 0) p1.attackCd = Math.max(0, p1.attackCd - dt);
    if (p1.animTimer > 0) {
      p1.animTimer = Math.max(0, p1.animTimer - dt);
      if (p1.animTimer <= 0) p1.anim = 'idle';
    }
    if (p1.stand && p1.stand.animTimer > 0) {
      p1.stand.animTimer = Math.max(0, p1.stand.animTimer - dt);
      if (p1.stand.animTimer <= 0) p1.stand.anim = 'idle';
    }
    if (enemy.animTimer > 0) {
      enemy.animTimer = Math.max(0, enemy.animTimer - dt);
      if (enemy.animTimer <= 0) enemy.anim = 'idle';
    }
    if (enemy.stand && enemy.stand.animTimer > 0) {
      enemy.stand.animTimer = Math.max(0, enemy.stand.animTimer - dt);
      if (enemy.stand.animTimer <= 0) enemy.stand.anim = 'idle';
    }

    const kA = Boolean(keys['KeyA'] || keys['ArrowLeft']);
    const kD = Boolean(keys['KeyD'] || keys['ArrowRight']);
    const kW = Boolean(keys['KeyW'] || keys['ArrowUp']);
    const kS = Boolean(keys['KeyS'] || keys['ArrowDown']);
    const kSp = Boolean(keys['Space']);
    const sig = `${kA ? 1 : 0}${kD ? 1 : 0}${kW ? 1 : 0}${kS ? 1 : 0}${kSp ? 1 : 0}`;
    const anyHeld = kA || kD || kW || kS || kSp;

    const inputInterval = (window.NET && NET.p2pReady) ? (anyHeld ? 0.05 : 0.25) : (anyHeld ? 0.09 : 0.35);
    G.net.inputTimer += dt;
    if (sig !== G.net.lastKeySig || G.net.inputTimer >= inputInterval) {
      G.net.lastKeySig = sig;
      G.net.inputTimer = 0;
      sendNet('guest/keys', {
        seq: window.NET ? ++NET._txKeysSeq : 0,
        matchId: G.net.matchId || '',
        keys: { KeyA: kA, KeyD: kD, KeyW: kW, KeyS: kS, Space: kSp }
      });
    }

    if (window.NET && NET.sampleRemotePosition) {
      NET.sampleRemotePosition(enemy, dt);
    } else if (enemy._netX !== undefined) {
      const predictedX = enemy.x + (enemy._netVx || 0) * dt;
      enemy.x = predictedX + (enemy._netX - predictedX) * Math.min(1, dt * 18);
      enemy.y = enemy.y + (enemy._netY - enemy.y) * Math.min(1, dt * 18);
    }
    if (Math.abs(enemy._netVx || 0) > 5 || ((G.gravityDir || 0) !== 0 && Math.abs(enemy._netVy || 0) > 5)) {
      enemy.walkCycle = (enemy.walkCycle || 0) + dt * 10;
    }

    const isPucci = p1.charId === 'pucci';
    const st = p1.pucciStage || 1;
    const gDir = G.gravityDir || 0;
    const isGravSide = gDir !== 0 && !p1.cmoonFlying && !(isPucci && st === 3);
    const bubbleActive = p1.charId === 'kira' && Boolean(p1.stand.bubble);
    const dioTsIntroLock = Boolean(G.isTimeStoppedBy && G.isTimeStoppedBy(p1) && G.timeStop && (G.timeStop.introTimer || 0) > 0);
    const dioFrozen = Boolean(G.isTimeFrozenFor && G.isTimeFrozenFor(p1));
    const mihAwakenFreeze = Boolean(G.isEnemyLockedByMihAwaken && G.isEnemyLockedByMihAwaken(p1));
    const canMove = !dioFrozen && !dioTsIntroLock && !mihAwakenFreeze && !p1.mihPerching && !p1.dioOffscreen && !p1.dioRoadRoller && !p1.dioBlood && !(p1.giornoTree && p1.giornoTree.seated) && (p1.mihAwakenTimer || 0) <= 0 && (p1.choke || 0) <= 0 && (p1.suspended || 0) <= 0 && (p1.wsSleepTimer || 0) <= 0 && (p1.roadRollerTrapped || 0) <= 0 && (p1.stand.btdPhase || 0) <= 0 && !bubbleActive;

    if (canMove) {
      if (p1.cmoonFlying) {
        const flySpd = 380;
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
          p1.x = Math.max(52, Math.min(W - 52, p1.x + p1.vx * dt));
          p1.y = Math.max(110, Math.min(G.groundY, p1.y + p1.vy * dt));
        }
      } else if (isGravSide && G.getGravityLayout) {
        const layout = G.getGravityLayout(W, H);
        const wallX = gDir === -1 ? layout.leftWallX : layout.rightWallX;
        p1.blocking = Boolean(kS && p1.onGround && p1.anim === 'idle');
        if (!p1.blocking) {
          const spd = p1.stand.active ? 360 : 290;
          const upDir = gDir === 1 ? -1 : 1;
          if (kA) {
            p1.vy = upDir * spd;
            p1.facing = -1;
            p1.walkCycle += dt * 10;
          } else if (kD) {
            p1.vy = -upDir * spd;
            p1.facing = 1;
            p1.walkCycle += dt * 10;
          } else {
            p1.vy = 0;
          }
        } else {
          p1.vy = 0;
        }
        p1.y = Math.max(layout.minWallY, Math.min(layout.maxWallY, p1.y + p1.vy * dt));
        if (!p1.onGround) {
          p1.vx += gDir * 1800 * dt;
          p1.x += p1.vx * dt;
          if ((gDir === 1 && p1.x >= wallX) || (gDir === -1 && p1.x <= wallX)) {
            p1.x = wallX;
            p1.vx = 0;
            p1.onGround = true;
          }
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
          }
        } else {
          p1.vx = 0;
        }
        p1.x = Math.max(52, Math.min(W - 52, p1.x + (p1.vx + (p1.kbVx || 0)) * dt));
        if (!p1.onGround && !p1.mihPerching) {
          p1.vy += 1800 * dt;
          p1.y += p1.vy * dt;
          if (p1.y >= G.groundY) {
            p1.y = G.groundY;
            p1.vy = 0;
            p1.onGround = true;
          }
        }
      }
    } else {
      p1.vx = 0;
      if (dioTsIntroLock || mihAwakenFreeze) p1.blocking = false;
    }

    syncWalkSound(p1);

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

    if (G.dioKnives && G.dioKnives.length > 0) {
      for (let i = 0; i < G.dioKnives.length; i++) {
        const kn = G.dioKnives[i];
        if (!kn.frozen) {
          kn.accel = Math.min(1.4, (kn.accel || 0.55) + dt * 5.0);
          kn.x += kn.vx * kn.accel * dt;
          kn.y += kn.vy * kn.accel * dt;
        }
      }
    }
  }

  function syncWalkSound(p1) {
    if (!window.SOUND || !SOUND.updateWalkLoop || !p1) return;
    const wc = p1.walkCycle || 0;
    const wcDelta = Math.abs(wc - (p1._prevSndWalkCycle || 0));
    p1._prevSndWalkCycle = wc;
    const gDirWalk = G.gravityDir || 0;
    const velMove = gDirWalk === 0 && Math.abs(p1.vx || 0) > 20;
    const isWalking = Boolean(
      p1.hp > 0 &&
      p1.onGround &&
      !p1.cmoonFlying &&
      !p1.blocking &&
      !p1.dioOffscreen &&
      !p1.dioRoadRoller &&
      !p1.dioBlood &&
      !(p1.dioSign && p1.dioSign.phase === 'wait') &&
      !(G.isTimeFrozenFor && G.isTimeFrozenFor(p1)) &&
      (p1.choke || 0) <= 0 &&
      (p1.suspended || 0) <= 0 &&
      (p1.wsSleepTimer || 0) <= 0 &&
      (p1.roadRollerTrapped || 0) <= 0 &&
      (velMove || wcDelta > 0.001)
    );
    SOUND.updateWalkLoop(isWalking);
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
      if (window.SOUND && SOUND.updateWalkLoop) SOUND.updateWalkLoop(false);
      return;
    }

    if (G.mihFlashAlpha > 0) {
      G.mihFlashAlpha = Math.max(0, G.mihFlashAlpha - dt * 1.4);
    }

    // Таймеры и волны Остановки Времени Дио (гарантированное завершение даже во время других способностей)
    if (G.timeStop) {
      if (G.timeStop.waveIn > 0) G.timeStop.waveIn = Math.max(0, G.timeStop.waveIn - dt / (G.timeStop.waveInDur || 3.0));
      if (G.timeStop.waveOut > 0) G.timeStop.waveOut = Math.max(0, G.timeStop.waveOut - dt / 1.0);
      if (G.timeStop.rewindTimer > 0) G.timeStop.rewindTimer = Math.max(0, G.timeStop.rewindTimer - dt);
      if (G.timeStop.active && (!G.timeStop.owner || G.timeStop.owner.hp <= 0)) {
        if (G.endTimeStop) G.endTimeStop(false);
      } else if (G.timeStop.active && !G.timeStop.isUlt) {
        if ((G.timeStop.introTimer || 0) > 0) {
          G.timeStop.introTimer = Math.max(0, G.timeStop.introTimer - dt);
        } else {
          const accelMult = G.getPucciAccelMultiplier ? G.getPucciAccelMultiplier() : 1;
          G.timeStop.elapsed = (G.timeStop.elapsed || 0) + dt * accelMult;
          const baseDur = G.timeStop.baseDuration || G.timeStop.maxTimer || 5;
          G.timeStop.timer = Math.max(0, baseDur - G.timeStop.elapsed);
          if (G.timeStop.timer <= 0) {
            if (G.endTimeStop) G.endTimeStop(true);
          }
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
      G.giornoButterflies = [];
      G.giornoSnakes = [];
      G.giornoPiranhas = [];
      G.giornoSlowState = null;
      G.gerLoop = null;
      G.requiemArrow = null;
      if (window.SOUND && SOUND.updateWalkLoop) SOUND.updateWalkLoop(false);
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
        f.mihPerching = false;
        f.giornoTree = null;
        f.giornoSnakeCast = null;
        f.giornoUlt = null;
        f.giornoPoison = null;
        f.giornoReflectStun = 0;
        f.gerAwakenTimer = 0;
        f.hasRequiemArrow = false;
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

    // Бесконечный цикл GER («Возврат к нулю»): противник оборачивается и проигрывает бой
    if (G.gerLoop && G.gerLoop.active) {
      const gl = G.gerLoop;
      gl.timer -= dt;
      gl.flipTimer = (gl.flipTimer || 0) - dt;
      if (gl.flipTimer <= 0 && gl.victim) {
        gl.flipTimer = 0.22;
        gl.victim.facing = (gl.victim.facing || 1) * -1;
        gl.victim.flash = 0.10;
      }
      if (gl.victim) {
        gl.victim.vx = 0;
        gl.victim.vy = 0;
        gl.victim.kbVx = 0;
      }
      if (gl.gerOwner) {
        gl.gerOwner.vx = 0;
        gl.gerOwner.vy = 0;
      }
      if (gl.timer <= 0) {
        if (gl.victim) gl.victim.hp = 0;
        G.gerLoop = null;
      }
      return;
    }

    // Замедление времени от пассивки №2 Джорно (каждый 12-й удар, 40% шанс)
    const slowState = G.giornoSlowState;
    const slowValid = Boolean(slowState && slowState.active && slowState.owner && slowState.target && slowState.owner.hp > 0 && slowState.target.hp > 0);
    if (slowState && slowState.active && !slowValid) {
      G.giornoSlowState = null;
    }
    const slowActive = Boolean(G.giornoSlowState && G.giornoSlowState.active);
    const slowFactor = 0.28;
    const p1Dt = (slowActive && G.giornoSlowState.owner !== p1) ? dt * slowFactor : dt;
    const enemyDt = (slowActive && G.giornoSlowState.owner !== enemy) ? dt * slowFactor : dt;
    const worldDt = slowActive ? dt * slowFactor : dt;

    // Глобальный таймер матча и появление Стрелы Реквиема после 35-й секунды (1 раз за матч, только если в бою есть Джорно)
    const hasGiorno = (p1 && p1.charId === 'giorno') || (enemy && enemy.charId === 'giorno');
    if (!worldFrozen) {
      G.matchElapsed = (G.matchElapsed || 0) + dt;
      if (hasGiorno && G.matchElapsed >= 35.0 && !G.requiemArrowSpawned) {
        G.requiemArrowSpawned = true;
        const arrX = Math.round(W * (0.35 + Math.random() * 0.30));
        G.requiemArrow = {
          active: true,
          state: 'falling',
          x: arrX,
          y: -56,
          vx: 0,
          vy: 140,
          rot: 0,
          busyBy: null,
          destroyed: false,
          pickedUpBy: null
        };
        if (window.SOUND && SOUND.playGiornoLifeCreate) SOUND.playGiornoLifeCreate();
        if (window.EFFECTS) EFFECTS.addMenacing(arrX, 95, '#fde047');
        maybeRebuildUI(true);
      }

      if (G.requiemArrow && G.requiemArrow.active && !G.requiemArrow.destroyed && !G.requiemArrow.pickedUpBy) {
        const arr = G.requiemArrow;
        const gDirArr = G.gravityDir || 0;
        const arrLayout = gDirArr !== 0 && G.getGravityLayout ? G.getGravityLayout(W, H) : null;
        if (gDirArr !== 0 && arrLayout) {
          const targetWallX = gDirArr === -1 ? arrLayout.leftWallX : arrLayout.rightWallX;
          if (Math.abs(arr.x - targetWallX) > 4) {
            arr.state = 'falling';
            arr.vx = (arr.vx || 0) + gDirArr * 920 * worldDt;
            arr.x += arr.vx * worldDt;
            arr.y = Math.max(arrLayout.minWallY + 24, Math.min(arrLayout.maxWallY - 24, arr.y));
            if ((gDirArr === 1 && arr.x >= targetWallX) || (gDirArr === -1 && arr.x <= targetWallX)) {
              arr.x = targetWallX;
              arr.vx = 0;
              arr.state = 'landed';
              if (window.EFFECTS) EFFECTS.addHitSpark(arr.x, arr.y, '#fde047');
            }
          }
        } else {
          if (arr.y < G.groundY - 2) {
            arr.state = 'falling';
            arr.vy = (arr.vy || 0) + 920 * worldDt;
            arr.y += arr.vy * worldDt;
            if (arr.y >= G.groundY) {
              arr.y = G.groundY;
              arr.vy = 0;
              arr.state = 'landed';
              if (window.EFFECTS) EFFECTS.addExplosion(arr.x, G.groundY - 10, '#fde047', 110);
              maybeRebuildUI(true);
            }
          }
        }
      }
    }

    G.historyTimer += worldDt;
    if (G.historyTimer >= 0.25) {
      G.historyTimer = 0;
      G.history.push({
        p1X: p1.x, p1Y: p1.y, p1Hp: p1.hp,
        enemyX: enemy.x, enemyY: enemy.y, enemyHp: enemy.hp
      });
      while (G.history.length > 40) G.history.shift();
    }

    if (window.GAME_FIGHTERS) {
      if (!worldFrozen) GAME_FIGHTERS.updatePucciEvolutionAndWorld(worldDt, W, H, fighterHelpers);
      GAME_FIGHTERS.updateSingleFighter(p1, enemy, p1Dt, keys, true, W, H, fighterHelpers);
    }

    if (G.gameMode === 'online' && G.net.isHost) {
      if (window.GAME_FIGHTERS) {
        GAME_FIGHTERS.updateSingleFighter(enemy, p1, enemyDt, remoteKeys, false, W, H, fighterHelpers);
      }
    } else if (G.gameMode === 'bot') {
      if (window.GAME_FIGHTERS) {
        GAME_FIGHTERS.updateSingleFighter(enemy, p1, enemyDt, null, false, W, H, fighterHelpers);
      }
      if (typeof COMBAT !== 'undefined' && COMBAT.updateBot) COMBAT.updateBot(G, enemyDt);
    } else if (G.gameMode === 'dummy') {
      if (window.GAME_FIGHTERS) {
        GAME_FIGHTERS.updateSingleFighter(enemy, p1, enemyDt, null, false, W, H, fighterHelpers);
      }
      enemy.vx = 0;
      if (enemy.hp < 1000) enemy.hp = enemy.maxHp;
    }

    syncWalkSound(p1);

    // Обновление созданий Джорно: бабочек, змей и пираний
    if (!worldFrozen) {
      const bfGDir = G.gravityDir || 0;
      const bfLayout = bfGDir !== 0 && G.getGravityLayout ? G.getGravityLayout(W, H) : null;
      if (G.giornoButterflies && G.giornoButterflies.length > 0) {
        for (let i = G.giornoButterflies.length - 1; i >= 0; i--) {
          const bf = G.giornoButterflies[i];
          bf.life -= worldDt;
          if ((bf.reflectCd || 0) > 0) bf.reflectCd = Math.max(0, bf.reflectCd - worldDt);
          if (bf.life <= 0) {
            G.giornoButterflies.splice(i, 1);
            continue;
          }
          bf.wanderTimer = (bf.wanderTimer || 0) - worldDt;
          const nowT = Date.now() * 0.004 + (bf.phase || 0);
          if (bfGDir !== 0 && bfLayout) {
            const wallX = bfGDir === -1 ? bfLayout.leftWallX : bfLayout.rightWallX;
            const minBandX = Math.min(bfLayout.leftWallX + 18, wallX - bfGDir * 48);
            const maxBandX = Math.max(bfLayout.rightWallX - 18, wallX - bfGDir * 145);
            const lowX = Math.min(minBandX, maxBandX);
            const highX = Math.max(minBandX, maxBandX);
            const minY = bfLayout.minWallY + 20;
            const maxY = bfLayout.maxWallY - 20;
            const dxB = (bf.tx || ((lowX + highX) * 0.5)) - bf.x;
            const dyB = (bf.ty || ((minY + maxY) * 0.5)) - bf.y;
            const distB = Math.hypot(dxB, dyB);
            if (distB < 26 || bf.wanderTimer <= 0) {
              bf.wanderTimer = 0.75 + Math.random() * 1.1;
              bf.tx = lowX + Math.random() * Math.max(24, highX - lowX);
              bf.ty = minY + Math.random() * Math.max(60, maxY - minY);
            } else {
              const steerSpd = 185;
              bf.vx += ((dxB / distB) * steerSpd - bf.vx) * Math.min(1, worldDt * 4.2);
              bf.vy += ((dyB / distB) * steerSpd - bf.vy) * Math.min(1, worldDt * 4.2);
            }
            bf.x += (bf.vx + Math.sin(nowT * 2.1) * 32) * worldDt;
            bf.y += (bf.vy + Math.cos(nowT * 1.7) * 44) * worldDt;
            bf.x = Math.max(lowX, Math.min(highX, bf.x));
            bf.y = Math.max(minY, Math.min(maxY, bf.y));
          } else {
            const minBandY = Math.max(95, G.groundY - 145);
            const maxBandY = Math.max(minBandY + 25, G.groundY - 48);
            const minX = 48;
            const maxX = Math.max(minX + 60, W - 48);
            const dxB = (bf.tx || W * 0.5) - bf.x;
            const dyB = (bf.ty || ((minBandY + maxBandY) * 0.5)) - bf.y;
            const distB = Math.hypot(dxB, dyB);
            if (distB < 28 || bf.wanderTimer <= 0) {
              bf.wanderTimer = 0.7 + Math.random() * 1.15;
              bf.tx = minX + Math.random() * (maxX - minX);
              bf.ty = minBandY + Math.random() * (maxBandY - minBandY);
            } else {
              const steerSpd = 195;
              bf.vx += ((dxB / distB) * steerSpd - bf.vx) * Math.min(1, worldDt * 4.2);
              bf.vy += ((dyB / distB) * steerSpd - bf.vy) * Math.min(1, worldDt * 4.2);
            }
            bf.x += (bf.vx + Math.sin(nowT * 1.9) * 36) * worldDt;
            bf.y += (bf.vy + Math.sin(nowT * 2.7 + 1.1) * 38) * worldDt;
            bf.x = Math.max(minX, Math.min(maxX, bf.x));
            bf.y = Math.max(minBandY, Math.min(maxBandY, bf.y));
          }
        }
      }

      if (G.giornoSnakes && G.giornoSnakes.length > 0) {
        for (let i = G.giornoSnakes.length - 1; i >= 0; i--) {
          const sn = G.giornoSnakes[i];
          const tgt = sn.target || (sn.owner === p1 ? enemy : p1);
          if (!tgt || tgt.hp <= 0) {
            G.giornoSnakes.splice(i, 1);
            continue;
          }
          if (sn.phase === 'cloth' || sn.phase === 'morph') {
            sn.clothTimer = Math.max(0, (sn.clothTimer || 0) - dt);
            const mDur = sn.morphDur || 0.85;
            if (sn.clothTimer <= mDur && sn.clothTimer > 0) {
              sn.phase = 'morph';
              sn.morphRatio = Math.max(0, Math.min(1, 1 - sn.clothTimer / mDur));
            }
            if (bfGDir !== 0 && bfLayout) {
              const wallX = bfGDir === -1 ? bfLayout.leftWallX : bfLayout.rightWallX;
              sn.x = wallX - bfGDir * 4;
              sn.y = Math.max(bfLayout.minWallY + 10, Math.min(bfLayout.maxWallY - 10, sn.y));
            } else {
              sn.y = G.groundY - 4;
              sn.x = Math.max(36, Math.min(W - 36, sn.x));
            }
            if (sn.clothTimer <= 0) {
              sn.phase = 'chase';
              sn.morphRatio = 1;
              sn.life = 8.0;
              if (window.EFFECTS) EFFECTS.addHitSpark(sn.x, bfGDir !== 0 ? sn.y : (sn.y - 12), '#22c55e');
            }
            continue;
          }

          sn.life -= dt;
          if (sn.life <= 0) {
            G.giornoSnakes.splice(i, 1);
            continue;
          }
          const snSpd = 175;
          if (bfGDir !== 0 && bfLayout) {
            const wallX = bfGDir === -1 ? bfLayout.leftWallX : bfLayout.rightWallX;
            sn.x += (wallX - sn.x) * Math.min(1, dt * 8);
            const dy = tgt.y - sn.y;
            sn.vy = Math.abs(dy) > 6 ? Math.sign(dy) * snSpd : 0;
            sn.vx = sn.vy === 0 ? sn.vx : (sn.vy * (-bfGDir) >= 0 ? 1 : -1) * snSpd;
            sn.y = Math.max(bfLayout.minWallY, Math.min(bfLayout.maxWallY, sn.y + sn.vy * dt));
          } else {
            const dx = tgt.x - sn.x;
            const moveDir = Math.abs(dx) > 6 ? Math.sign(dx) : 0;
            let hopLift = 0;
            if (G.items && G.items.length > 0 && moveDir !== 0) {
              for (let k = 0; k < G.items.length; k++) {
                const it = G.items[k];
                if (it && Math.abs(it.x - sn.x) < 42 && Math.sign(it.x - sn.x) === moveDir) {
                  hopLift = Math.max(hopLift, 28);
                }
              }
            }
            sn.vx = moveDir * snSpd;
            sn.x = Math.max(36, Math.min(W - 36, sn.x + sn.vx * dt));
            sn.y = G.groundY - 4 - hopLift;
          }
          const hitDist = Math.hypot(tgt.x - sn.x, (bfGDir !== 0 ? tgt.y : (tgt.y - 24)) - sn.y);
          if (hitDist < 46) {
            if (G.isGiornoGer && G.isGiornoGer(tgt)) {
              G.triggerGerLoop(tgt, sn.owner);
            } else if (!((G.isPucciMihAwakening && G.isPucciMihAwakening(tgt)) || (G.isGiornoGerAwakening && G.isGiornoGerAwakening(tgt)))) {
              dealDamageToTarget(sn.owner, tgt, 250, tgt.x, tgt.y - 65, '#22c55e', true);
              if (G.applyGiornoPoison) G.applyGiornoPoison(tgt, sn.owner);
              if (window.SOUND && SOUND.playGiornoSnakeBite) SOUND.playGiornoSnakeBite();
              if (window.EFFECTS) EFFECTS.addHitSpark(tgt.x, tgt.y - 60, '#22c55e');
            }
            G.giornoSnakes.splice(i, 1);
          }
        }
      }

      if (G.giornoPiranhas && G.giornoPiranhas.length > 0) {
        for (let i = G.giornoPiranhas.length - 1; i >= 0; i--) {
          const pir = G.giornoPiranhas[i];
          pir.life -= dt;
          if ((pir.biteCd || 0) > 0) pir.biteCd = Math.max(0, pir.biteCd - dt);
          if ((pir.biteAnim || 0) > 0) pir.biteAnim = Math.max(0, pir.biteAnim - dt);
          if ((pir.reflectCd || 0) > 0) pir.reflectCd = Math.max(0, pir.reflectCd - dt);
          const tgt = pir.target || (pir.owner === p1 ? enemy : p1);
          if (pir.life <= 0 || !tgt || tgt.hp <= 0) {
            G.giornoPiranhas.splice(i, 1);
            continue;
          }
          if (bfGDir !== 0 && bfLayout) {
            const wallX = bfGDir === -1 ? bfLayout.leftWallX : bfLayout.rightWallX;
            const minPY = bfLayout.minWallY + 14;
            const maxPY = bfLayout.maxWallY - 14;
            pir.y += (pir.vy || 0) * dt;
            if (pir.y <= minPY) {
              pir.y = minPY;
              pir.vy = Math.abs(pir.vy || 140);
            } else if (pir.y >= maxPY) {
              pir.y = maxPY;
              pir.vy = -Math.abs(pir.vy || 140);
            }
            pir.vx = (pir.vx || 0) + bfGDir * 980 * dt;
            pir.x += pir.vx * dt;
            if ((bfGDir === 1 && pir.x >= wallX) || (bfGDir === -1 && pir.x <= wallX)) {
              pir.x = wallX;
              let dirY = Math.random() < 0.5 ? -1 : 1;
              if (pir.y < minPY + 40) dirY = 1;
              else if (pir.y > maxPY - 40) dirY = -1;
              pir.vy = dirY * (110 + Math.random() * 155);
              pir.vx = -bfGDir * (220 + Math.random() * 160);
            }
          } else {
            const minPX = 44;
            const maxPX = Math.max(minPX + 40, W - 44);
            pir.x += (pir.vx || 0) * dt;
            if (pir.x <= minPX) {
              pir.x = minPX;
              pir.vx = Math.abs(pir.vx || 140);
            } else if (pir.x >= maxPX) {
              pir.x = maxPX;
              pir.vx = -Math.abs(pir.vx || 140);
            }
            pir.vy = (pir.vy || 0) + 1080 * dt;
            pir.y += pir.vy * dt;
            if (pir.y >= G.groundY) {
              pir.y = G.groundY;
              let dirX = Math.random() < 0.5 ? -1 : 1;
              if (pir.x < minPX + 50) dirX = 1;
              else if (pir.x > maxPX - 50) dirX = -1;
              pir.vx = dirX * (110 + Math.random() * 155);
              pir.vy = -(220 + Math.random() * 175);
            }
          }
          const pHitDist = Math.hypot(tgt.x - pir.x, (bfGDir !== 0 ? tgt.y : (tgt.y - 30)) - pir.y);
          if ((pir.biteCd || 0) <= 0 && pHitDist < 46) {
            pir.biteCd = 0.75;
            pir.biteAnim = 0.25;
            if (G.isGiornoGer && G.isGiornoGer(tgt)) {
              G.triggerGerLoop(tgt, pir.owner);
            } else if (!((G.isPucciMihAwakening && G.isPucciMihAwakening(tgt)) || (G.isGiornoGerAwakening && G.isGiornoGerAwakening(tgt)))) {
              dealDamageToTarget(pir.owner, tgt, 30, tgt.x, tgt.y - 45, '#f97316', false, { noUltCharge: true });
              if (window.SOUND && SOUND.playGiornoSnakeBite) SOUND.playGiornoSnakeBite();
              if (window.EFFECTS) EFFECTS.addHitSpark(pir.x, pir.y - 10, '#f97316');
            }
          }
        }
      }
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
        pr.x += pr.vx * worldDt;
        pr.y += pr.vy * worldDt;
        if (pr.type !== 'bullet') {
          pr.rot = (pr.rot || 0) + (pr.rotSpeed || 0) * worldDt;
          if ((G.gravityDir || 0) === 0) {
            const grav = pr.gravity !== undefined ? pr.gravity : (spec ? spec.gravity : 650);
            pr.vy += grav * worldDt;
          }
        }

        const target = pr.owner === 'p1' ? enemy : p1;
        const attacker = pr.owner === 'p1' ? p1 : enemy;
        const hitDistX = pr.type === 'bullet' ? 28 : (spec ? spec.hitRadiusX : 35);
        const hitDistY = pr.type === 'bullet' ? 55 : (spec ? spec.hitRadiusY : 55);
        const halfH = pr.type === 'bullet' ? 3 : (spec ? spec.halfH : 6);
        const prDmg = pr.type === 'bullet' ? 90 : (spec ? spec.damage : (pr.type === 'brick' ? 55 : 40));
        const prHeavy = pr.type === 'crate';

        if (G.hitGiornoCreations && G.hitGiornoCreations(attacker, { x: pr.x, y: pr.y, rx: hitDistX + 10, ry: hitDistY }, { dmg: prDmg, knockback: prHeavy ? 360 : 160, heavy: prHeavy, originX: pr.x, singleHit: true })) {
          pr.hitDone = true;
          G.projectiles.splice(i, 1);
          continue;
        }

        if (Math.abs(pr.x - target.x) < hitDistX && Math.abs(pr.y - (target.y - 65)) < hitDistY) {
          if ((G.isPucciMihAwakening && G.isPucciMihAwakening(target)) || (G.isGiornoGerAwakening && G.isGiornoGerAwakening(target))) {
            // Неуязвим во время пробуждения
          } else if (G.isGiornoGer && G.isGiornoGer(target)) {
            pr.hitDone = true;
            G.triggerGerLoop(target, attacker);
            G.projectiles.splice(i, 1);
            continue;
          } else if (G.isPucciMihRangedImmune && G.isPucciMihRangedImmune(target)) {
            if (!pr._mihDodged) {
              pr._mihDodged = true;
              if (G.triggerPucciMihDodge) G.triggerPucciMihDodge(target, pr.x);
            }
          } else {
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

    // Ножи Дио: плавно занимают позиции вокруг врага, замирают до окончания ОВ, затем синхронно ускоряются к цели (50 урона каждый)
    if (G.dioKnives && G.dioKnives.length > 0) {
      const kGDir = G.gravityDir || 0;
      const kLayout = kGDir !== 0 && G.getGravityLayout ? G.getGravityLayout(W, H) : null;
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
        kn.accel = Math.min(1.4, (kn.accel || 0.55) + worldDt * 5.0);
        kn.x += kn.vx * kn.accel * worldDt;
        kn.y += kn.vy * kn.accel * worldDt;
        const target = kn.owner === 'p1' ? enemy : p1;
        const attacker = kn.owner === 'p1' ? p1 : enemy;
        if (!kn.hitDone && G.hitGiornoCreations && G.hitGiornoCreations(attacker, { x: kn.x, y: kn.y, rx: 32, ry: 32 }, { dmg: kn.dmg || 50, knockback: 120, originX: kn.x, singleHit: true })) {
          kn.hitDone = true;
          const removed = G.dioKnives.splice(i, 1)[0];
          if (G.releaseDioKnife) G.releaseDioKnife(removed);
          continue;
        }
        const tIsGrav = kGDir !== 0 && target && !target.cmoonFlying;
        const tCenterX = tIsGrav ? (target.x - kGDir * 65) : (target ? target.x : 0);
        const tCenterY = tIsGrav ? target.y : (target ? target.y - 65 : 0);
        const hitHalfX = tIsGrav ? 64 : 34;
        const hitHalfY = tIsGrav ? 34 : 64;
        if (!kn.hitDone && target && target.hp > 0 && Math.abs(kn.x - tCenterX) < hitHalfX && Math.abs(kn.y - tCenterY) < hitHalfY) {
          if ((G.isPucciMihAwakening && G.isPucciMihAwakening(target)) || (G.isGiornoGerAwakening && G.isGiornoGerAwakening(target))) {
            // Неуязвим во время пробуждения
          } else if (G.isGiornoGer && G.isGiornoGer(target)) {
            kn.hitDone = true;
            G.triggerGerLoop(target, attacker);
            const removed = G.dioKnives.splice(i, 1)[0];
            if (G.releaseDioKnife) G.releaseDioKnife(removed);
            continue;
          } else if (G.isPucciMihRangedImmune && G.isPucciMihRangedImmune(target)) {
            if (!kn._mihDodged) {
              kn._mihDodged = true;
              if (G.triggerPucciMihDodge) G.triggerPucciMihDodge(target, kn.x);
            }
          } else {
            kn.hitDone = true;
            dealDamageToTarget(attacker, target, kn.dmg || 50, kn.x, kn.y, '#e2e8f0', false);
            if (window.EFFECTS) EFFECTS.addSlash(kn.x, kn.y, kn.vx >= 0 ? 1 : -1, '#e2e8f0', false);
            const removed = G.dioKnives.splice(i, 1)[0];
            if (G.releaseDioKnife) G.releaseDioKnife(removed);
            continue;
          }
        }
        const hitFloorOrWall = kGDir !== 0
          ? (kLayout && (kGDir === 1 ? kn.x >= kLayout.rightWallX + 8 : kn.x <= kLayout.leftWallX - 8))
          : (kn.y >= G.groundY);
        if (hitFloorOrWall || kn.x < -80 || kn.x > W + 80 || kn.y < -140 || kn.y > H + 120) {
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
      const jGDir = G.gravityDir || 0;
      const jLayout = jGDir !== 0 && G.getGravityLayout ? G.getGravityLayout(W, H) : null;
      jb.timer -= dt;
      jb.x += jb.vx * dt;
      jb.y += jb.vy * dt;
      if (jGDir !== 0) {
        jb.vx += jGDir * 880 * dt;
      } else {
        jb.vy += 880 * dt;
      }
      jb.rot += jb.vr * dt;
      const hitWallJ = jGDir !== 0 && jLayout && (jGDir === 1 ? jb.x >= jLayout.rightWallX - 12 : jb.x <= jLayout.leftWallX + 12);
      const hitGroundJ = jGDir === 0 && jb.y >= G.groundY - 12;
      if (hitWallJ || hitGroundJ || jb.x < 24 || jb.x > W - 24 || jb.y < 24 || jb.y > H - 24 || jb.timer <= 0) {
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

    if (G.gameMode === 'online' && G.net.isHost && (G.net.connected || (window.NET && NET.p2pReady)) && window.NET) {
      const syncRate = NET.p2pReady ? 0.028 : 0.055;
      G.net.syncTimer += dt;
      G.net.idleSyncTimer = (G.net.idleSyncTimer || 0) + dt;
      const hasEvents = G.net.pendingEvents && G.net.pendingEvents.length > 0;
      if (hasEvents || G.net.syncTimer >= syncRate) {
        G.net.syncTimer = 0;
        pushHostSnapshot(p1, enemy, hasEvents);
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

    const p1PunchMax = p1.maxPunchStamina || 15;
    const p1PunchCur = Math.max(0, Math.min(p1PunchMax, p1.punchStamina !== undefined ? p1.punchStamina : p1PunchMax));
    setTextCached('p1-punch-text', `${p1PunchCur} / ${p1PunchMax}`);
    setWidthCached('p1-punch-bar', `${((p1PunchCur / p1PunchMax) * 100).toFixed(1)}%`);

    const enemyPunchMax = enemy.maxPunchStamina || 15;
    const enemyPunchCur = Math.max(0, Math.min(enemyPunchMax, enemy.punchStamina !== undefined ? enemy.punchStamina : enemyPunchMax));
    setTextCached('enemy-punch-text', `${enemyPunchCur} / ${enemyPunchMax}`);
    setWidthCached('enemy-punch-bar', `${((enemyPunchCur / enemyPunchMax) * 100).toFixed(1)}%`);

    const parts = [];
    if (G.gameMode === 'online' && G.net.roomCode) {
      const modeTag = (window.NET && NET.p2pReady) ? 'P2P' : 'MQTT';
      parts.push(`ОНЛАЙН [${modeTag}] (${G.net.roomCode})`);
      if (G.net.opponentLeft) parts.push('⚠ СОПЕРНИК ВЫШЕЛ');
      else if (!G.net.connected && !(window.NET && NET.p2pReady)) parts.push('⏳ ПЕРЕПОДКЛЮЧЕНИЕ...');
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
    if (G.giornoSlowState && G.giornoSlowState.active) {
      parts.push(`⏳ ЗАМЕДЛЕНИЕ (${G.giornoSlowState.hitsRemaining} уд.)`);
    }
    if (enemy.giornoPoison && enemy.giornoPoison.timer > 0) {
      parts.push(`🐍 ЯД ВРАГА: ${Math.ceil(enemy.giornoPoison.timer)}с`);
    }
    if (p1.giornoPoison && p1.giornoPoison.timer > 0) {
      parts.push(`🐍 ЯД: ${Math.ceil(p1.giornoPoison.timer)}с`);
    }
    if (G.requiemArrow && G.requiemArrow.active && !G.requiemArrow.destroyed && !G.requiemArrow.pickedUpBy) {
      parts.push('🏹 СТРЕЛА РЕКВИЕМА НА КАРТЕ');
    }
    if (p1.isGer || enemy.isGer) {
      parts.push('✨ GOLD EXPERIENCE REQUIEM');
    }
    setTextCached('status-banner', parts.join(' • '));
    if (typeof RENDER !== 'undefined' && RENDER.updateCooldownVisuals) {
      RENDER.updateCooldownVisuals(G);
    }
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
    const fxDt = (G.giornoSlowState && G.giornoSlowState.active) ? dt * 0.28 : dt;
    if (EFFECTS.update) EFFECTS.update(fxDt, worldFrozen);
  }

  let lastTime = performance.now();

  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
    lastTime = now;

    if (G.mode === 'play') {
      const rotateOverlay = document.getElementById('rotate-overlay');
      const isRotateBlocked = rotateOverlay && window.getComputedStyle(rotateOverlay).display !== 'none';
      if (isRotateBlocked) {
        if (window.SOUND && SOUND.updateWalkLoop) SOUND.updateWalkLoop(false);
        return;
      }
      try {
        updateFighters(dt);
        updateEffectsWithCap(dt);
        updateHUD();
        if (ctx.setTransform) {
          ctx.setTransform(canvas.width / Math.max(1, W), 0, 0, canvas.height / Math.max(1, H), 0, 0);
        }
        if (typeof RENDER !== 'undefined' && RENDER.drawScene) RENDER.drawScene(ctx, W, H, G);

        if ((G.vsIntroTimer || 0) <= 0) {
          if (window.EFFECTS && EFFECTS.drawItemStringPull) {
            EFFECTS.drawItemStringPull(ctx, G.p1);
            EFFECTS.drawItemStringPull(ctx, G.enemy);
          }
        }
      } catch (err) {
        if (typeof console !== 'undefined' && console.error) {
          console.error('Game loop frame error:', err);
        }
      }
    }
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
    const netHandlers = {
      executeAction: executeFighterAction,
      startOnlineMatch,
      applyHostState,
      onOpponentLeft: () => {
        G.net.opponentLeft = true;
        if (G.mode === 'play') {
          maybeRebuildUI(true);
        }
      }
    };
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
            const matchId = 'm_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
            if (window.NET) NET.resetSeqs(matchId);
            startOnlineMatch(true, G.charId, G.enemy.charId, matchId);
            sendNet('host/start', { hostChar: G.charId, guestChar: G.enemy.charId, matchId });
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
  window.addEventListener('orientationchange', () => setTimeout(resize, 80));
  resize();
  requestAnimationFrame(loop);
})();
