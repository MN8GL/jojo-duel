(function () {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');

  function computeLogicalViewport() {
    const cssW = Math.max(1, window.innerWidth || 1280);
    const cssH = Math.max(1, window.innerHeight || 720);
    const isCoarse = Boolean(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    const isCompact = isCoarse || cssW < 1050 || cssH < 580;
    const scale = isCompact ? Math.min(1.9, Math.max(1, 620 / cssH, 940 / cssW)) : 1;
    const viewW = Math.round(cssW * scale);
    const viewH = Math.round(cssH * scale);
    const groundRatio = isCompact ? 0.78 : 0.82;
    return { cssW, cssH, viewW, viewH, scale, isCompact, groundRatio };
  }

  const _initVp = computeLogicalViewport();
  let W = _initVp.viewW;
  let H = _initVp.viewH;

  const keys = {};
  const remoteKeys = {};

  function getMaxPunchStamina(charId) {
    if (charId === 'pucci') return 25;
    if (charId === 'kira') return 20;
    return 15;
  }

  function createFighter(charId, x, facing, isPlayer) {
    const isJolyne = charId === 'jolyne';
    const isPucci = charId === 'pucci';
    const isDio = charId === 'dio';
    const isGiorno = charId === 'giorno';
    const maxHp = isDio ? 2200 : (isGiorno ? 2100 : (isPucci ? 1700 : (isJolyne ? 2200 : 2300)));
    const maxPunchStamina = getMaxPunchStamina(charId);
    const groundY = (window.G && G.groundY) ? G.groundY : Math.round(H * 0.82);
    return {
      charId,
      isPlayer,
      name: isDio ? 'DIO BRANDO' : (isGiorno ? 'GIORNO GIOVANNA' : (isPucci ? 'ENRICO PUCCI (WS)' : (isJolyne ? 'JOLYNE CUJOH' : 'YOSHIKAGE KIRA'))),
      x,
      y: groundY,
      vx: 0,
      vy: 0,
      kbVx: 0,
      facing,
      onGround: true,
      hp: maxHp,
      maxHp,
      blocking: false,
      anim: 'idle',
      animDur: 0.2,
      animTimer: 0,
      attackCd: 0,
      walkCycle: 0,
      flash: 0,
      item: null,
      pickup: null,
      hits: 0,
      ultReq: isDio ? 40 : (isPucci ? 25 : (isJolyne ? 10 : (isGiorno ? 15 : 30))),
      punchStamina: maxPunchStamina,
      maxPunchStamina,
      punchIdleTimer: 0,
      punchRegenSecTimer: 0,
      punchRegenTickTimer: 0,
      punchRegenRate: 1,
      unravel: 0,
      unravelCd: 0,
      choke: 0,
      chokeCd: 0,
      chokeActions: 0,
      chokeBonusTotal: 0,
      chokeHeldPrev: false,
      suspended: 0,
      suspendedMax: 3.1,
      oraTimer: 0,
      oraTick: 0,
      oraHitsLeft: 0,
      stringPull: null,
      aiTimer: 0.6,
      btdMarked: false,
      btdCountdown: 0,

      pucciStage: 1,
      wsRushCd: 0,
      wsDiscCd: 0,
      wsGunCd: 0,
      wsSleepCd: 0,
      wsSleepTimer: 0,
      wsSleepClicks: 0,
      wsSleepHeldPrev: false,
      discStolenTimer: 0,

      cmoonStack: 0,
      cmoonStackDecay: 0,
      cmoonInvertTimer: 0,
      cmoonGravCd: 0,
      cmoonFlyCd: 0,
      cmoonFlying: false,
      cmoonFlyTimer: 0,
      cmoonSlamTimer: 0,
      cmoonSlamCount: 0,
      cmoonSlamTick: 0,
      wallHitDone: false,

      mihTime: 0,
      mihStepTimer: 0,
      mihDashCd: 0,
      mihDashTimer: 0,
      mihCorner: 0,
      mihDashStartX: 0,
      mihDashStartY: 0,
      mihDashTargetX: 0,
      mihDashTargetY: 0,
      mihDashHitDone: false,
      mihDodgeTimer: 0,
      mihDodgeDir: 1,
      mihPerching: false,

      dioSignCd: 0,
      dioKickCd: 0,
      dioTsCd: 0,
      dioTsUses: 0,
      dioFirstTsDone: false,
      dioTsPenalty: 0,
      dioKnivesUsedThisTs: false,
      dioHighForm: false,
      dioOffscreen: false,
      dioSign: null,
      dioBarrage: null,
      dioKnifeJump: 0,
      dioRoadRoller: null,
      dioBlood: null,
      dioRecoilTimer: 0,
      dioLeanSmooth: 0,
      dioSignHitStun: 0,
      roadRollerTrapped: 0,
      roadRollerClicks: 0,
      roadRollerReq: 25,

      giornoTreeCd: 0,
      giornoSnakeCd: 0,
      giornoTree: null,
      giornoTreeJumpTimer: 0,
      giornoSnakeCast: null,
      giornoUlt: null,
      giornoHitCountBfly: 0,
      giornoHitCountSlow: 0,
      giornoPoison: null,
      giornoReflectStun: 0,
      hasRequiemArrow: false,
      gerAwakenTimer: 0,
      isGer: false,
      giornoLeanSmooth: 0,

      stand: {
        active: false,
        mode: 0,
        stamina: isPucci ? 15.0 : (isDio ? 9.0 : 10.0),
        maxStamina: isPucci ? 15.0 : (isDio ? 9.0 : 10.0),
        worldX: x + facing * 50,
        worldY: groundY - 12,
        cd: 0,
        anim: 'idle',
        animDur: 0.2,
        animTimer: 0,
        remoteActive: false,
        remoteMode: '',
        remoteTimer: 0,
        remoteTick: 0,
        remoteX: x,
        remoteY: groundY,
        remoteFacing: facing,
        remoteDamageTaken: 0,
        remoteStunTimer: 0,
        mine: null,
        mineCd: 0,
        bubble: null,
        bubbleCd: 0,
        sha: {
          active: false,
          x: x + facing * 45,
          y: groundY,
          facing,
          timer: 17.0,
          blasts: 0,
          stunTimer: 0
        },
        shaCd: 0,
        btdPhase: 0,
        btdTimer: 0,
        btdLock: 0
      }
    };
  }

  const G = {
    mode: 'select',
    gameMode: 'bot',
    charId: 'jolyne',
    viewW: W,
    viewH: H,
    isMobileLayout: _initVp.isCompact,
    computeLogicalViewport,
    groundY: Math.round(H * _initVp.groundRatio),
    items: [],
    projectiles: [],
    history: [],
    historyTimer: 0,
    itemSpawnTimer: 5,
    p1: null,
    enemy: null,
    rebuildUI: null,
    startMatch: null,
    startOnlineMatch: null,
    sendNet: null,
    disconnectNet: null,
    applyExplosionKnockback: null,
    dealDamageToTarget: null,

    gravityDir: 0,
    gravityTimer: 0,
    currentTilt: 0,
    mihFlashAlpha: 0,
    droppedDisc: null,
    pucciQuest: null,
    timeStop: {
      active: false,
      owner: null,
      timer: 0,
      maxTimer: 5,
      baseDuration: 5,
      elapsed: 0,
      introTimer: 0,
      waveInDur: 3.0,
      waveIn: 0,
      waveOut: 0,
      rewindTimer: 0,
      isUlt: false,
      originX: 0,
      originY: 0
    },
    dioKnives: [],
    dioKnifePool: [],
    dioJosephBody: null,
    dioRoadRollerRemnant: null,
    dioCamZoom: 0,

    matchElapsed: 0,
    requiemArrowSpawned: false,
    requiemArrow: null,
    giornoButterflies: [],
    giornoSnakes: [],
    giornoPiranhas: [],
    giornoSlowState: null,
    gerLoop: null,

    net: {
      client: null,
      roomCode: '',
      matchId: '',
      isHost: false,
      connected: false,
      syncTimer: 0,
      inputTimer: 0,
      joinRetryTimer: null,
      connectTimeoutTimer: null,
      firstSyncDone: false,
      finalStateSent: false,
      localPredUntil: 0,
      lastUiKey: '',
      lastKeySig: '',
      uiCooldown: 0,
      pendingEvents: [],
      nextEventId: 1,
      dirtyState: false
    }
  };

  window.G = G;

  function blurActive() {
    if (document.activeElement && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }
  }

  function setBattleUiVisible(visible) {
    const hud = document.getElementById('hud');
    const controls = document.getElementById('controls');
    if (hud) hud.classList.toggle('hidden', !visible);
    if (controls) controls.classList.toggle('hidden', !visible);
  }

  function interruptJolyneUlt(jolyne, opponent) {
    if (!jolyne || (jolyne.oraTimer || 0) <= 0) return false;
    jolyne.oraTimer = 0;
    jolyne.oraTick = 0;
    jolyne.oraHitsLeft = 0;
    if (jolyne.stand) {
      jolyne.stand.anim = 'idle';
      jolyne.stand.animTimer = 0;
    }
    const opp = opponent || (jolyne === G.p1 ? G.enemy : G.p1);
    if (opp) {
      opp.suspended = 0;
      if (!opp.onGround && (G.gravityDir || 0) === 0) {
        opp.vy = 0;
      }
    }
    if (jolyne === G.p1) maybeRebuildUI(true);
    return true;
  }

  function isPucciMihAwakening(actor) {
    return Boolean(actor && actor.hp > 0 && actor.charId === 'pucci' && (actor.pucciStage || 1) === 3 && (actor.mihAwakenTimer || 0) > 0);
  }

  function isEnemyLockedByMihAwaken(actor) {
    if (!actor) return false;
    const other = actor === G.p1 ? G.enemy : (actor === G.enemy ? G.p1 : null);
    return isPucciMihAwakening(other);
  }

  G.isPucciMihAwakening = isPucciMihAwakening;
  G.isEnemyLockedByMihAwaken = isEnemyLockedByMihAwaken;

  function isGiornoGer(actor) {
    return Boolean(actor && actor.hp > 0 && actor.charId === 'giorno' && actor.isGer);
  }

  function isGiornoGerAwakening(actor) {
    return Boolean(actor && actor.hp > 0 && actor.charId === 'giorno' && (actor.gerAwakenTimer || 0) > 0);
  }

  function isInGerLoop() {
    return Boolean(G.gerLoop && G.gerLoop.active);
  }

  function triggerGerLoop(gerOwner, victim) {
    if (!gerOwner || !victim || gerOwner === victim || victim.hp <= 0) return false;
    if (!isGiornoGer(gerOwner) || isPucciMihAwakening(victim)) return false;
    if (G.gerLoop && G.gerLoop.active) return true;

    if (G.timeStop && G.timeStop.active) {
      resetTimeStop();
    }
    victim.choke = 0;
    victim.suspended = 0;
    victim.oraTimer = 0;
    victim.wsSleepTimer = 0;
    victim.cmoonSlamTimer = 0;
    victim.cmoonInvertTimer = 0;
    victim.dioOffscreen = false;
    victim.dioSign = null;
    victim.dioBarrage = null;
    victim.dioRoadRoller = null;
    victim.dioBlood = null;
    victim.blocking = false;
    victim.vx = 0;
    victim.kbVx = 0;
    if (victim.pickup) cancelFighterPickup(victim);

    gerOwner.vx = 0;
    gerOwner.kbVx = 0;
    gerOwner.blocking = false;

    G.gerLoop = {
      active: true,
      gerOwner,
      victim,
      timer: 4.2
    };
    if (window.SOUND && SOUND.playGerLoop) SOUND.playGerLoop();
    if (window.EFFECTS) {
      EFFECTS.shake(12, 0.5);
      EFFECTS.addExplosion(victim.x, victim.y - 68, '#fde047', 160);
    }
    maybeRebuildUI(true);
    return true;
  }

  G.isGiornoGer = isGiornoGer;
  G.isGiornoGerAwakening = isGiornoGerAwakening;
  G.isInGerLoop = isInGerLoop;
  G.triggerGerLoop = triggerGerLoop;

  function applyExplosionKnockback(target, boomX, force = 390) {
    if (!target || target.hp <= 0 || (target.unravel || 0) > 0 || isPucciMihAwakening(target) || isGiornoGer(target) || isGiornoGerAwakening(target)) return;
    interruptJolyneUlt(target);
    const gDir = G.gravityDir || 0;
    if (gDir !== 0) {
      target.kbVx = -gDir * force * 0.7;
      target.onGround = false;
      return;
    }
    const dir = target.x < boomX ? -1 : 1;
    target.kbVx = dir * force;
    if (target.onGround) {
      target.onGround = false;
      target.vy = -250;
    }
  }

  G.interruptJolyneUlt = interruptJolyneUlt;
  G.applyExplosionKnockback = applyExplosionKnockback;

  function sendNet(topicSuffix, payload) {
    if (window.NET) NET.send(G, topicSuffix, payload);
  }

  function disconnectNet() {
    if (window.NET) NET.disconnect(G, remoteKeys);
  }

  function emitNetEvent(type, payload) {
    if (G.gameMode !== 'online' || !G.net || !G.net.isHost) return;
    if (!G.net.pendingEvents) G.net.pendingEvents = [];
    G.net.pendingEvents.push(Object.assign({ id: G.net.nextEventId++, type }, payload || {}));
    if (G.net.pendingEvents.length > 24) {
      G.net.pendingEvents.shift();
    }
    G.net.dirtyState = true;
  }

  G.sendNet = sendNet;
  G.emitNetEvent = emitNetEvent;
  G.disconnectNet = disconnectNet;

  const BASE_ATTACK_CONFIG = {
    punch: { animDur: 0.28, cd: 0.42 },
    kick: { animDur: 0.40, cd: 0.52 }
  };

  const JOLYNE_STRING_RANGE = 760;
  const CLOSE_PICKUP_RANGE = 78;

  const ITEM_SPECS = {
    crate: {
      type: 'crate',
      label: 'Ящик',
      damage: 150,
      heavy: true,
      knockback: 360,
      pickupHand: 1.0,
      pickupJolyneString: 2.0,
      throwVx: 560,
      throwVy: -150,
      gravity: 980,
      rotSpeed: 4.2,
      halfW: 19,
      halfH: 18,
      hitRadiusX: 42,
      hitRadiusY: 60
    },
    brick: {
      type: 'brick',
      label: 'Кирпич',
      damage: 55,
      heavy: false,
      knockback: 0,
      pickupHand: 0,
      pickupJolyneString: 0.30,
      throwVx: 940,
      throwVy: -25,
      gravity: 120,
      rotSpeed: 13.5,
      halfW: 12,
      halfH: 7,
      hitRadiusX: 32,
      hitRadiusY: 52
    },
    scrap: {
      type: 'scrap',
      label: 'Лом',
      damage: 40,
      heavy: false,
      knockback: 0,
      pickupHand: 0,
      pickupJolyneString: 0.32,
      throwVx: 660,
      throwVy: -45,
      gravity: 650,
      rotSpeed: 9.0,
      halfW: 12,
      halfH: 6,
      hitRadiusX: 35,
      hitRadiusY: 55
    }
  };

  function getGravityLayout(curW, curH) {
    const w = curW || (window.G && G.viewW) || window.innerWidth || W;
    const h = curH || (window.G && G.viewH) || window.innerHeight || H;
    const groundY = G.groundY || Math.round(h * 0.82);
    const scale = 0.84;
    const ceilScreenY = 86;
    // Новая поверхность пола располагается гарантированно выше нижней панели кнопок #controls
    const floorScreenY = Math.min(Math.round(h * 0.78), h - 118);
    const desiredHalfSpanX = Math.max(150, (floorScreenY - ceilScreenY) / (2 * scale));
    const maxWorldHalfX = Math.max(120, w * 0.5 - 48);
    const arenaHalfSpanX = Math.min(desiredHalfSpanX, maxWorldHalfX);

    const leftWallX = Math.round(w * 0.5 - arenaHalfSpanX);
    const rightWallX = Math.round(w * 0.5 + arenaHalfSpanX);
    const camOffsetY = Math.round(floorScreenY - h * 0.5 - scale * arenaHalfSpanX);

    const minWallY = Math.max(48, Math.round(h * 0.08));
    const maxWallY = Math.max(minWallY + 260, groundY - 12);
    const midY = (minWallY + maxWallY) * 0.5;

    return {
      scale,
      leftWallX,
      rightWallX,
      minWallY,
      maxWallY,
      midY,
      floorScreenY,
      ceilScreenY,
      camOffsetY
    };
  }

  function spawnGravityObjects(curW, curH) {
    if (!G.pucciQuest) return;
    const gDir = G.gravityDir || 1;
    const layout = getGravityLayout(curW, curH);
    const spanY = Math.max(180, layout.maxWallY - layout.minWallY - 80);
    const startWallX = gDir === 1 ? layout.leftWallX : layout.rightWallX;

    // Комбинация тяжёлых машин (150 урона, быстрое падение) и куч железяк (100 урона, медленнее)
    const sequence = Math.random() < 0.5
      ? ['car', 'scrap_pile', 'car']
      : ['scrap_pile', 'car', 'scrap_pile'];

    G.pucciQuest.gravObjects = sequence.map((tp, i) => {
      const isCar = tp === 'car';
      const laneY = Math.round(layout.minWallY + 45 + ((i + 0.5) / sequence.length) * spanY + (Math.random() - 0.5) * 32);
      const clampedY = Math.max(layout.minWallY + 40, Math.min(layout.maxWallY - 40, laneY));
      const spawnOffset = isCar ? (70 + i * 195) : (45 + i * 145);
      return {
        type: tp,
        dir: gDir,
        x: startWallX - gDir * spawnOffset,
        y: clampedY,
        vx: gDir * (isCar ? (690 + Math.random() * 70) : (350 + Math.random() * 55)),
        accel: gDir * (isCar ? 540 : 210),
        rot: (Math.random() - 0.5) * (isCar ? 0.08 : 0.6),
        vr: (Math.random() < 0.5 ? -1 : 1) * (isCar ? 0.14 : (1.5 + Math.random() * 0.9)),
        w: isCar ? 54 : 46,
        h: isCar ? 108 : 66,
        dmg: isCar ? 150 : 100,
        hitDone: false,
        seed: Math.random() * 100
      };
    });
  }

  G.getGravityLayout = getGravityLayout;
  G.spawnGravityObjects = spawnGravityObjects;

  function getItemSpec(type) {
    return ITEM_SPECS[type] || ITEM_SPECS.scrap;
  }

  function getHeldItemAnchor(actor, itemType) {
    const facing = actor.facing || 1;
    if (itemType === 'crate') {
      return { x: actor.x + facing * 28, y: actor.y - 84 };
    }
    return { x: actor.x + facing * 24, y: actor.y - 80 };
  }

  function hasClearStringPath(actor, item, curW) {
    if (!actor || !item) return false;
    const width = curW || (window.G && G.viewW) || window.innerWidth || W;
    if (item.x < 20 || item.x > width - 20) return false;

    const gDir = G.gravityDir || 0;
    if (gDir !== 0) {
      const layout = getGravityLayout(width, (window.G && G.viewH) || window.innerHeight || H);
      if (item.x < layout.leftWallX - 8 || item.x > layout.rightWallX + 8) return false;
    }

    const minX = Math.min(actor.x, item.x);
    const maxX = Math.max(actor.x, item.x);
    // Не притягивать предмет сквозь другой целый ящик, стоящий прямо на пути
    if (maxX - minX > 70) {
      for (const other of G.items) {
        if (!other || other === item || other.taken || other.beingPickedUp || other.type !== 'crate') continue;
        if (other.x > minX + 34 && other.x < maxX - 34) {
          return false;
        }
      }
    }

    // Проверка твёрдых падающих препятствий C-Moon на линии нити
    if (G.pucciQuest && G.pucciQuest.gravObjects && G.pucciQuest.gravObjects.length > 0) {
      const x1 = actor.x + (actor.facing || 1) * 20;
      const y1 = actor.y - 86;
      const x2 = item.x;
      const y2 = item.y - (item.type === 'crate' ? 18 : 7);
      const dx = x2 - x1;
      const dy = y2 - y1;
      const lenSq = dx * dx + dy * dy || 1;
      for (const obj of G.pucciQuest.gravObjects) {
        const t = Math.max(0, Math.min(1, ((obj.x - x1) * dx + (obj.y - y1) * dy) / lenSq));
        const px = x1 + dx * t;
        const py = y1 + dy * t;
        if (Math.hypot(obj.x - px, obj.y - py) < 34) return false;
      }
    }
    return true;
  }

  function cancelFighterPickup(fighter) {
    if (!fighter || !fighter.pickup) return;
    const pk = fighter.pickup;
    const it = pk.item;
    const curW = (window.G && G.viewW) || window.innerWidth || W;
    if (it) {
      it.beingPickedUp = false;
      it.taken = false;
      it.x = Math.max(40, Math.min(curW - 40, pk.curX || it.x));
      it.y = G.groundY;
    }
    fighter.pickup = null;
    fighter.stringPull = null;
    if (fighter === G.p1) maybeRebuildUI(true);
  }

  function throwFighterItem(actor, isLocalP1) {
    if (!actor || !actor.item || actor.item.type === 'bone') return false;
    const spec = getItemSpec(actor.item.type);
    const ownerTag = isLocalP1 ? 'p1' : 'enemy';
    const gDir = G.gravityDir || 0;
    const isGravSide = gDir !== 0 && !actor.cmoonFlying && !(actor.charId === 'pucci' && (actor.pucciStage || 1) === 3);

    actor.anim = 'throw';
    actor.animDur = spec.type === 'crate' ? 0.28 : 0.18;
    actor.animTimer = actor.animDur;

    if (isGravSide) {
      const sDir = actor.facing * (-gDir);
      G.projectiles.push({
        owner: ownerTag,
        x: actor.x - gDir * 68,
        y: actor.y + sDir * 30,
        vx: -gDir * (spec.type === 'crate' ? 280 : 35),
        vy: sDir * spec.throwVx,
        gravity: spec.gravity,
        rot: 0,
        rotSpeed: sDir * spec.rotSpeed,
        type: spec.type,
        hitDone: false
      });
    } else {
      const anchor = getHeldItemAnchor(actor, spec.type);
      G.projectiles.push({
        owner: ownerTag,
        x: anchor.x + actor.facing * 8,
        y: anchor.y,
        vx: actor.facing * spec.throwVx,
        vy: spec.throwVy,
        gravity: spec.gravity,
        rot: 0,
        rotSpeed: actor.facing * spec.rotSpeed,
        type: spec.type,
        hitDone: false
      });
    }
    actor.item = null;
    if (isLocalP1) maybeRebuildUI(true);
    return true;
  }

  function startFighterPickup(actor, isLocalP1, curW) {
    if (!actor || actor.item || actor.pickup) return false;
    const isJolyne = actor.charId === 'jolyne';
    const canUseString = isJolyne && (actor.discStolenTimer || 0) <= 0;
    const maxDist = canUseString ? JOLYNE_STRING_RANGE : CLOSE_PICKUP_RANGE;

    let bestItem = null;
    let bestDist = Infinity;
    for (const it of G.items) {
      if (!it || it.taken || it.beingPickedUp) continue;
      const d = Math.hypot(it.x - actor.x, (it.y - 12) - (actor.y - 40));
      if (d > maxDist || d >= bestDist) continue;
      if (canUseString && d > CLOSE_PICKUP_RANGE && !hasClearStringPath(actor, it, curW)) continue;
      bestDist = d;
      bestItem = it;
    }
    if (!bestItem) return false;

    const spec = getItemSpec(bestItem.type);
    if (Math.abs(bestItem.x - actor.x) > 8) {
      actor.facing = bestItem.x >= actor.x ? 1 : -1;
    }

    const useString = canUseString && (bestItem.type === 'crate' || bestDist > CLOSE_PICKUP_RANGE);

    // Кирпич вплотную подбирается мгновенно и легко
    if (bestItem.type !== 'crate' && !useString) {
      bestItem.taken = true;
      bestItem.beingPickedUp = false;
      actor.item = bestItem;
      actor.anim = 'throw';
      actor.animDur = 0.12;
      actor.animTimer = 0.12;
      if (isLocalP1) maybeRebuildUI(true);
      return true;
    }

    const duration = useString ? spec.pickupJolyneString : spec.pickupHand;
    if (duration <= 0) {
      bestItem.taken = true;
      bestItem.beingPickedUp = false;
      actor.item = bestItem;
      if (isLocalP1) maybeRebuildUI(true);
      return true;
    }

    bestItem.beingPickedUp = true;
    actor.blocking = false;
    actor.vx = 0;
    actor.pickup = {
      item: bestItem,
      type: bestItem.type,
      mode: useString ? 'string' : 'hand',
      elapsed: 0,
      duration,
      startX: bestItem.x,
      startY: bestItem.y,
      curX: bestItem.x,
      curY: bestItem.y,
      rot: 0,
      latchSparkDone: false
    };
    if (isLocalP1) maybeRebuildUI(true);
    return true;
  }

  G.ITEM_SPECS = ITEM_SPECS;
  G.JOLYNE_STRING_RANGE = JOLYNE_STRING_RANGE;
  G.CLOSE_PICKUP_RANGE = CLOSE_PICKUP_RANGE;
  G.getItemSpec = getItemSpec;
  G.getHeldItemAnchor = getHeldItemAnchor;
  G.hasClearStringPath = hasClearStringPath;
  G.cancelFighterPickup = cancelFighterPickup;
  G.throwFighterItem = throwFighterItem;
  G.startFighterPickup = startFighterPickup;

  function isTimeStoppedBy(actor) {
    return Boolean(actor && G.timeStop && G.timeStop.active && G.timeStop.owner === actor);
  }

  function isTimeFrozenFor(actor) {
    return Boolean(actor && G.timeStop && G.timeStop.active && G.timeStop.owner !== actor);
  }

  const DIO_KNIFE_RANGE = 260;

  function isDioInKnifeRange(actor, targetOverride) {
    if (!actor) return false;
    const target = targetOverride || (actor === G.p1 ? G.enemy : G.p1);
    if (!target || target.hp <= 0) return false;
    return Math.hypot(target.x - actor.x, target.y - actor.y) <= DIO_KNIFE_RANGE;
  }

  function getPucciAccelMultiplier() {
    const candidates = [G.p1, G.enemy];
    for (let i = 0; i < candidates.length; i++) {
      const f = candidates[i];
      if (f && f.hp > 0 && f.charId === 'pucci' && (f.pucciStage || 1) === 3 && (f.mihAwakenTimer || 0) <= 0) {
        const mihTime = Math.max(0, Math.min(25, f.mihTime || 0));
        const bonus = Math.floor(mihTime / 2) * 35;
        return 1 + bonus / 360;
      }
    }
    return 1;
  }

  function getDioNextTsDuration(actor) {
    return Math.max(1, 5 - (actor ? (actor.dioTsUses || 0) : 0) * 0.5);
  }

  function canDioBloodDrain(actor) {
    if (!actor || actor.charId !== 'dio') return false;
    return !actor.dioHighForm && actor.hp > 0 && actor.hp < actor.maxHp * 0.15 && (actor.hits || 0) >= (actor.ultReq || 40);
  }

  function canDioUseTimeStop(actor) {
    if (!actor || actor.charId !== 'dio' || actor.hp <= 0) return false;
    if ((actor.dioTsCd || 0) > 0) return false;
    if (G.timeStop && G.timeStop.active) return false;
    if ((actor.discStolenTimer || 0) > 0) return false;
    return canPerformAction(actor, 'st2');
  }

  function canDioUseStandSkill(actor, actName, targetOverride) {
    if (!actor || actor.charId !== 'dio' || actor.hp <= 0) return false;
    const s = actor.stand;
    // Без активного The World Знак (sp1) и Кик (sp2) строго недоступны!
    if (!s || !s.active) return false;
    if ((actor.discStolenTimer || 0) > 0) return false;
    if (!canPerformAction(actor, actName)) return false;
    const inTs = isTimeStoppedBy(actor);
    if (actName === 'sp1') {
      return inTs
        ? (!actor.dioKnivesUsedThisTs && isDioInKnifeRange(actor, targetOverride))
        : ((actor.dioSignCd || 0) <= 0 && !actor.dioSign);
    }
    if (actName === 'sp2') {
      return inTs ? !actor.dioBarrage : ((actor.dioKickCd || 0) <= 0);
    }
    return false;
  }

  function acquireDioKnife(owner, startX, startY, targetX, targetY, vx, vy, angle, dmg, style) {
    const kn = G.dioKnifePool.length > 0 ? G.dioKnifePool.pop() : {};
    kn.owner = owner;
    kn.startX = startX;
    kn.startY = startY;
    kn.targetX = targetX;
    kn.targetY = targetY;
    kn.x = startX;
    kn.y = startY;
    kn.vx = vx;
    kn.vy = vy;
    kn.baseSpeed = Math.hypot(vx, vy) || 900;
    kn.accel = 1.0;
    kn.angle = angle;
    kn.dmg = dmg;
    kn.style = style || 0;
    kn.spawnProg = 0;
    kn.frozen = true;
    kn.hitDone = false;
    return kn;
  }

  function releaseDioKnife(kn) {
    if (!kn) return;
    if (G.dioKnifePool.length < 28) {
      G.dioKnifePool.push(kn);
    }
  }

  function startTimeStop(actor, customDur = 0, isUlt = false) {
    if (!actor) return;
    // Не допускаем бесконечного продления уже активной обычной Остановки Времени
    if (!isUlt && G.timeStop && G.timeStop.active) return;
    let dur = customDur;
    let isFirstTs = false;
    let introDur = 0;
    if (!isUlt) {
      dur = getDioNextTsDuration(actor);
      isFirstTs = !actor.dioFirstTsDone;
      actor.dioFirstTsDone = true;
      introDur = isFirstTs ? 3.0 : 2.0;
      actor.dioTsUses = (actor.dioTsUses || 0) + 1;
      actor.dioTsPenalty = Math.min(110, Math.max(0, (actor.dioTsUses - 1) * 22));
      actor.dioTsCd = 18.0;
      actor.dioKnivesUsedThisTs = false;
      if (actor.stand) {
        actor.stand.active = true;
        actor.stand.mode = 1;
      }
    }
    G.timeStop.active = true;
    G.timeStop.owner = actor;
    G.timeStop.baseDuration = dur;
    G.timeStop.elapsed = 0;
    G.timeStop.introTimer = introDur;
    G.timeStop.waveInDur = isUlt ? 3.0 : introDur;
    G.timeStop.timer = dur;
    G.timeStop.maxTimer = dur;
    G.timeStop.waveIn = 1.0;
    G.timeStop.waveOut = 0;
    G.timeStop.isUlt = Boolean(isUlt);
    if (!isUlt) {
      actor.vx = 0;
      actor.vy = 0;
      actor.blocking = false;
    }
    const tsGDir = G.gravityDir || 0;
    G.timeStop.originX = tsGDir !== 0 ? (actor.x - tsGDir * 75) : actor.x;
    G.timeStop.originY = tsGDir !== 0 ? actor.y : (actor.y - 75);
    if (window.SOUND) {
      if (SOUND.pauseBattleMusicForTimeStop) SOUND.pauseBattleMusicForTimeStop();
      if (isUlt) {
        if (SOUND.playDioUltTimeStopSfx) SOUND.playDioUltTimeStopSfx();
        if (actor.dioRoadRoller && SOUND.playDioRoadRoller) SOUND.playDioRoadRoller();
      } else if (SOUND.playTimeStop) {
        SOUND.playTimeStop(true, isFirstTs);
      }
    }
    if (window.EFFECTS) EFFECTS.addMenacing(tsGDir !== 0 ? (actor.x - tsGDir * 115) : actor.x, tsGDir !== 0 ? actor.y : (actor.y - 115), '#facc15');
    maybeRebuildUI(true);
  }

  function endTimeStop(triggerWave = true) {
    const wasActive = Boolean(G.timeStop && G.timeStop.active);
    if (G.timeStop) {
      const owner = G.timeStop.owner;
      G.timeStop.active = false;
      G.timeStop.owner = null;
      G.timeStop.timer = 0;
      G.timeStop.elapsed = 0;
      G.timeStop.introTimer = 0;
      G.timeStop.isUlt = false;
      if (owner) {
        const tsGDir = G.gravityDir || 0;
        G.timeStop.originX = tsGDir !== 0 ? (owner.x - tsGDir * 75) : owner.x;
        G.timeStop.originY = tsGDir !== 0 ? owner.y : (owner.y - 75);
      }
      if (wasActive && triggerWave) {
        G.timeStop.waveOut = 1.0;
        if (window.SOUND && SOUND.playTimeStop) SOUND.playTimeStop(false);
      }
    }
    if (window.SOUND && SOUND.resumeBattleMusicFromTimeStop) {
      SOUND.resumeBattleMusicFromTimeStop();
    }
    // Все замершие ножи мгновенно срываются с мест и ускоряются в противника!
    if (G.dioKnives && G.dioKnives.length > 0) {
      for (let i = 0; i < G.dioKnives.length; i++) {
        const kn = G.dioKnives[i];
        if (kn.frozen) {
          kn.frozen = false;
          kn.spawnProg = 1;
          kn.x = kn.targetX;
          kn.y = kn.targetY;
          kn.accel = 0.55;
        }
      }
    }
    maybeRebuildUI(true);
  }

  function resetTimeStop() {
    if (G.timeStop) {
      G.timeStop.active = false;
      G.timeStop.owner = null;
      G.timeStop.timer = 0;
      G.timeStop.maxTimer = 5;
      G.timeStop.baseDuration = 5;
      G.timeStop.elapsed = 0;
      G.timeStop.introTimer = 0;
      G.timeStop.waveIn = 0;
      G.timeStop.waveOut = 0;
      G.timeStop.rewindTimer = 0;
      G.timeStop.isUlt = false;
    }
    while (G.dioKnives && G.dioKnives.length > 0) {
      releaseDioKnife(G.dioKnives.pop());
    }
    G.dioJosephBody = null;
    G.dioRoadRollerRemnant = null;
    G.dioCamZoom = 0;
    if (window.SOUND) {
      if (SOUND.stopTimeStopAudio) SOUND.stopTimeStopAudio();
      if (SOUND.resumeBattleMusicFromTimeStop) SOUND.resumeBattleMusicFromTimeStop();
    }
  }

  G.isTimeStoppedBy = isTimeStoppedBy;
  G.isTimeFrozenFor = isTimeFrozenFor;
  G.isDioInKnifeRange = isDioInKnifeRange;
  G.getPucciAccelMultiplier = getPucciAccelMultiplier;
  G.getDioNextTsDuration = getDioNextTsDuration;
  G.canDioBloodDrain = canDioBloodDrain;
  G.canDioUseTimeStop = canDioUseTimeStop;
  G.canDioUseStandSkill = canDioUseStandSkill;
  G.releaseDioKnife = releaseDioKnife;
  G.startTimeStop = startTimeStop;
  G.endTimeStop = endTimeStop;
  G.resetTimeStop = resetTimeStop;

  function isStandAttackActive(actor) {
    if (!actor || !actor.stand) return false;
    const s = actor.stand;
    const isPucci = actor.charId === 'pucci';
    const st = actor.pucciStage || 1;
    return Boolean((s.active && (actor.charId === 'jolyne' || actor.charId === 'dio' || actor.charId === 'giorno' || isPucci || s.mode === 1)) || (isPucci && st === 3) || (actor.charId === 'giorno' && actor.isGer));
  }

  function isGiornoInSnakeRange(actor, targetOverride) {
    if (!actor) return false;
    const target = targetOverride || (actor === G.p1 ? G.enemy : G.p1);
    if (!target || target.hp <= 0) return false;
    const gDir = G.gravityDir || 0;
    if (gDir !== 0) {
      return Math.abs(actor.y - target.y) <= 210 && Math.abs(actor.x - target.x) <= 125;
    }
    return Math.abs(actor.x - target.x) <= 210 && Math.abs(actor.y - target.y) <= 125;
  }

  function isGiornoInUltRange(actor, targetOverride) {
    if (!actor) return false;
    const target = targetOverride || (actor === G.p1 ? G.enemy : G.p1);
    if (!target || target.hp <= 0) return false;
    const gDir = G.gravityDir || 0;
    if (gDir !== 0) {
      return Math.abs(actor.y - target.y) <= 220 && Math.abs(actor.x - target.x) <= 125;
    }
    return Math.abs(actor.x - target.x) <= 220 && Math.abs(actor.y - target.y) <= 125;
  }

  function getRequiemArrowPrompt(actor) {
    if (!actor || actor.hp <= 0) return null;
    if (actor.charId === 'giorno' && actor.hasRequiemArrow && !actor.isGer && (actor.gerAwakenTimer || 0) <= 0) {
      return 'stab';
    }
    const arr = G.requiemArrow;
    if (!arr || !arr.active || arr.destroyed || arr.pickedUpBy || arr.state !== 'landed') return null;
    if (arr.busyBy && arr.busyBy !== actor) return null;
    const dist = Math.hypot(actor.x - arr.x, actor.y - arr.y);
    if (dist > 95) return null;
    if (actor.charId === 'giorno' && !actor.isGer && !actor.hasRequiemArrow) return 'pickup';
    if (actor.charId !== 'giorno') return 'destroy';
    return null;
  }

  G.isGiornoInSnakeRange = isGiornoInSnakeRange;
  G.isGiornoInUltRange = isGiornoInUltRange;
  G.getRequiemArrowPrompt = getRequiemArrowPrompt;

  function getActionLock(actor) {
    if (!actor || !actor.stand) return 'none';
    const s = actor.stand;
    const isPucci = actor.charId === 'pucci';
    const st = actor.pucciStage || 1;

    if (isInGerLoop()) return 'ger_loop';
    if ((actor.gerAwakenTimer || 0) > 0) return 'ger_awaken';
    if (isTimeFrozenFor(actor)) return 'time_frozen';
    if (isEnemyLockedByMihAwaken(actor)) return 'mih_awaken_freeze';
    if (isTimeStoppedBy(actor) && (G.timeStop.introTimer || 0) > 0) return 'dio_ts_intro';
    if ((actor.roadRollerTrapped || 0) > 0) return 'rr_trapped';
    if ((s.btdPhase || 0) > 0) return 'btd';
    if ((actor.choke || 0) > 0 || (actor.suspended || 0) > 0 || (actor.giornoUltJuggle || 0) > 0 || (actor.cmoonSlamTimer || 0) > 0 || (actor.giornoReflectStun || 0) > 0) return 'cc';
    if ((actor.mihAwakenTimer || 0) > 0) return 'mih_awaken';
    if ((actor.oraTimer || 0) > 0) return 'jolyne_ult';
    if (actor.giornoUlt) return 'giorno_ult';
    if (actor.giornoSnakeCast) return 'giorno_ability';
    if (actor.dioRoadRoller || actor.dioBlood) return 'dio_ult';
    if (actor.dioSign || actor.dioBarrage || (actor.dioKnifeJump || 0) > 0 || (actor.anim === 'dioPowerKick' && (actor.animTimer || 0) > 0)) return 'dio_ability';
    if (actor.giornoTree && actor.giornoTree.seated) return 'giorno_tree';
    if (actor.pickup) return 'pickup';

    if (isPucci && st === 1 && s.remoteActive) {
      return s.remoteMode === 'disc' ? 'ws_disc' : 'ws_ability';
    }
    if (isPucci && st === 1 && s.active && s.anim === 'gun' && (s.animTimer || 0) > 0) {
      return 'ws_gun';
    }
    if (isPucci && st === 3 && (actor.mihDashTimer || 0) > 0) {
      return 'mih_dash';
    }
    if (actor.charId === 'kira' && s.active && s.mode === 1 && (s.anim === 'slam' || s.anim === 'belly') && (s.animTimer || 0) > 0) {
      return 'kira_cast';
    }
    if (actor.charId === 'kira' && s.bubble) {
      return 'kira_bubble';
    }
    if (actor.charId === 'jolyne' && (actor.unravel || 0) > 0) {
      return 'jolyne_unravel';
    }
    return 'none';
  }

  function canPerformAction(actor, actName) {
    // Без The World (stand.active === false) Знак (sp1) и Кик (sp2) у Дио строго запрещены
    if (actor && actor.charId === 'dio' && (actName === 'sp1' || actName === 'sp2')) {
      if (!actor.stand || !actor.stand.active) return false;
    }
    // Без активированного Gold Experience дерево (sp1) и змея (sp2) Джорно строго запрещены
    if (actor && actor.charId === 'giorno' && (actName === 'sp1' || actName === 'sp2')) {
      if (!actor.stand || !actor.stand.active) return false;
    }
    if (actName === 'punch' && actor) {
      const isKiraBubble = actor.charId === 'kira' && actor.stand && Boolean(actor.stand.bubble);
      if (!isKiraBubble && !canPerformPunch(actor)) return false;
    }
    const lock = getActionLock(actor);
    if (lock === 'none') return true;
    if (lock === 'ger_loop' || lock === 'ger_awaken' || lock === 'time_frozen' || lock === 'mih_awaken_freeze' || lock === 'dio_ts_intro' || lock === 'btd' || lock === 'cc' || lock === 'mih_awaken' || lock === 'jolyne_ult' || lock === 'giorno_ult' || lock === 'giorno_ability' || lock === 'mih_dash' || lock === 'dio_ult' || lock === 'dio_ability') {
      return false;
    }
    if (lock === 'giorno_tree') {
      return actName === 'treeJumpLeft' || actName === 'treeJumpRight' || actName === 'punch' || actName === 'kick' || actName === 'st1';
    }
    if (lock === 'rr_trapped') {
      return actName === 'punch' || actName === 'kick';
    }
    if (lock === 'pickup') {
      return actName === 'item';
    }
    if (lock === 'ws_disc' || lock === 'ws_ability' || lock === 'ws_gun') {
      return actName === 'jump';
    }
    if (lock === 'kira_cast') {
      return actName === 'jump';
    }
    if (lock === 'kira_bubble') {
      return actName === 'punch' || actName === 'kick' || actName === 'sp2' || actName === 'st1';
    }
    if (lock === 'jolyne_unravel') {
      return actName !== 'sp1' && actName !== 'sp2' && actName !== 'ult';
    }
    return false;
  }

  function canPerformPunch(actor) {
    if (!actor) return false;
    const st = actor.punchStamina !== undefined ? actor.punchStamina : (actor.maxPunchStamina || getMaxPunchStamina(actor.charId));
    return st >= 1;
  }

  function consumePunchStamina(actor) {
    if (!actor) return;
    const maxSt = actor.maxPunchStamina || getMaxPunchStamina(actor.charId);
    const cur = actor.punchStamina !== undefined ? actor.punchStamina : maxSt;
    actor.punchStamina = Math.max(0, cur - 1);
    actor.punchIdleTimer = 0;
    actor.punchRegenSecTimer = 0;
    actor.punchRegenTickTimer = 0;
    actor.punchRegenRate = 1;
  }

  function updatePunchStamina(actor, dt) {
    if (!actor || actor.hp <= 0 || dt <= 0) return;
    const maxSt = actor.maxPunchStamina || getMaxPunchStamina(actor.charId);
    if (actor.punchStamina === undefined) actor.punchStamina = maxSt;
    if (actor.punchStamina >= maxSt) {
      actor.punchStamina = maxSt;
      actor.punchIdleTimer = 0;
      actor.punchRegenSecTimer = 0;
      actor.punchRegenTickTimer = 0;
      actor.punchRegenRate = 1;
      return;
    }
    let stepDt = dt;
    const prevIdle = actor.punchIdleTimer || 0;
    if (prevIdle < 3.0) {
      const nextIdle = prevIdle + stepDt;
      if (nextIdle < 3.0) {
        actor.punchIdleTimer = nextIdle;
        return;
      }
      actor.punchIdleTimer = 3.0;
      actor.punchRegenRate = 1;
      actor.punchRegenSecTimer = 0;
      actor.punchRegenTickTimer = 0;
      stepDt = nextIdle - 3.0;
      if (stepDt <= 0) return;
    }
    let rate = actor.punchRegenRate || 1;
    let secTimer = (actor.punchRegenSecTimer || 0) + stepDt;
    let tickTimer = (actor.punchRegenTickTimer || 0) + stepDt;
    while (actor.punchStamina < maxSt) {
      const interval = 1 / rate;
      if (tickTimer + 1e-9 >= interval) {
        tickTimer -= interval;
        actor.punchStamina = Math.min(maxSt, actor.punchStamina + 1);
      } else {
        break;
      }
    }
    while (secTimer >= 1.0) {
      secTimer -= 1.0;
      rate *= 2;
    }
    if (actor.punchStamina >= maxSt) {
      actor.punchStamina = maxSt;
      actor.punchIdleTimer = 0;
      actor.punchRegenSecTimer = 0;
      actor.punchRegenTickTimer = 0;
      actor.punchRegenRate = 1;
    } else {
      actor.punchRegenRate = rate;
      actor.punchRegenSecTimer = secTimer;
      actor.punchRegenTickTimer = tickTimer;
    }
  }

  function canPerformBaseAttack(actor) {
    if (!actor) return false;
    if (isStandAttackActive(actor)) return true;
    if ((actor.attackCd || 0) > 0) return false;
    if ((actor.anim === 'punch' || actor.anim === 'kick') && (actor.animTimer || 0) > 0) return false;
    return true;
  }

  G.BASE_ATTACK_CONFIG = BASE_ATTACK_CONFIG;
  G.isStandAttackActive = isStandAttackActive;
  G.getActionLock = getActionLock;
  G.canPerformAction = canPerformAction;
  G.canPerformBaseAttack = canPerformBaseAttack;
  G.canPerformPunch = canPerformPunch;
  G.consumePunchStamina = consumePunchStamina;
  G.updatePunchStamina = updatePunchStamina;

  function computeUiKey(p) {
    if (!p) return '';
    const s = p.stand;
    const matchEnded = (p.hp <= 0 || (G.enemy && G.enemy.hp <= 0)) ? 1 : 0;
    return [
      p.charId,
      p.pucciStage || 1,
      matchEnded,
      s.active ? 1 : 0,
      s.mode,
      (s.cd || 0) > 0 ? 1 : 0,
      (s.stamina || 0) >= 1.2 ? 1 : 0,
      s.bubble ? 1 : 0,
      s.mine ? 1 : 0,
      s.remoteActive ? 1 : 0,
      (p.chokeCd || 0) > 0 ? 1 : 0,
      (G.enemy && (G.enemy.choke || 0) > 0) ? 1 : 0,
      (p.unravel || 0) > 0 ? 1 : 0,
      s.mineCd > 0 ? 1 : 0,
      s.bubbleCd > 0 ? 1 : 0,
      s.shaCd > 0 ? 1 : 0,
      s.btdLock > 0 ? 1 : 0,
      (p.discStolenTimer || 0) > 0 ? 1 : 0,
      (G.gravityDir || 0) !== 0 ? 1 : 0,
      p.cmoonFlying ? 1 : 0,
      p.unravelCd > 0 ? 1 : 0,
      (p.wsRushCd || 0) > 0 ? 1 : 0,
      (p.wsDiscCd || 0) > 0 ? 1 : 0,
      (p.wsGunCd || 0) > 0 ? 1 : 0,
      (p.wsSleepCd || 0) > 0 ? 1 : 0,
      (p.cmoonGravCd || 0) > 0 ? 1 : 0,
      (p.cmoonFlyCd || 0) > 0 ? 1 : 0,
      ((p.mihTime || 0) >= 14 && (p.mihDashCd || 0) <= 0) ? 1 : 0,
      p.hits >= p.ultReq ? 1 : 0,
      (p.dioSignCd || 0) > 0 ? 1 : 0,
      (p.dioKickCd || 0) > 0 ? 1 : 0,
      (p.dioTsCd || 0) > 0 ? 1 : 0,
      (G.timeStop && G.timeStop.active) ? 1 : 0,
      (G.timeStop && (G.timeStop.introTimer || 0) > 0) ? 1 : 0,
      isTimeStoppedBy(p) ? 1 : 0,
      p.dioKnivesUsedThisTs ? 1 : 0,
      canDioUseStandSkill(p, 'sp1') ? 1 : 0,
      canDioBloodDrain(p) ? 1 : 0,
      p.dioHighForm ? 1 : 0,
      p.giornoTree ? 1 : 0,
      (p.giornoTreeCd || 0) > 0 ? 1 : 0,
      (p.giornoSnakeCd || 0) > 0 ? 1 : 0,
      p.charId === 'giorno' ? (isGiornoInSnakeRange(p) ? 1 : 0) : 0,
      p.charId === 'giorno' ? (isGiornoInUltRange(p) ? 1 : 0) : 0,
      getRequiemArrowPrompt(p) || '',
      p.hasRequiemArrow ? 1 : 0,
      p.isGer ? 1 : 0,
      (p.gerAwakenTimer || 0) > 0 ? 1 : 0,
      (G.giornoSlowState && G.giornoSlowState.active) ? 1 : 0,
      canPerformPunch(p) ? 1 : 0,
      getActionLock(p)
    ].join('|');
  }

  function maybeRebuildUI(force = false) {
    if (!G.p1 || typeof RENDER === 'undefined' || !RENDER.buildControls) return;
    const key = computeUiKey(G.p1);
    if (force || (key !== G.net.lastUiKey && G.net.uiCooldown <= 0)) {
      G.net.lastUiKey = key;
      G.net.uiCooldown = 0.14;
      RENDER.buildControls(G, keys, acts);
    }
  }

  function initPucciQuestIfNeeded() {
    const hasPucci = (G.p1 && G.p1.charId === 'pucci') || (G.enemy && G.enemy.charId === 'pucci');
    if (!hasPucci) {
      G.pucciQuest = null;
      return;
    }
    G.pucciQuest = {
      boneSpawnTimer: 4 + Math.random() * 14,
      bone: null,
      boneTaken: false,
      ritualZone: null,
      ritualTimer: 0,
      greenBaby: null,
      skyBeamTimer: 18.0,
      skyBeam: null,
      gravObjects: []
    };
  }

  function interruptRemoteStand(pucciFighter) {
    const s = pucciFighter.stand;
    if (!s || !s.remoteActive) return;
    if (s.remoteMode === 'rush') pucciFighter.wsRushCd = 5.0;
    else if (s.remoteMode === 'disc') pucciFighter.wsDiscCd = 10.0;
    else if (s.remoteMode === 'sleep') pucciFighter.wsSleepCd = 18.0;
    s.remoteActive = false;
    s.remoteMode = '';
    s.remoteTimer = 0;
    s.remoteDamageTaken = 0;
    s.remoteStunTimer = 0;
    if (pucciFighter === G.p1) maybeRebuildUI(true);
  }

  function spawnGiornoButterfly(owner, sx, sy) {
    if (!owner || !G.giornoButterflies) return;
    while (G.giornoButterflies.length >= 3) {
      G.giornoButterflies.shift();
    }
    const curW = (window.G && G.viewW) || window.innerWidth || W;
    const gDir = G.gravityDir || 0;
    const layout = gDir !== 0 ? getGravityLayout(curW, (window.G && G.viewH) || window.innerHeight || H) : null;
    let bX, bY, tx, ty;
    if (gDir !== 0 && layout) {
      const wallX = gDir === -1 ? layout.leftWallX : layout.rightWallX;
      const lowX = Math.min(Math.min(layout.leftWallX + 18, wallX - gDir * 48), Math.max(layout.rightWallX - 18, wallX - gDir * 145));
      const highX = Math.max(Math.min(layout.leftWallX + 18, wallX - gDir * 48), Math.max(layout.rightWallX - 18, wallX - gDir * 145));
      bX = Math.max(lowX, Math.min(highX, sx || (wallX - gDir * 85)));
      bY = Math.max(layout.minWallY + 20, Math.min(layout.maxWallY - 20, sy || owner.y));
      tx = lowX + Math.random() * Math.max(24, highX - lowX);
      ty = layout.minWallY + 20 + Math.random() * Math.max(60, (layout.maxWallY - layout.minWallY) - 40);
    } else {
      const minBandY = Math.max(95, G.groundY - 145);
      const maxBandY = Math.max(minBandY + 25, G.groundY - 48);
      bX = Math.max(48, Math.min(curW - 48, sx || owner.x));
      bY = Math.max(minBandY, Math.min(maxBandY, sy || (owner.y - 82)));
      tx = Math.max(64, Math.min(curW - 64, (bX > curW * 0.5 ? 0.2 : 0.8) * curW + (Math.random() - 0.5) * 200));
      ty = minBandY + Math.random() * (maxBandY - minBandY);
    }
    G.giornoButterflies.push({
      owner,
      x: bX,
      y: bY,
      vx: (Math.random() < 0.5 ? -1 : 1) * 130,
      vy: (Math.random() - 0.5) * 40,
      tx,
      ty,
      wanderTimer: 0.9,
      life: 10.0,
      phase: Math.random() * 10,
      reflectCd: 0
    });
    if (window.SOUND && SOUND.playGiornoLifeCreate) SOUND.playGiornoLifeCreate();
    if (window.EFFECTS) EFFECTS.addHitSpark(bX, bY, '#fde047');
  }

  function destroyGiornoTree(owner) {
    if (!owner || !owner.giornoTree) return;
    const tr = owner.giornoTree;
    const wasSeated = Boolean(tr.seated);
    const fxX = tr.gravDir && tr.gravDir !== 0 ? (tr.wallX - tr.gravDir * 55) : tr.x;
    const fxY = tr.gravDir && tr.gravDir !== 0 ? tr.y : ((tr.baseY || G.groundY) - 65);
    owner.giornoTree = null;
    // ВАЖНО: перезарядка 8 секунд начинается ТОЛЬКО после фактического разрушения дерева!
    owner.giornoTreeCd = 8.0;
    if (wasSeated && owner.charId === 'giorno') {
      owner.onGround = false;
      owner.vy = 0;
    }
    if (window.EFFECTS) EFFECTS.addExplosion(fxX, fxY, '#22c55e', 95);
    if (window.SOUND && SOUND.playGiornoTreeBreak) SOUND.playGiornoTreeBreak();
    if (owner === G.p1) maybeRebuildUI(true);
  }

  function launchGiornoFromTree(actor, dir) {
    if (!actor || !actor.giornoTree || !actor.giornoTree.seated) return false;
    const tr = actor.giornoTree;
    tr.seated = false;
    const jumpDir = dir < 0 ? -1 : 1;
    actor.facing = jumpDir;
    actor.onGround = false;
    actor.anim = 'treeJump';
    actor.animDur = 0.42;
    actor.animTimer = 0.42;
    actor.giornoTreeJumpTimer = 0.42;
    actor.giornoTreeJumpDir = jumpDir;
    const gDir = G.gravityDir || 0;
    if (gDir !== 0) {
      const sDir = jumpDir * (-gDir);
      actor.vx = -gDir * 520;
      actor.vy = sDir * 310;
    } else {
      actor.vx = jumpDir * 340;
      actor.vy = -520;
    }
    if (window.EFFECTS) EFFECTS.addHitSpark(actor.x, gDir !== 0 ? actor.y : (actor.y - 45), '#22c55e');
    if (actor === G.p1) maybeRebuildUI(true);
    return true;
  }

  function applyGiornoPoison(target, owner) {
    if (!target || target.hp <= 0) return false;
    if (isGiornoGer(target) || isPucciMihAwakening(target) || (target.unravel || 0) > 0) return false;
    // Яд не продлевается повторно, пока уже активен
    if (target.giornoPoison && target.giornoPoison.timer > 0) return false;
    target.giornoPoison = {
      owner: owner || null,
      ticksLeft: 5,
      tickTimer: 1.0,
      timer: 5.0
    };
    return true;
  }

  function reflectGiornoLifeDamage(owner, attacker, rawDmg, hitOpts = {}) {
    if (!attacker || attacker.hp <= 0 || attacker === owner) return false;
    if (hitOpts.isReflected || isPucciMihAwakening(attacker)) return false;
    if (isGiornoGer(attacker) || isGiornoGerAwakening(attacker)) return false;

    const reflectedDmg = Math.max(1, Math.round((rawDmg || 0) * 0.60));
    dealDamageToTarget(owner, attacker, reflectedDmg, attacker.x, attacker.y - 65, '#fde047', Boolean(hitOpts.heavy), { isReflected: true });

    const gDir = G.gravityDir || 0;
    const kb = hitOpts.knockback || (hitOpts.heavy ? 340 : 180);
    if (kb > 0) {
      if (gDir !== 0) {
        attacker.kbVx = -gDir * kb * 0.7;
        attacker.onGround = false;
      } else {
        const pushDir = hitOpts.originX !== undefined ? (attacker.x >= hitOpts.originX ? 1 : -1) : -(attacker.facing || 1);
        attacker.kbVx = pushDir * kb;
        if (attacker.onGround) {
          attacker.onGround = false;
          attacker.vy = -175;
        }
      }
    }

    if (hitOpts.ccType === 'choke') {
      attacker.choke = hitOpts.ccDur || 2.0;
      attacker.chokeActions = 0;
      attacker.chokeBonusTotal = 0;
    } else if (hitOpts.ccType === 'sleep') {
      attacker.wsSleepTimer = hitOpts.ccDur || 4.0;
      attacker.wsSleepClicks = 0;
    } else if (hitOpts.ccType === 'suspend') {
      attacker.suspendedMax = hitOpts.ccDur || 2.4;
      attacker.suspended = attacker.suspendedMax;
    } else if (hitOpts.ccType === 'cmoon_invert') {
      attacker.cmoonInvertTimer = hitOpts.ccDur || 2.0;
    } else {
      const stun = hitOpts.stun !== undefined ? hitOpts.stun : 0.45;
      if (stun > 0) attacker.giornoReflectStun = Math.max(attacker.giornoReflectStun || 0, stun);
    }

    if (window.SOUND && SOUND.playGiornoReflect) SOUND.playGiornoReflect();
    if (window.EFFECTS) EFFECTS.addHitSpark(attacker.x, attacker.y - 65, '#fde047');
    return true;
  }

  function hitGiornoCreations(attacker, area, hitOpts = {}) {
    if (!attacker || attacker.hp <= 0 || !area || hitOpts.isReflected || isInGerLoop()) return false;
    const owner = attacker === G.p1 ? G.enemy : G.p1;
    if (!owner || owner.charId !== 'giorno') return false;

    const dmg = Math.max(1, hitOpts.dmg || 14);
    let hitAny = false;
    const ax = area.x;
    const ay = area.y;
    const rx = area.rx || area.r || 48;
    const ry = area.ry || area.r || 48;

    // 1. Проверка дерева Джорно
    const tr = owner.giornoTree;
    if (tr && (tr._hitCd || 0) <= 0) {
      const tx = (tr.gravDir && tr.gravDir !== 0) ? (tr.wallX - tr.gravDir * 58) : tr.x;
      const ty = (tr.gravDir && tr.gravDir !== 0) ? tr.y : ((tr.baseY || G.groundY) - 62);
      if (Math.abs(ax - tx) <= rx + 36 && Math.abs(ay - ty) <= ry + 62) {
        tr._hitCd = 0.22;
        tr.hp = Math.max(0, (tr.hp || 500) - dmg);
        reflectGiornoLifeDamage(owner, attacker, dmg, { ...hitOpts, originX: tx });
        if (tr.hp <= 0) destroyGiornoTree(owner);
        return true;
      }
    }

    // 2. Проверка бабочек
    if (G.giornoButterflies && G.giornoButterflies.length > 0) {
      for (let i = 0; i < G.giornoButterflies.length; i++) {
        const bf = G.giornoButterflies[i];
        if (!bf || bf.owner !== owner || (bf.reflectCd || 0) > 0) continue;
        if (Math.abs(ax - bf.x) <= rx + 22 && Math.abs(ay - bf.y) <= ry + 22) {
          bf.reflectCd = 0.28;
          reflectGiornoLifeDamage(owner, attacker, dmg, { ...hitOpts, originX: bf.x });
          return true;
        }
      }
    }

    // 3. Проверка пираний
    if (G.giornoPiranhas && G.giornoPiranhas.length > 0) {
      for (let i = 0; i < G.giornoPiranhas.length; i++) {
        const pir = G.giornoPiranhas[i];
        if (!pir || pir.owner !== owner || (pir.reflectCd || 0) > 0) continue;
        if (Math.abs(ax - pir.x) <= rx + 24 && Math.abs(ay - (pir.y - 8)) <= ry + 24) {
          pir.reflectCd = 0.28;
          reflectGiornoLifeDamage(owner, attacker, dmg, { ...hitOpts, originX: pir.x });
          return true;
        }
      }
    }

    return hitAny;
  }

  function resetGiornoWorldState() {
    G.matchElapsed = 0;
    G.requiemArrowSpawned = false;
    G.requiemArrow = null;
    G.giornoButterflies = [];
    G.giornoSnakes = [];
    G.giornoPiranhas = [];
    G.giornoSlowState = null;
    G.gerLoop = null;
    [G.p1, G.enemy].forEach((f) => {
      if (!f) return;
      f.giornoTree = null;
      f.giornoTreeJumpTimer = 0;
      f.giornoTreeJumpDir = 0;
      f.giornoSnakeCast = null;
      f.giornoUlt = null;
      f.giornoUltJuggle = 0;
      f.giornoPoison = null;
      f.giornoReflectStun = 0;
      f.hasRequiemArrow = false;
      f.gerAwakenTimer = 0;
      f.giornoHitCountBfly = 0;
      f.giornoHitCountSlow = 0;
    });
  }

  G.spawnGiornoButterfly = spawnGiornoButterfly;
  G.destroyGiornoTree = destroyGiornoTree;
  G.launchGiornoFromTree = launchGiornoFromTree;
  G.applyGiornoPoison = applyGiornoPoison;
  G.reflectGiornoLifeDamage = reflectGiornoLifeDamage;
  G.hitGiornoCreations = hitGiornoCreations;
  G.resetGiornoWorldState = resetGiornoWorldState;

  function dealDamageToTarget(attacker, defender, dmg, x, y, color, heavy, opts = {}) {
    if (!defender || defender.hp <= 0 || isPucciMihAwakening(defender) || isGiornoGerAwakening(defender) || isInGerLoop()) return;

    if (isGiornoGer(defender)) {
      if (!opts.isReflected && !opts.isDot && attacker && attacker !== defender) {
        triggerGerLoop(defender, attacker);
      }
      return;
    }

    if ((defender.cmoonInvertTimer || 0) > 0) {
      defender.cmoonInvertTimer = 0;
      defender.cmoonStack = 0;
      if (window.EFFECTS) EFFECTS.addHitSpark(defender.x, defender.y - 70, '#fde047');
    }

    if (defender.unravel > 0 || defender.stand.btdPhase > 0) {
      if (window.EFFECTS) EFFECTS.addHitSpark(defender.x, defender.y - 70, '#38bdf8');
      return;
    }

    const isRemoteWs = defender.charId === 'pucci' && (defender.pucciStage || 1) === 1 && defender.stand.remoteActive;
    const isBlocked = !isRemoteWs && !opts.isDot && !opts.isReflected && defender.blocking && defender.choke <= 0 && defender.suspended <= 0 && (defender.wsSleepTimer || 0) <= 0;
    const finalDmg = isBlocked ? Math.round(dmg * 0.25) : dmg;

    defender.hp = Math.max(0, defender.hp - finalDmg);
    defender.flash = 0.14;
    if (defender.pickup) {
      cancelFighterPickup(defender);
    }
    if (attacker && !opts.isDot && !opts.isReflected && !opts.noUltCharge && !(attacker.charId === 'giorno' && attacker.giornoUlt)) {
      attacker.hits = Math.min(attacker.ultReq, (attacker.hits || 0) + 1);
    }

    if (isRemoteWs) {
      defender.stand.remoteDamageTaken = (defender.stand.remoteDamageTaken || 0) + finalDmg;
      if (defender.stand.remoteDamageTaken >= 200) {
        interruptRemoteStand(defender);
        if (window.EFFECTS) EFFECTS.addExplosion(x, y, '#e2e8f0', 95);
        return;
      }
    }

    // Пассивки Джорно (считают удары независимо друг от друга, не срабатывают от яда и отражений)
    if (attacker && attacker.charId === 'giorno' && !opts.isDot && !opts.isReflected && !opts.isBonusSlow) {
      // Активное замедление (после 12-го удара): +100 доп. урона на следующие 3 удара
      const slow = G.giornoSlowState;
      if (slow && slow.active && slow.owner === attacker && slow.target === defender && slow.hitsRemaining > 0 && defender.hp > 0) {
        defender.hp = Math.max(0, defender.hp - 100);
        slow.hitsRemaining -= 1;
        if (window.EFFECTS) {
          EFFECTS.addExplosion(defender.x, defender.y - 72, '#fde047', 85);
          EFFECTS.addMenacing(defender.x, defender.y - 105, '#fde047');
        }
        if (slow.hitsRemaining <= 0) {
          G.giornoSlowState = null;
          if (attacker === G.p1) maybeRebuildUI(true);
        }
      } else {
        // Независимый счётчик №2: каждые 12 ударов 40% шанс замедления времени (если уже не активно)
        attacker.giornoHitCountSlow = (attacker.giornoHitCountSlow || 0) + 1;
        if (attacker.giornoHitCountSlow % 12 === 0 && !(G.giornoSlowState && G.giornoSlowState.active) && defender.hp > 0) {
          if (Math.random() < 0.40) {
            G.giornoSlowState = {
              active: true,
              owner: attacker,
              target: defender,
              hitsRemaining: 3,
              bodyX: defender.x,
              bodyY: defender.y,
              bodyFacing: defender.facing || 1
            };
            if (window.SOUND && SOUND.playGiornoSlow) SOUND.playGiornoSlow();
            if (window.EFFECTS) EFFECTS.addMenacing(defender.x, defender.y - 115, '#c084fc');
            if (attacker === G.p1) maybeRebuildUI(true);
          }
        }
      }

      // Независимый счётчик №1: бабочки создаются ТОЛЬКО после каждого 5-го обычного удара рукой Gold Experience
      if (opts.isGeStandPunch) {
        attacker.giornoHitCountBfly = (attacker.giornoHitCountBfly || 0) + 1;
        if (attacker.giornoHitCountBfly % 5 === 0) {
          spawnGiornoButterfly(attacker, x || attacker.x, (y || (attacker.y - 70)) - 20);
        }
      }
    }

    if (window.EFFECTS) {
      if (heavy) EFFECTS.addExplosion(x, y, color, 95);
      else EFFECTS.addHitSpark(x, y, color);
      if (Math.random() < 0.35) EFFECTS.addMenacing(defender.x, defender.y - 40, color);
    }
    emitNetEvent('hit', {
      nx: +(x / W).toFixed(4),
      ny: +((G.groundY - y) / H).toFixed(4),
      color: color || '#ffffff',
      heavy: !!heavy
    });
  }

  G.dealDamageToTarget = dealDamageToTarget;

  function isPucciMihRangedImmune(target) {
    return Boolean(target && target.hp > 0 && target.charId === 'pucci' && (target.pucciStage || 1) === 3 && (target.mihTime || 0) >= 14);
  }

  function triggerPucciMihDodge(target, threatX) {
    if (!target || target.hp <= 0) return;
    target.mihDodgeTimer = 0.24;
    if (threatX !== undefined && Math.abs(target.x - threatX) > 4) {
      target.mihDodgeDir = target.x >= threatX ? 1 : -1;
    } else {
      target.mihDodgeDir = (target.mihDodgeDir || 1) * -1;
    }
  }

  G.isPucciMihRangedImmune = isPucciMihRangedImmune;
  G.triggerPucciMihDodge = triggerPucciMihDodge;

  function detonateFighterBubble(actor, target) {
    const s = actor.stand;
    if (!s.bubble) return;
    const bx = s.bubble.x;
    const by = s.bubble.y;
    if (window.EFFECTS) EFFECTS.addExplosion(bx, by, '#80ed99', 130);
    if (Math.hypot(target.x - bx, (target.y - 65) - by) < 120) {
      if (isPucciMihAwakening(target) || isGiornoGerAwakening(target)) {
        // Неуязвим во время пробуждения
      } else if (isGiornoGer(target)) {
        triggerGerLoop(target, actor);
      } else if (isPucciMihRangedImmune(target)) {
        triggerPucciMihDodge(target, bx);
      } else {
        dealDamageToTarget(actor, target, 170, target.x, target.y - 65, '#80ed99', true);
        applyExplosionKnockback(target, bx, 420);
      }
    }
    hitGiornoCreations(actor, { x: bx, y: by, rx: 120, ry: 120 }, { dmg: 170, knockback: 420, heavy: true, originX: bx });
    s.bubble = null;
    actor.anim = 'click';
    actor.animDur = 0.28;
    actor.animTimer = 0.28;
    s.anim = 'click';
    s.animDur = 0.28;
    s.animTimer = 0.28;
  }

  function getCornerCoords(idx) {
    const curW = (window.G && G.viewW) || window.innerWidth || W;
    const padX = 58;
    const topY = 165;
    if (idx === 0) return { x: padX, y: G.groundY };
    if (idx === 1) return { x: curW - padX, y: G.groundY };
    if (idx === 2) return { x: curW - padX, y: topY };
    return { x: padX, y: topY };
  }

  function triggerMihCornerDash(actor, target, dirType = 'diag') {
    if ((actor.mihTime || 0) < 14 || (actor.mihDashCd || 0) > 0) return;
    const curW = (window.G && G.viewW) || window.innerWidth || W;
    const isRight = actor.x >= curW * 0.5;
    const isHigh = actor.y < G.groundY - 90;
    const cur = isHigh ? (isRight ? 2 : 3) : (isRight ? 1 : 0);
    const horizMap = [1, 0, 3, 2];
    const vertMap  = [3, 2, 1, 0];
    const diagMap  = [2, 3, 0, 1];

    let nextCorner = diagMap[cur];
    if (dirType === 'horiz') nextCorner = horizMap[cur];
    else if (dirType === 'vert') nextCorner = vertMap[cur];

    const endPt = getCornerCoords(nextCorner);

    actor.mihPerching = false;
    actor.mihCorner = nextCorner;
    actor.mihDashCd = 2.0;
    actor.mihDashTimer = 0.32;
    actor.mihDashStartX = actor.x;
    actor.mihDashStartY = actor.y;
    actor.mihDashTargetX = endPt.x;
    actor.mihDashTargetY = endPt.y;
    actor.mihDashHitDone = false;
  }

  function executeFighterAction(actor, target, actName, isLocalP1) {
    if (!actor || !target || G.mode !== 'play') return;
    if (G.p1.hp <= 0 || G.enemy.hp <= 0) return;

    if ((actor.roadRollerTrapped || 0) > 0) {
      if (actName === 'punch' || actName === 'kick') {
        actor.roadRollerClicks = (actor.roadRollerClicks || 0) + 1;
        if (window.EFFECTS) EFFECTS.addHitSpark(actor.x, actor.y - 68, '#38bdf8');
      }
      return;
    }

    if ((actor.wsSleepTimer || 0) > 0) {
      actor.wsSleepClicks = (actor.wsSleepClicks || 0) + 1;
      if (actor.wsSleepClicks >= 20) {
        actor.wsSleepTimer = 0;
        actor.wsSleepClicks = 0;
      }
      return;
    }

    if (!canPerformAction(actor, actName)) return;

    const s = actor.stand;
    const isJolyne = actor.charId === 'jolyne';
    const isKira = actor.charId === 'kira';
    const isPucci = actor.charId === 'pucci';
    const isDio = actor.charId === 'dio';
    const isGiorno = actor.charId === 'giorno';
    const dioInTs = isDio && isTimeStoppedBy(actor);
    const curW = (window.G && G.viewW) || window.innerWidth || W;
    const gDir = G.gravityDir || 0;
    const isGravSide = gDir !== 0 && !actor.cmoonFlying && !(isPucci && (actor.pucciStage || 1) === 3);

    if (actName === 'treeJumpLeft' || actName === 'treeJumpRight') {
      if (actor.giornoTree && actor.giornoTree.seated) {
        launchGiornoFromTree(actor, actName === 'treeJumpLeft' ? -1 : 1);
      }
      return;
    }

    if (actName === 'jump') {
      if (actor.giornoTree && actor.giornoTree.seated) {
        return;
      }
      if (actor.mihPerching) {
        actor.mihPerching = false;
        actor.onGround = false;
        actor.vy = -220;
        return;
      }
      if (actor.onGround && !(isKira && s.bubble) && !actor.cmoonFlying) {
        actor.onGround = false;
        if (isGravSide) {
          actor.vx = -gDir * 720;
          actor.x += -gDir * 20;
        } else {
          actor.vy = -740;
        }
      }
      return;
    }

    if (actName === 'punch' || actName === 'kick') {
      if (isKira && s.bubble) {
        detonateFighterBubble(actor, target);
        if (isLocalP1) maybeRebuildUI(false);
        return;
      }
      if (!canPerformBaseAttack(actor)) return;
      if (isLocalP1 && typeof COMBAT !== 'undefined' && COMBAT.doAttack) {
        COMBAT.doAttack(G, actName);
      } else {
        if (actName === 'punch') {
          if (!canPerformPunch(actor)) return;
          consumePunchStamina(actor);
        }
        const st = actor.pucciStage || 1;
        const mihBonus = (isPucci && st === 3) ? Math.floor(Math.min(25, actor.mihTime || 0) / 2) * 20 : 0;
        const color = isDio ? '#facc15' : (isGiorno ? '#fde047' : (isPucci ? (st === 3 ? '#fde047' : (st === 2 ? '#4ade80' : '#e2e8f0')) : (isJolyne ? '#38bdf8' : '#ff70a6')));
        const standActive = isStandAttackActive(actor);
        const reach = standActive ? 185 : 115;
        const hitOriginX = (isPucci && st === 1 && s.remoteActive) ? s.remoteX : actor.x;
        const targetX = (target.charId === 'pucci' && (target.pucciStage || 1) === 1 && target.stand.remoteActive) ? target.stand.remoteX : target.x;
        const dx = (targetX - hitOriginX) * actor.facing;
        const sDir = actor.facing * (-gDir);
        const wallDy = (target.y - actor.y) * sDir;

        if (standActive) {
          s.anim = actName;
          s.animDur = actName === 'kick' ? 0.38 : 0.22;
          s.animTimer = s.animDur;
          const slX = isGravSide ? (hitOriginX - gDir * (actName === 'kick' ? 45 : 88)) : (hitOriginX + actor.facing * 75);
          const slY = isGravSide ? (actor.y + sDir * 75) : (actor.y - (actName === 'kick' ? 45 : 88));
          if (window.EFFECTS) EFFECTS.addSlash(slX, slY, actor.facing, color, actName === 'kick');

          const atkDmg = isDio
            ? (actName === 'kick' ? 28 : 22)
            : (isGiorno
              ? (actName === 'kick' ? 30 : 24)
              : (isPucci
                ? (st === 1 ? (actName === 'kick' ? 27 : 19) : (st === 2 ? (actName === 'kick' ? 32 : 27) : ((actName === 'kick' ? 25 : 20) + mihBonus)))
                : (isKira ? (actName === 'kick' ? 30 : 25) : (actName === 'kick' ? 32 : 24))));
          hitGiornoCreations(actor, { x: slX, y: slY, rx: 80, ry: 80 }, { dmg: atkDmg, originX: actor.x, knockback: 180, stun: 0.4 });

          const hitMatch = isGravSide
            ? (wallDy >= -25 && wallDy <= reach && Math.abs(targetX - hitOriginX) < 105)
            : (dx >= -25 && dx <= reach && Math.abs(target.y - actor.y) < 95);

          if (hitMatch) {
            dealDamageToTarget(actor, target, atkDmg, isGravSide ? (targetX - gDir * 65) : targetX, isGravSide ? target.y : (target.y - 70), color, false, { isGeStandPunch: isGiorno && actName === 'punch' });
            if (isDio && actName === 'kick') actor.dioRecoilTimer = 0.14;
            if (isPucci && st === 2 && actName === 'punch' && (target.cmoonInvertTimer || 0) <= 0) {
              target.cmoonStack = (target.cmoonStack || 0) + atkDmg;
              target.cmoonStackDecay = 3.0;
              if (target.cmoonStack >= 110) {
                target.cmoonStack = 0;
                target.cmoonInvertTimer = 2.0;
              }
            }
          }
        } else {
          const baseCfg = BASE_ATTACK_CONFIG[actName];
          actor.anim = actName;
          actor.animDur = baseCfg.animDur;
          actor.animTimer = actor.animDur;
          actor.attackCd = baseCfg.cd;
          const slX = isGravSide ? (actor.x - gDir * 75) : (actor.x + actor.facing * 65);
          const slY = isGravSide ? (actor.y + sDir * 65) : (actor.y - 75);
          if (window.EFFECTS) EFFECTS.addSlash(slX, slY, actor.facing, dioInTs ? '#fde047' : '#ffffff', actName === 'kick');

          const baseDmg = isDio
            ? (actName === 'kick' ? 19 : 14)
            : (isGiorno
              ? (actName === 'kick' ? 18 : 14)
              : (isPucci ? (actName === 'kick' ? 15 : 9) : (actName === 'kick' ? 20 : 14)));
          hitGiornoCreations(actor, { x: slX, y: slY, rx: 65, ry: 65 }, { dmg: baseDmg, originX: actor.x, knockback: 140, stun: 0.35 });

          const hitMatch = isGravSide
            ? (wallDy >= -20 && wallDy <= reach && Math.abs(target.x - hitOriginX) < 95)
            : (dx >= -20 && dx <= reach && Math.abs(target.y - actor.y) < 85);

          if (hitMatch) {
            dealDamageToTarget(actor, target, baseDmg, isGravSide ? (target.x - gDir * 60) : target.x, isGravSide ? target.y : (target.y - 65), dioInTs ? '#fde047' : '#ffffff', false);
            if (isDio && actName === 'kick') actor.dioRecoilTimer = 0.14;
          }
        }
      }
      if (isLocalP1) maybeRebuildUI(false);
      return;
    }

    if (actName === 'item') {
      if (actor.pickup) {
        cancelFighterPickup(actor);
        return;
      }

      // Взаимодействие со Стрелой Реквиема (строго один игрок за раз!)
      const arrowPrompt = getRequiemArrowPrompt(actor);
      if (arrowPrompt === 'stab') {
        actor.hasRequiemArrow = false;
        actor.gerAwakenTimer = 3.2;
        actor.blocking = false;
        actor.vx = 0;
        actor.vy = 0;
        actor.onGround = false;
        if (actor.stand) {
          actor.stand.active = true;
          actor.stand.mode = 1;
        }
        if (G.requiemArrow) {
          G.requiemArrow.active = false;
          G.requiemArrow.busyBy = actor;
        }
        if (window.SOUND && SOUND.playGerAwaken) SOUND.playGerAwaken();
        if (window.EFFECTS) EFFECTS.addExplosion(actor.x, actor.y - 70, '#fde047', 140);
        maybeRebuildUI(true);
        return;
      }
      if (arrowPrompt === 'pickup' && G.requiemArrow) {
        const arr = G.requiemArrow;
        arr.busyBy = actor;
        arr.state = 'held';
        arr.pickedUpBy = actor;
        arr.active = false;
        actor.hasRequiemArrow = true;
        actor.anim = 'arrowPickup';
        actor.animDur = 0.42;
        actor.animTimer = 0.42;
        if (window.SOUND && SOUND.playGiornoLifeCreate) SOUND.playGiornoLifeCreate();
        if (window.EFFECTS) EFFECTS.addHitSpark(arr.x, arr.y - 25, '#fde047');
        maybeRebuildUI(true);
        return;
      }
      if (arrowPrompt === 'destroy' && G.requiemArrow) {
        const arr = G.requiemArrow;
        arr.busyBy = actor;
        arr.destroyed = true;
        arr.active = false;
        arr.state = 'destroyed';
        actor.anim = 'punch';
        actor.animDur = 0.30;
        actor.animTimer = 0.30;
        if (window.EFFECTS) EFFECTS.addExplosion(arr.x, arr.y - 20, '#ef4444', 120);
        maybeRebuildUI(true);
        return;
      }

      if (G.droppedDisc && G.droppedDisc.owner === actor && Math.hypot(actor.x - G.droppedDisc.x, actor.y - G.groundY) <= 75) {
        actor.discStolenTimer = 0;
        G.droppedDisc = null;
        if (window.EFFECTS) EFFECTS.addHitSpark(actor.x, actor.y - 70, '#38bdf8');
        if (isLocalP1) maybeRebuildUI(true);
        return;
      }

      if (isPucci && (actor.pucciStage || 1) === 1 && G.pucciQuest && !isGravSide) {
        const q = G.pucciQuest;
        if (q.bone && !q.boneTaken && !actor.item && Math.abs(actor.x - q.bone.x) <= 75) {
          q.boneTaken = true;
          actor.item = { type: 'bone' };
          q.ritualZone = { x: Math.round(curW * (0.2 + Math.random() * 0.6)) };
          if (window.EFFECTS) EFFECTS.addHitSpark(q.bone.x, G.groundY - 12, '#fde047');
          return;
        }
        if (actor.item && actor.item.type === 'bone' && q.ritualZone && Math.abs(actor.x - q.ritualZone.x) <= 75) {
          actor.item = null;
          q.ritualTimer = 7.0;
          if (window.EFFECTS) EFFECTS.addMenacing(q.ritualZone.x, G.groundY - 50, '#4ade80');
          return;
        }
      }

      if (actor.item && actor.item.type !== 'bone') {
        throwFighterItem(actor, isLocalP1);
        return;
      }
      startFighterPickup(actor, isLocalP1, curW);
      return;
    }

    if (actName === 'st1') {
      if (s.btdLock > 0 || (actor.discStolenTimer || 0) > 0) return;
      if (isPucci && (actor.pucciStage || 1) === 3) {
        s.active = true;
        return;
      }
      if (s.active && (isJolyne || isPucci || isDio || isGiorno || s.mode === 1)) {
        if (isGiorno && s.active && actor.isGer) return;
        s.active = false;
        s.mode = 0;
        s.bubble = null;
        actor.cmoonFlying = false;
        interruptRemoteStand(actor);
        if (isJolyne) actor.unravel = 0;
      } else if (!s.active && s.stamina >= 1.2 && s.cd <= 0) {
        s.active = true;
        s.mode = 1;
        const col = isDio ? '#facc15' : (isGiorno ? '#fde047' : (isPucci ? ((actor.pucciStage || 1) === 2 ? '#4ade80' : '#e2e8f0') : (isJolyne ? '#38bdf8' : '#ff70a6')));
        if (window.EFFECTS) EFFECTS.addMenacing(actor.x, actor.y - 50, col);
      }
      if (isLocalP1) maybeRebuildUI(true);
      return;
    }

    if (actName === 'st2') {
      if (isDio) {
        if (!canDioUseTimeStop(actor)) return;
        startTimeStop(actor, 0, false);
        return;
      }
      if (isPucci) {
        if ((actor.pucciStage || 1) === 3) {
          triggerMihCornerDash(actor, target, 'diag');
          if (isLocalP1) maybeRebuildUI(true);
          return;
        }
        if ((actor.pucciStage || 1) === 1 && s.active && (actor.wsRushCd || 0) <= 0 && !s.remoteActive) {
          actor.wsRushCd = 5.0;
          s.remoteActive = true;
          s.remoteMode = 'rush';
          s.remoteTimer = 1.2;
          s.remoteTick = 0.05;
          s.remoteDamageTaken = 0;
          s.remoteX = target.x - actor.facing * 42;
          s.remoteY = target.y;
          s.remoteFacing = actor.facing;
          if (isLocalP1) maybeRebuildUI(true);
        }
        return;
      }
      if (isJolyne || s.btdLock > 0 || (actor.discStolenTimer || 0) > 0) return;
      if (s.active && s.mode === 2) {
        s.active = false;
        s.mode = 0;
        if (s.sha) s.sha.active = false;
        s.shaCd = 17.0;
      } else if (!s.active && s.shaCd <= 0 && !isGravSide) {
        s.active = true;
        s.mode = 2;
        s.stamina = 17.0;
        s.shaCd = 17.0;
        s.sha = {
          active: true,
          x: actor.x + actor.facing * 45,
          y: G.groundY,
          facing: actor.facing,
          timer: 17.0,
          blasts: 0,
          stunTimer: 0
        };
        if (window.EFFECTS) EFFECTS.addMenacing(s.sha.x, G.groundY - 40, '#ffbe0b');
      }
      if (isLocalP1) maybeRebuildUI(true);
      return;
    }

    if (actName === 'sp1') {
      if (isDio) {
        if (!canDioUseStandSkill(actor, 'sp1', target)) return;
        if (dioInTs) {
          // В Остановке Времени: 6 ножей вокруг противника на близкой дистанции (50 урона каждый = 300 макс., 1 раз за ОВ)
          if (actor.dioKnivesUsedThisTs || !isDioInKnifeRange(actor, target)) return;
          actor.dioKnivesUsedThisTs = true;
          actor.dioKnifeJump = 0.56;
          if (window.SOUND && SOUND.playDioKnifeThrow) SOUND.playDioKnifeThrow();
          if (actor.onGround) {
            actor.onGround = false;
            if (isGravSide) {
              actor.vx = -gDir * 560;
              actor.x += -gDir * 14;
            } else {
              actor.vy = -560;
            }
          }
          const ownerTag = isLocalP1 ? 'p1' : 'enemy';
          const curH = (window.G && G.viewH) || window.innerHeight || H;
          const layout = isGravSide ? getGravityLayout(curW, curH) : null;
          const cx = isGravSide ? (target.x - gDir * 68) : target.x;
          const cy = isGravSide ? target.y : (target.y - 68);
          const sDir = actor.facing * (-gDir);
          const handX = isGravSide ? (actor.x - gDir * 96) : (actor.x + actor.facing * 24);
          const handY = isGravSide ? (actor.y + sDir * 24) : (actor.y - 96);
          const knifeCount = 6;
          const startAng = -2.85;
          const stepAng = 0.512;
          const rad = 208;
          for (let idx = 0; idx < knifeCount; idx++) {
            const baseAng = startAng + idx * stepAng;
            const ang = isGravSide ? (baseAng - gDir * (Math.PI / 2)) : baseAng;
            const rawKx = cx + Math.cos(ang) * rad;
            const rawKy = cy + Math.sin(ang) * rad;
            const kx = isGravSide
              ? Math.max(layout.leftWallX + 18, Math.min(layout.rightWallX - 18, rawKx))
              : Math.max(30, Math.min(curW - 30, rawKx));
            const ky = isGravSide
              ? Math.max(layout.minWallY + 14, Math.min(layout.maxWallY - 14, rawKy))
              : Math.max(70, Math.min(G.groundY - 20, rawKy));
            const aimAng = Math.atan2(cy - ky, cx - kx);
            const spd = 1220;
            G.dioKnives.push(acquireDioKnife(
              ownerTag,
              handX, handY,
              kx, ky,
              Math.cos(aimAng) * spd,
              Math.sin(aimAng) * spd,
              aimAng,
              50,
              idx % 3
            ));
          }
          if (window.EFFECTS) EFFECTS.addHitSpark(isGravSide ? (actor.x - gDir * 90) : actor.x, isGravSide ? actor.y : (actor.y - 90), '#facc15');
        } else {
          // Обычный режим: Знак (подготовка -> побег за край -> 1.15с ожидания -> сальто-прыжок на 220 урона, КД 16с)
          if ((actor.dioSignCd || 0) > 0 || actor.dioSign) return;
          actor.dioSignCd = 16.0;
          const curH = (window.G && G.viewH) || window.innerHeight || H;
          const layout = isGravSide ? getGravityLayout(curW, curH) : null;
          const edge = isGravSide
            ? ((actor.y > layout.midY ? -1 : 1) * (gDir === 1 ? -1 : 1))
            : (actor.x < curW * 0.5 ? -1 : 1);
          actor.facing = edge;
          actor.blocking = false;
          actor.dioSign = {
            phase: 'prep',
            timer: 0.28,
            edge,
            hitDone: false,
            startX: actor.x,
            startY: actor.y,
            leapStartX: edge === -1 ? -40 : curW + 40,
            targetX: target.x,
            targetY: target.y,
            spin: 0
          };
        }
        if (isLocalP1) maybeRebuildUI(true);
        return;
      }
      if (isPucci) {
        const st = actor.pucciStage || 1;
        if (st === 1) {
          if (!s.active || (actor.wsDiscCd || 0) > 0 || s.remoteActive) return;
          actor.wsDiscCd = 10.0;
          s.remoteActive = true;
          s.remoteMode = 'disc';
          s.remoteTimer = 2.0;
          s.remoteDamageTaken = 0;
          s.remoteX = target.x - actor.facing * 42;
          s.remoteY = target.y;
          s.remoteFacing = actor.facing;
        } else if (st === 2) {
          if (!s.active || (actor.cmoonGravCd || 0) > 0) return;
          actor.cmoonGravCd = 16.0;
          actor.anim = 'gravCast';
          actor.animDur = 0.36;
          actor.animTimer = 0.36;
          s.anim = 'gravCast';
          s.animDur = 0.36;
          s.animTimer = 0.36;
          G.gravityDir = Math.random() < 0.5 ? -1 : 1;
          G.gravityTimer = 4.6;
          spawnGravityObjects(curW, (window.G && G.viewH) || window.innerHeight || H);
        } else if (st === 3) {
          triggerMihCornerDash(actor, target, 'horiz');
        }
        if (isLocalP1) maybeRebuildUI(true);
        return;
      }

      if (isGiorno) {
        if (!s.active || actor.giornoTree || (actor.giornoTreeCd || 0) > 0) return;
        const curH = (window.G && G.viewH) || window.innerHeight || H;
        const layout = isGravSide ? getGravityLayout(curW, curH) : null;
        const wallX = isGravSide ? (gDir === -1 ? layout.leftWallX : layout.rightWallX) : 0;
        const treeH = 125;
        actor.blocking = false;
        actor.vx = 0;
        actor.vy = 0;
        actor.onGround = false;
        actor.anim = 'treeCast';
        actor.animDur = 0.36;
        actor.animTimer = 0.36;
        actor.giornoTree = {
          x: isGravSide ? wallX : Math.max(70, Math.min(curW - 70, actor.x)),
          baseY: G.groundY,
          y: isGravSide ? Math.max(layout.minWallY + 35, Math.min(layout.maxWallY - 35, actor.y)) : G.groundY,
          wallX,
          gravDir: isGravSide ? gDir : 0,
          height: treeH,
          growth: 0.2,
          timer: 6.0,
          graceTimer: 0.20,
          needReleaseLeft: Boolean(isLocalP1 && (keys['KeyA'] || keys['ArrowLeft'])),
          needReleaseRight: Boolean(isLocalP1 && (keys['KeyD'] || keys['ArrowRight'])),
          hp: 500,
          maxHp: 500,
          seated: true,
          _hitCd: 0
        };
        if (isGravSide) {
          actor.x = wallX - gDir * treeH;
        } else {
          actor.x = actor.giornoTree.x;
          actor.y = G.groundY - treeH;
        }
        if (window.SOUND && SOUND.playGiornoTreeGrow) SOUND.playGiornoTreeGrow();
        if (window.EFFECTS) EFFECTS.addMenacing(actor.x, actor.y - 45, '#22c55e');
        if (isLocalP1) maybeRebuildUI(true);
        return;
      }

      if (isJolyne) {
        if (!s.active || actor.chokeCd > 0 || target.choke > 0 || isPucciMihAwakening(target) || isGiornoGerAwakening(target)) return;
        const hitZoneX = isGravSide ? (actor.x - gDir * 70) : (actor.x + actor.facing * 90);
        const hitZoneY = isGravSide ? (actor.y + actor.facing * (-gDir) * 90) : (actor.y - 75);
        hitGiornoCreations(actor, { x: hitZoneX, y: hitZoneY, rx: 105, ry: 95 }, { dmg: 35, ccType: 'choke', ccDur: 2.0, originX: actor.x });
        const inRange = isGravSide
          ? (Math.abs(actor.y - target.y) <= 185 && Math.abs(actor.x - target.x) <= 110)
          : (Math.abs(actor.x - target.x) <= 185 && Math.abs(actor.y - target.y) <= 110);

        if (inRange) {
          if (isGiornoGer(target)) {
            triggerGerLoop(target, actor);
            return;
          }
          if (target.charId === 'pucci' && (target.pucciStage || 1) === 1 && target.stand.remoteActive) {
            target.stand.remoteStunTimer = 2.0;
            actor.chokeCd = 9.5;
            if (window.EFFECTS) EFFECTS.addHitSpark(target.stand.remoteX, target.y - 95, '#38bdf8');
            return;
          }
          actor.chokeCd = 9.5;
          interruptJolyneUlt(target);
          actor.anim = 'chokeCast';
          actor.animDur = 0.34;
          actor.animTimer = 0.34;
          s.anim = 'chokeCast';
          s.animDur = 0.34;
          s.animTimer = 0.34;
          target.choke = 2.0;
          target.chokeActions = 0;
          target.chokeBonusTotal = 0;
          target.chokeHeldPrev = true;
          if (window.EFFECTS) EFFECTS.addHitSpark(isGravSide ? (target.x - gDir * 95) : target.x, isGravSide ? target.y : (target.y - 95), '#38bdf8');
        }
      } else {
        if (!s.active || s.mode !== 1 || isGravSide) return;
        if (s.mine) {
          const mx = s.mine.x;
          if (window.EFFECTS) EFFECTS.addExplosion(mx, G.groundY - 20, '#ff70a6', 110);
          if (Math.abs(target.x - mx) <= 110) {
            dealDamageToTarget(actor, target, 180, target.x, target.y - 60, '#ff70a6', true);
            applyExplosionKnockback(target, mx, 390);
          }
          hitGiornoCreations(actor, { x: mx, y: G.groundY - 40, rx: 115, ry: 110 }, { dmg: 180, knockback: 390, heavy: true, originX: mx });
          s.mine = null;
          s.mineCd = 7.0;
          actor.anim = 'click';
          actor.animDur = 0.28;
          actor.animTimer = 0.28;
          s.anim = 'click';
          s.animDur = 0.28;
          s.animTimer = 0.28;
        } else if (s.mineCd <= 0) {
          s.anim = 'slam';
          s.animDur = 0.3;
          s.animTimer = 0.3;
          s.mine = { x: actor.x + actor.facing * 50 };
        }
      }
      if (isLocalP1) maybeRebuildUI(true);
      return;
    }

    if (actName === 'sp2') {
      if (isDio) {
        if (!canDioUseStandSkill(actor, 'sp2')) return;
        if (dioInTs) {
          // В Остановке Времени: пафосная поза + смех + шквал из 12 уникальных ударов по 15 урона (макс. 180)
          if (actor.dioBarrage) return;
          s.active = true;
          s.mode = 1;
          const fDir = isGravSide
            ? ((target.y - actor.y) * (-gDir) >= 0 ? 1 : -1)
            : (target.x >= actor.x ? 1 : -1);
          actor.facing = fDir;
          const sDirB = fDir * (-gDir);
          actor.dioBarrage = {
            timer: 2.30,
            tick: 0.22, // короткая подготовка позы перед серией
            hitsLeft: 12,
            hitsDone: 0,
            strikeStyle: 0,
            strikePulse: 0,
            standX: isGravSide ? target.x : (target.x - fDir * 54),
            standY: isGravSide ? (target.y - sDirB * 54) : target.y,
            facing: fDir
          };
          if (window.EFFECTS) EFFECTS.addMenacing(isGravSide ? (actor.x - gDir * 120) : actor.x, isGravSide ? actor.y : (actor.y - 120), '#facc15');
        } else {
          // Обычный режим: Мощный удар ногой (75 урона, КД 6с, умеренное отбрасывание)
          if ((actor.dioKickCd || 0) > 0) return;
          actor.dioKickCd = 6.0;
          actor.anim = 'dioPowerKick';
          actor.animDur = 0.32;
          actor.animTimer = 0.32;
          actor.dioRecoilTimer = 0.22;
          actor.blocking = false;
          const reach = 215;
          const sDir = actor.facing * (-gDir);
          const dx = (target.x - actor.x) * actor.facing;
          const wallDy = (target.y - actor.y) * sDir;
          const slX = isGravSide ? (actor.x - gDir * 62) : (actor.x + actor.facing * 92);
          const slY = isGravSide ? (actor.y + sDir * 92) : (actor.y - 62);
          if (window.EFFECTS) EFFECTS.addSlash(slX, slY, actor.facing, '#fde047', true);
          hitGiornoCreations(actor, { x: slX, y: slY, rx: 105, ry: 95 }, { dmg: 75, knockback: 300, heavy: true, originX: actor.x });
          const hitOk = isGravSide
            ? (wallDy >= -25 && wallDy <= reach && Math.abs(target.x - actor.x) < 95)
            : (dx >= -25 && dx <= reach && Math.abs(target.y - actor.y) < 95);
          if (hitOk) {
            dealDamageToTarget(
              actor,
              target,
              75,
              isGravSide ? (target.x - gDir * 68) : target.x,
              isGravSide ? target.y : (target.y - 68),
              '#fde047',
              true
            );
            target.kbVx = isGravSide ? (-gDir * 260) : (actor.facing * 300);
            interruptJolyneUlt(target);
            if (target.onGround && !isGravSide) {
              target.onGround = false;
              target.vy = -135;
            } else if (isGravSide) {
              target.onGround = false;
            }
          }
        }
        if (isLocalP1) maybeRebuildUI(true);
        return;
      }
      if (isPucci) {
        const st = actor.pucciStage || 1;
        if (st === 1) {
          if (!s.active || (actor.wsGunCd || 0) > 0) return;
          actor.wsGunCd = 7.0;
          s.anim = 'gun';
          s.animDur = 0.45;
          s.animTimer = 0.45;
          const originX = s.remoteActive ? s.remoteX : actor.x;
          const sDir = actor.facing * (-gDir);
          const sx = isGravSide ? (originX - gDir * 96) : (originX + actor.facing * 65);
          const sy = isGravSide ? (actor.y + sDir * 65) : (actor.y - 96);
          const bvx = isGravSide ? 0 : (actor.facing * 880);
          const bvy = isGravSide ? (sDir * 880) : 0;
          const ownerTag = isLocalP1 ? 'p1' : 'enemy';
          G.projectiles.push({ owner: ownerTag, x: sx, y: sy, vx: bvx, vy: bvy, type: 'bullet' });
          setTimeout(() => {
            if (G.mode === 'play' && actor.hp > 0 && actor.stand && actor.stand.active && !actor.stand.remoteActive && (actor.choke || 0) <= 0 && (actor.suspended || 0) <= 0 && (actor.wsSleepTimer || 0) <= 0) {
              G.projectiles.push({ owner: ownerTag, x: sx, y: sy, vx: bvx, vy: bvy, type: 'bullet' });
            }
          }, 180);
        } else if (st === 2) {
          if (!s.active || (actor.cmoonFlyCd || 0) > 0 || actor.cmoonFlying) return;
          actor.cmoonFlyCd = 10.0;
          actor.cmoonFlying = true;
          actor.cmoonFlyTimer = 3.0;
          actor.onGround = false;
        } else if (st === 3) {
          triggerMihCornerDash(actor, target, 'vert');
        }
        if (isLocalP1) maybeRebuildUI(true);
        return;
      }

      if (isGiorno) {
        if (!s.active || (actor.giornoSnakeCd || 0) > 0 || actor.giornoSnakeCast) return;
        if (!isGiornoInSnakeRange(actor, target)) return;
        actor.giornoSnakeCd = 12.0;
        actor.blocking = false;
        actor.vx = 0;
        if (isGravSide) {
          actor.facing = (target.y - actor.y) * (-gDir) >= 0 ? 1 : -1;
        } else {
          actor.facing = target.x >= actor.x ? 1 : -1;
        }
        const ripDist = isGravSide ? Math.abs(target.y - actor.y) : Math.abs(target.x - actor.x);
        actor.giornoSnakeCast = {
          phase: 'rip',
          timer: 0.42,
          relOffset: Math.max(46, Math.min(135, ripDist - 22)),
          target,
          spawned: false
        };
        actor.anim = 'snakeCast';
        actor.animDur = 0.76;
        actor.animTimer = 0.76;
        if (isLocalP1) maybeRebuildUI(true);
        return;
      }

      if (isJolyne) {
        if (!s.active || actor.unravelCd > 0 || actor.unravel > 0) return;
        actor.unravel = 2.2;
        actor.unravelCd = 5.0;
        if (window.EFFECTS) EFFECTS.addHitSpark(actor.x, actor.y - 60, '#38bdf8');
      } else {
        if (!s.active || s.mode !== 1) return;
        if (s.bubble) {
          detonateFighterBubble(actor, target);
        } else if (s.bubbleCd <= 0) {
          s.bubbleCd = 8.0;
          s.anim = 'belly';
          s.animDur = 0.35;
          s.animTimer = 0.35;
          const sDir = actor.facing * (-gDir);
          s.bubble = {
            x: isGravSide ? (actor.x - gDir * 78) : (actor.x + actor.facing * 58),
            y: isGravSide ? (actor.y + sDir * 58) : (actor.y - 78),
            vx: isGravSide ? 0 : (actor.facing * 235),
            vy: isGravSide ? (sDir * 235) : 0,
            life: 6.5
          };
        }
      }
      if (isLocalP1) maybeRebuildUI(true);
      return;
    }

    if (actName === 'ult') {
      if (isDio) {
        if ((actor.hits || 0) < (actor.ultReq || 40)) return;
        const curH = (window.G && G.viewH) || window.innerHeight || H;
        const layout = isGravSide ? getGravityLayout(curW, curH) : null;
        // Альтернативная ульта: Поглощение крови Джозефа (требует 40 ударов и HP < 15%, +45% HP постепенно, заменяет обычную ульту)
        if (canDioBloodDrain(actor)) {
          actor.hits = 0;
          const edge = isGravSide
            ? ((actor.y > layout.midY ? -1 : 1) * (gDir === 1 ? -1 : 1))
            : (actor.x < curW * 0.5 ? -1 : 1);
          actor.blocking = false;
          const healTotal = Math.round(actor.maxHp * 0.45);
          actor.dioBlood = {
            phase: 'ts_start',
            timer: 0.52,
            elapsed: 0,
            edge,
            returnX: Math.max(130, Math.min(curW - 130, actor.x)),
            returnY: isGravSide ? Math.max(layout.minWallY + 60, Math.min(layout.maxWallY - 60, actor.y)) : G.groundY,
            transformed: false,
            morphRatio: 0,
            healTotal,
            healedSoFar: 0
          };
          startTimeStop(actor, 99, true);
          if (isLocalP1) maybeRebuildUI(true);
          return;
        }
        // Обычная ульта: ROAD ROLLER (требует 40 попаданий, увеличенная подготовка, каток НЕ разрушается)
        actor.hits = 0;
        const edge = isGravSide
          ? ((actor.y > layout.midY ? -1 : 1) * (gDir === 1 ? -1 : 1))
          : (actor.x < curW * 0.5 ? -1 : 1);
        actor.blocking = false;
        G.dioRoadRollerRemnant = null;
        const rrFacing = isGravSide
          ? ((target.y > layout.midY ? -1 : 1) * (gDir === 1 ? -1 : 1))
          : (target.x >= actor.x ? 1 : -1);
        actor.dioRoadRoller = {
          phase: 'ts_start',
          timer: 0.55,
          edge,
          x: isGravSide ? (gDir === -1 ? layout.leftWallX + 165 : layout.rightWallX - 165) : Math.max(120, Math.min(curW - 120, target.x)),
          y: isGravSide ? Math.max(layout.minWallY + 70, Math.min(layout.maxWallY - 70, target.y)) : -165,
          facing: rrFacing,
          hitTick: 0,
          bloodPool: 0,
          crushProgress: 0,
          vibe: 0
        };
        startTimeStop(actor, 99, true);
        if (isLocalP1) maybeRebuildUI(true);
        return;
      }
      if (isPucci && (actor.pucciStage || 1) === 3) return;
      if (actor.hits < actor.ultReq) return;
      if (isGiorno) {
        if (actor.giornoUlt || !isGiornoInUltRange(actor, target) || isPucciMihAwakening(target)) return;
        if (isGiornoGer(target)) {
          triggerGerLoop(target, actor);
          return;
        }
        actor.hits = 0;
        s.active = true;
        s.mode = 1;
        s.stamina = Math.max(s.stamina, 4.5);
        actor.blocking = false;
        actor.vx = 0;
        if (isGravSide) {
          actor.facing = (target.y - actor.y) * (-gDir) >= 0 ? 1 : -1;
        } else {
          actor.facing = target.x >= actor.x ? 1 : -1;
        }
        interruptJolyneUlt(target);
        actor.giornoUlt = {
          phase: 'barrage',
          timer: 1.48,
          tick: 0.13,
          hitsLeft: 10,
          target,
          slamX: target.x,
          slamY: G.groundY,
          slamOffset: isGravSide ? ((target.y - actor.y) * (-gDir)) : (target.x - actor.x)
        };
        if (window.EFFECTS) EFFECTS.addMenacing(actor.x, actor.y - 110, '#fde047');
        if (isLocalP1) maybeRebuildUI(true);
        return;
      }
      const jolyneUltOk = isGravSide
        ? (Math.abs(actor.y - target.y) <= 240 && Math.abs(actor.x - target.x) <= 110)
        : (Math.abs(actor.x - target.x) <= 240 && Math.abs(actor.y - target.y) <= 110);
      if (isJolyne && (!jolyneUltOk || isPucciMihAwakening(target) || isGiornoGerAwakening(target))) return;
      if (isGiornoGer(target) && (!isJolyne || jolyneUltOk)) {
        triggerGerLoop(target, actor);
        return;
      }
      actor.hits = 0;

      if (isPucci) {
        const st = actor.pucciStage || 1;
        if (st === 1) {
          if ((actor.wsSleepCd || 0) > 0 || s.remoteActive) return;
          actor.wsSleepCd = 18.0;
          s.active = true;
          s.remoteActive = true;
          s.remoteMode = 'sleep';
          s.remoteTimer = 1.5;
          s.remoteDamageTaken = 0;
          s.remoteX = target.x - actor.facing * 42;
          s.remoteY = target.y;
          s.remoteFacing = actor.facing;
          dealDamageToTarget(actor, target, 10, target.x, target.y - 75, '#e2e8f0', false);
        } else if (st === 2) {
          s.active = true;
          interruptJolyneUlt(target);
          target.cmoonSlamTimer = 1.8;
          target.cmoonSlamCount = 3;
          target.cmoonSlamTick = 0.45;
          target.onGround = false;
          target.y = G.groundY - 220;
          if (window.EFFECTS) EFFECTS.addMenacing(actor.x, actor.y - 120, '#4ade80');
        }
      } else if (isJolyne) {
        // 0.0-0.85с: Джолин стреляет нитями, поднимает врага вверх и заматывает в кокон; затем ORA RUSH
        s.active = true;
        s.mode = 1;
        s.stamina = Math.max(s.stamina, 5.5);
        target.suspendedMax = 3.1;
        target.suspended = 3.1;
        target.y = G.groundY;
        target.vy = 0;
        actor.oraTimer = 3.0;
        actor.oraTick = 0.85;
        actor.oraHitsLeft = 12;
        if (window.EFFECTS) {
          EFFECTS.addHitSpark(target.x, target.y - 70, '#38bdf8');
          EFFECTS.addMenacing(actor.x, actor.y - 120, '#38bdf8');
        }
      } else {
        const snap = G.history.length > 0 ? G.history[0] : {
          p1X: G.p1.x, p1Y: G.p1.y, p1Hp: G.p1.hp,
          enemyX: G.enemy.x, enemyY: G.enemy.y, enemyHp: G.enemy.hp
        };
        if (isLocalP1) {
          G.p1.x = snap.p1X;
          G.p1.y = snap.p1Y;
          G.p1.hp = Math.max(G.p1.hp, snap.p1Hp);
          G.enemy.x = snap.enemyX;
          G.enemy.y = snap.enemyY;
          G.enemy.hp = snap.enemyHp;
        } else {
          G.enemy.x = snap.enemyX;
          G.enemy.y = snap.enemyY;
          G.enemy.hp = Math.max(G.enemy.hp, snap.enemyHp);
          G.p1.x = snap.p1X;
          G.p1.y = snap.p1Y;
          G.p1.hp = snap.p1Hp;
        }
        s.btdPhase = 1;
        s.btdTimer = 5.0;
        s.btdLock = 13.0;
        target.btdMarked = true;
        target.btdCountdown = 13.0;
        if (window.EFFECTS) {
          EFFECTS.addExplosion(actor.x, actor.y - 70, '#ff70a6', 170);
          EFFECTS.addMenacing(target.x, target.y - 120, '#ffbe0b');
        }
      }
      if (isLocalP1) maybeRebuildUI(true);
    }
  }

  function triggerLocalOrNetAct(actName) {
    if (G.mode !== 'play' || !G.p1) return;
    if (G.gameMode === 'online' && !G.net.isHost) {
      if ((G.p1.wsSleepTimer || 0) <= 0) {
        if (!canPerformAction(G.p1, actName)) return;
        const isKiraBubble = G.p1.charId === 'kira' && G.p1.stand && Boolean(G.p1.stand.bubble);
        if ((actName === 'punch' || actName === 'kick') && !isKiraBubble && !canPerformBaseAttack(G.p1)) return;
      }
      G.net.localPredUntil = performance.now() + 220;
      if (actName === 'jump') {
        executeFighterAction(G.p1, G.enemy, 'jump', true);
      } else if (actName === 'punch' || actName === 'kick') {
        const isKiraBubblePred = G.p1.charId === 'kira' && G.p1.stand && Boolean(G.p1.stand.bubble);
        if (actName === 'punch' && !isKiraBubblePred) {
          if (!canPerformPunch(G.p1)) return;
          consumePunchStamina(G.p1);
        }
        const s = G.p1.stand;
        const isPucci = G.p1.charId === 'pucci';
        const standActive = isStandAttackActive(G.p1);
        const col = isPucci ? '#e2e8f0' : (G.p1.charId === 'giorno' ? '#fde047' : (G.p1.charId === 'jolyne' ? '#38bdf8' : '#ff70a6'));
        if (standActive && s) {
          s.anim = actName;
          s.animDur = actName === 'kick' ? 0.38 : 0.22;
          s.animTimer = s.animDur;
          if (window.EFFECTS) EFFECTS.addSlash(G.p1.x + G.p1.facing * 75, G.p1.y - 75, G.p1.facing, col, actName === 'kick');
        } else {
          const baseCfg = BASE_ATTACK_CONFIG[actName];
          G.p1.anim = actName;
          G.p1.animDur = baseCfg.animDur;
          G.p1.animTimer = baseCfg.animDur;
          G.p1.attackCd = baseCfg.cd;
          if (window.EFFECTS) EFFECTS.addSlash(G.p1.x + G.p1.facing * 65, G.p1.y - 75, G.p1.facing, '#ffffff', actName === 'kick');
        }
      } else if (actName === 'st1' && G.p1.stand && G.p1.stand.cd <= 0 && G.p1.stand.stamina >= 1.2) {
        G.p1.stand.active = !G.p1.stand.active;
        G.p1.stand.mode = G.p1.stand.active ? 1 : 0;
      }
      sendNet('guest/act', {
        act: actName,
        seq: window.NET ? ++NET._txActSeq : 0,
        matchId: G.net.matchId || ''
      });
      return;
    }
    executeFighterAction(G.p1, G.enemy, actName, true);
  }

  G.executeAction = executeFighterAction;

  const acts = {
    jump: () => triggerLocalOrNetAct('jump'),
    treeJumpLeft: () => triggerLocalOrNetAct('treeJumpLeft'),
    treeJumpRight: () => triggerLocalOrNetAct('treeJumpRight'),
    punch: () => triggerLocalOrNetAct('punch'),
    kick: () => triggerLocalOrNetAct('kick'),
    item: () => triggerLocalOrNetAct('item'),
    st1: () => triggerLocalOrNetAct('st1'),
    st2: () => triggerLocalOrNetAct('st2'),
    sp1: () => triggerLocalOrNetAct('sp1'),
    sp2: () => triggerLocalOrNetAct('sp2'),
    ult: () => triggerLocalOrNetAct('ult')
  };

  window.GAME_CORE = {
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
    applyExplosionKnockback,
    dealDamageToTarget,
    detonateFighterBubble,
    getCornerCoords,
    triggerMihCornerDash,
    destroyGiornoTree,
    launchGiornoFromTree,
    applyGiornoPoison,
    reflectGiornoLifeDamage,
    hitGiornoCreations,
    resetGiornoWorldState,
    canPerformPunch,
    consumePunchStamina,
    updatePunchStamina,
    executeFighterAction,
    disconnectNet,
    sendNet
  };
})();
