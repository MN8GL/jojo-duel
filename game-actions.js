(function () {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');

  let W = window.innerWidth;
  let H = window.innerHeight;

  const keys = {};
  const remoteKeys = {};

  function createFighter(charId, x, facing, isPlayer) {
    const isJolyne = charId === 'jolyne';
    const isPucci = charId === 'pucci';
    const isDio = charId === 'dio';
    const maxHp = isDio ? 2200 : (isPucci ? 1700 : (isJolyne ? 2200 : 2300));
    const groundY = Math.round(H * 0.82);
    return {
      charId,
      isPlayer,
      name: isDio ? 'DIO BRANDO' : (isPucci ? 'ENRICO PUCCI (WS)' : (isJolyne ? 'JOLYNE CUJOH' : 'YOSHIKAGE KIRA')),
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
      ultReq: isDio ? 40 : (isPucci ? 25 : (isJolyne ? 10 : 30)),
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

      dioSignCd: 0,
      dioKickCd: 0,
      dioTsCd: 0,
      dioTsUses: 0,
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
    groundY: Math.round(H * 0.82),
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
      maxTimer: 6,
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

    net: {
      client: null,
      roomCode: '',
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
      uiCooldown: 0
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

  function applyExplosionKnockback(target, boomX, force = 390) {
    if (!target || target.hp <= 0 || (target.unravel || 0) > 0) return;
    const dir = target.x < boomX ? -1 : 1;
    target.kbVx = dir * force;
    if (target.onGround && (G.gravityDir || 0) === 0) {
      target.onGround = false;
      target.vy = -250;
    }
  }

  G.applyExplosionKnockback = applyExplosionKnockback;

  function sendNet(topicSuffix, payload) {
    if (window.NET) NET.send(G, topicSuffix, payload);
  }

  function disconnectNet() {
    if (window.NET) NET.disconnect(G, remoteKeys);
  }

  G.sendNet = sendNet;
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
    const w = curW || window.innerWidth || W;
    const h = curH || window.innerHeight || H;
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
    const width = curW || window.innerWidth || W;
    if (item.x < 20 || item.x > width - 20) return false;

    const gDir = G.gravityDir || 0;
    if (gDir !== 0) {
      const layout = getGravityLayout(width, window.innerHeight || H);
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
    const curW = window.innerWidth || W;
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

  function getDioNextTsDuration(actor) {
    return Math.max(1, 6 - (actor ? (actor.dioTsUses || 0) : 0));
  }

  function canDioBloodDrain(actor) {
    if (!actor || actor.charId !== 'dio') return false;
    return !actor.dioHighForm && actor.hp > 0 && actor.hp < actor.maxHp * 0.15;
  }

  function canDioUseTimeStop(actor) {
    if (!actor || actor.charId !== 'dio' || actor.hp <= 0) return false;
    if ((actor.dioTsCd || 0) > 0) return false;
    if (G.timeStop && G.timeStop.active) return false;
    if ((actor.discStolenTimer || 0) > 0) return false;
    return canPerformAction(actor, 'st2');
  }

  function canDioUseStandSkill(actor, actName) {
    if (!actor || actor.charId !== 'dio' || actor.hp <= 0) return false;
    const s = actor.stand;
    // Без активного The World Знак (sp1) и Кик (sp2) строго недоступны!
    if (!s || !s.active) return false;
    if ((actor.discStolenTimer || 0) > 0) return false;
    if (!canPerformAction(actor, actName)) return false;
    const inTs = isTimeStoppedBy(actor);
    if (actName === 'sp1') {
      return inTs ? !actor.dioKnivesUsedThisTs : ((actor.dioSignCd || 0) <= 0 && !actor.dioSign);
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
    if (!isUlt) {
      dur = getDioNextTsDuration(actor);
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
    G.timeStop.timer = dur;
    G.timeStop.maxTimer = dur;
    G.timeStop.waveIn = 1.0;
    G.timeStop.waveOut = 0;
    G.timeStop.isUlt = Boolean(isUlt);
    G.timeStop.originX = actor.x;
    G.timeStop.originY = actor.y - 75;
    if (window.SOUND && SOUND.playTimeStop) SOUND.playTimeStop(true);
    if (window.EFFECTS) EFFECTS.addMenacing(actor.x, actor.y - 115, '#facc15');
    maybeRebuildUI(true);
  }

  function endTimeStop(triggerWave = true) {
    const wasActive = Boolean(G.timeStop && G.timeStop.active);
    if (G.timeStop) {
      const owner = G.timeStop.owner;
      G.timeStop.active = false;
      G.timeStop.owner = null;
      G.timeStop.timer = 0;
      G.timeStop.isUlt = false;
      if (owner) {
        G.timeStop.originX = owner.x;
        G.timeStop.originY = owner.y - 75;
      }
      if (wasActive && triggerWave) {
        G.timeStop.waveOut = 1.0;
        if (window.SOUND && SOUND.playTimeStop) SOUND.playTimeStop(false);
      }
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
      G.timeStop.maxTimer = 6;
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
  }

  G.isTimeStoppedBy = isTimeStoppedBy;
  G.isTimeFrozenFor = isTimeFrozenFor;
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
    return Boolean((s.active && (actor.charId === 'jolyne' || actor.charId === 'dio' || isPucci || s.mode === 1)) || (isPucci && st === 3));
  }

  function getActionLock(actor) {
    if (!actor || !actor.stand) return 'none';
    const s = actor.stand;
    const isPucci = actor.charId === 'pucci';
    const st = actor.pucciStage || 1;

    if (isTimeFrozenFor(actor)) return 'time_frozen';
    if ((actor.roadRollerTrapped || 0) > 0) return 'rr_trapped';
    if ((s.btdPhase || 0) > 0) return 'btd';
    if ((actor.choke || 0) > 0 || (actor.suspended || 0) > 0 || (actor.cmoonSlamTimer || 0) > 0) return 'cc';
    if ((actor.mihAwakenTimer || 0) > 0) return 'mih_awaken';
    if ((actor.oraTimer || 0) > 0) return 'jolyne_ult';
    if (actor.dioRoadRoller || actor.dioBlood) return 'dio_ult';
    if (actor.dioSign || actor.dioBarrage || (actor.dioKnifeJump || 0) > 0 || (actor.anim === 'dioPowerKick' && (actor.animTimer || 0) > 0)) return 'dio_ability';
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
    const lock = getActionLock(actor);
    if (lock === 'none') return true;
    if (lock === 'time_frozen' || lock === 'btd' || lock === 'cc' || lock === 'mih_awaken' || lock === 'jolyne_ult' || lock === 'mih_dash' || lock === 'dio_ult' || lock === 'dio_ability') {
      return false;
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

  function computeUiKey(p) {
    if (!p) return '';
    const s = p.stand;
    return [
      p.charId,
      p.pucciStage || 1,
      s.active ? 1 : 0,
      s.mode,
      s.bubble ? 1 : 0,
      s.mine ? 1 : 0,
      s.mineCd > 0 ? 1 : 0,
      s.bubbleCd > 0 ? 1 : 0,
      s.shaCd > 0 ? 1 : 0,
      s.btdLock > 0 ? 1 : 0,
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
      isTimeStoppedBy(p) ? 1 : 0,
      p.dioKnivesUsedThisTs ? 1 : 0,
      canDioBloodDrain(p) ? 1 : 0,
      p.dioHighForm ? 1 : 0,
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

  function dealDamageToTarget(attacker, defender, dmg, x, y, color, heavy) {
    if (!defender || defender.hp <= 0) return;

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
    const isBlocked = !isRemoteWs && defender.blocking && defender.choke <= 0 && defender.suspended <= 0 && (defender.wsSleepTimer || 0) <= 0;
    const finalDmg = isBlocked ? Math.round(dmg * 0.25) : dmg;

    defender.hp = Math.max(0, defender.hp - finalDmg);
    defender.flash = 0.14;
    if (defender.pickup) {
      cancelFighterPickup(defender);
    }
    if (attacker) {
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

    if (window.EFFECTS) {
      if (heavy) EFFECTS.addExplosion(x, y, color, 95);
      else EFFECTS.addHitSpark(x, y, color);
      if (Math.random() < 0.35) EFFECTS.addMenacing(defender.x, defender.y - 40, color);
    }
  }

  G.dealDamageToTarget = dealDamageToTarget;

  function detonateFighterBubble(actor, target) {
    const s = actor.stand;
    if (!s.bubble) return;
    const bx = s.bubble.x;
    const by = s.bubble.y;
    if (window.EFFECTS) EFFECTS.addExplosion(bx, by, '#80ed99', 130);
    if (Math.hypot(target.x - bx, (target.y - 65) - by) < 120) {
      dealDamageToTarget(actor, target, 300, target.x, target.y - 65, '#80ed99', true);
      applyExplosionKnockback(target, bx, 420);
    }
    s.bubble = null;
    actor.anim = 'click';
    actor.animDur = 0.28;
    actor.animTimer = 0.28;
    s.anim = 'click';
    s.animDur = 0.28;
    s.animTimer = 0.28;
  }

  function getCornerCoords(idx) {
    const curW = window.innerWidth || W;
    const padX = 58;
    const topY = 165;
    if (idx === 0) return { x: padX, y: G.groundY };
    if (idx === 1) return { x: curW - padX, y: G.groundY };
    if (idx === 2) return { x: curW - padX, y: topY };
    return { x: padX, y: topY };
  }

  function triggerMihCornerDash(actor, target, dirType = 'diag') {
    if ((actor.mihTime || 0) < 14 || (actor.mihDashCd || 0) > 0) return;
    const cur = actor.mihCorner || 0;
    const horizMap = [1, 0, 3, 2];
    const vertMap  = [3, 2, 1, 0];
    const diagMap  = [2, 3, 0, 1];

    let nextCorner = diagMap[cur];
    if (dirType === 'horiz') nextCorner = horizMap[cur];
    else if (dirType === 'vert') nextCorner = vertMap[cur];

    const startPt = getCornerCoords(cur);
    const endPt = getCornerCoords(nextCorner);

    actor.mihCorner = nextCorner;
    actor.mihDashCd = 4.0;
    actor.mihDashTimer = 0.32;
    actor.mihDashStartX = startPt.x;
    actor.mihDashStartY = startPt.y;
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
    const dioInTs = isDio && isTimeStoppedBy(actor);
    const curW = window.innerWidth || W;
    const gDir = G.gravityDir || 0;
    const isGravSide = gDir !== 0 && !actor.cmoonFlying && !(isPucci && (actor.pucciStage || 1) === 3);

    if (actName === 'jump') {
      if (isPucci && (actor.pucciStage || 1) === 3 && (actor.mihTime || 0) >= 14) return;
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
        const st = actor.pucciStage || 1;
        const mihBonus = (isPucci && st === 3) ? Math.floor(Math.min(25, actor.mihTime || 0) / 2) * 20 : 0;
        const color = isDio ? '#facc15' : (isPucci ? (st === 3 ? '#fde047' : (st === 2 ? '#4ade80' : '#e2e8f0')) : (isJolyne ? '#38bdf8' : '#ff70a6'));
        const standActive = isStandAttackActive(actor);
        const reach = standActive ? 185 : 115;
        const hitOriginX = (isPucci && st === 1 && s.remoteActive) ? s.remoteX : actor.x;
        const targetX = (target.charId === 'pucci' && (target.pucciStage || 1) === 1 && target.stand.remoteActive) ? target.stand.remoteX : target.x;
        const dx = (targetX - hitOriginX) * actor.facing;
        const sDir = actor.facing * (-gDir);
        const wallDy = (target.y - actor.y) * sDir;

        if (standActive) {
          s.anim = actName;
          s.animDur = dioInTs ? (actName === 'kick' ? 0.29 : 0.17) : (actName === 'kick' ? 0.38 : 0.22);
          s.animTimer = s.animDur;
          const slX = isGravSide ? (hitOriginX - gDir * (actName === 'kick' ? 45 : 88)) : (hitOriginX + actor.facing * 75);
          const slY = isGravSide ? (actor.y + sDir * 75) : (actor.y - (actName === 'kick' ? 45 : 88));
          if (window.EFFECTS) EFFECTS.addSlash(slX, slY, actor.facing, color, actName === 'kick');

          const hitMatch = isGravSide
            ? (wallDy >= -25 && wallDy <= reach && Math.abs(targetX - hitOriginX) < 105)
            : (dx >= -25 && dx <= reach && Math.abs(target.y - actor.y) < 95);

          if (hitMatch) {
            let dmg = isDio
              ? ((actName === 'kick' ? 28 : 22) + (dioInTs ? 5 : 0))
              : (isPucci
                ? (st === 1 ? (actName === 'kick' ? 27 : 19) : (st === 2 ? (actName === 'kick' ? 32 : 27) : ((actName === 'kick' ? 25 : 20) + mihBonus)))
                : (isKira ? (actName === 'kick' ? 30 : 25) : (actName === 'kick' ? 32 : 24)));
            dealDamageToTarget(actor, target, dmg, isGravSide ? (targetX - gDir * 65) : targetX, isGravSide ? target.y : (target.y - 70), color, false);
            if (isDio && actName === 'kick') actor.dioRecoilTimer = 0.14;
            if (isPucci && st === 2 && actName === 'punch' && (target.cmoonInvertTimer || 0) <= 0) {
              target.cmoonStack = (target.cmoonStack || 0) + dmg;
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
          actor.animDur = dioInTs ? baseCfg.animDur * 0.78 : baseCfg.animDur;
          actor.animTimer = actor.animDur;
          actor.attackCd = dioInTs ? baseCfg.cd * 0.70 : baseCfg.cd;
          const slX = isGravSide ? (actor.x - gDir * 75) : (actor.x + actor.facing * 65);
          const slY = isGravSide ? (actor.y + sDir * 65) : (actor.y - 75);
          if (window.EFFECTS) EFFECTS.addSlash(slX, slY, actor.facing, dioInTs ? '#fde047' : '#ffffff', actName === 'kick');

          const hitMatch = isGravSide
            ? (wallDy >= -20 && wallDy <= reach && Math.abs(target.x - hitOriginX) < 95)
            : (dx >= -20 && dx <= reach && Math.abs(target.y - actor.y) < 85);

          if (hitMatch) {
            const baseDmg = isDio
              ? ((actName === 'kick' ? 19 : 14) + (dioInTs ? 5 : 0))
              : (isPucci ? (actName === 'kick' ? 15 : 9) : (actName === 'kick' ? 20 : 14));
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
      if (s.active && (isJolyne || isPucci || isDio || s.mode === 1)) {
        s.active = false;
        s.mode = 0;
        s.bubble = null;
        actor.cmoonFlying = false;
        interruptRemoteStand(actor);
        if (isJolyne) actor.unravel = 0;
      } else if (!s.active && s.stamina >= 1.2 && s.cd <= 0) {
        s.active = true;
        s.mode = 1;
        const col = isDio ? '#facc15' : (isPucci ? ((actor.pucciStage || 1) === 2 ? '#4ade80' : '#e2e8f0') : (isJolyne ? '#38bdf8' : '#ff70a6'));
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
      if (isJolyne || s.btdLock > 0 || (actor.discStolenTimer || 0) > 0 || isGravSide) return;
      if (s.active && s.mode === 2) {
        s.active = false;
        s.mode = 0;
        s.sha.active = false;
      } else if (!s.active && s.shaCd <= 0) {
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
        if (!canDioUseStandSkill(actor, 'sp1')) return;
        if (dioInTs) {
          // В Остановке Времени: 7 ножей вокруг противника (65 урона каждый = 455 макс., 1 раз за ОВ)
          if (actor.dioKnivesUsedThisTs) return;
          actor.dioKnivesUsedThisTs = true;
          actor.dioKnifeJump = 0.56;
          if (actor.onGround) {
            actor.onGround = false;
            actor.vy = -560;
          }
          const ownerTag = isLocalP1 ? 'p1' : 'enemy';
          const cx = target.x;
          const cy = target.y - 68;
          const handX = actor.x + actor.facing * 24;
          const handY = actor.y - 96;
          const angles = [-2.72, -2.22, -1.78, -1.36, -0.92, -0.45, 0.14];
          for (let idx = 0; idx < angles.length; idx++) {
            const ang = angles[idx];
            const rad = 152 + (idx % 2) * 22;
            const kx = Math.max(30, Math.min(curW - 30, cx + Math.cos(ang) * rad));
            const ky = Math.max(70, Math.min(G.groundY - 20, cy + Math.sin(ang) * rad));
            const aimAng = Math.atan2(cy - ky, cx - kx);
            const spd = 1220;
            G.dioKnives.push(acquireDioKnife(
              ownerTag,
              handX, handY,
              kx, ky,
              Math.cos(aimAng) * spd,
              Math.sin(aimAng) * spd,
              aimAng,
              65,
              idx % 3
            ));
          }
          if (window.EFFECTS) EFFECTS.addHitSpark(actor.x, actor.y - 90, '#facc15');
        } else {
          // Обычный режим: Знак (подготовка -> побег за край -> 1.15с ожидания -> сальто-прыжок на 220 урона, КД 16с)
          if ((actor.dioSignCd || 0) > 0 || actor.dioSign) return;
          actor.dioSignCd = 16.0;
          const edge = actor.x < curW * 0.5 ? -1 : 1;
          actor.facing = edge;
          actor.blocking = false;
          actor.dioSign = {
            phase: 'prep',
            timer: 0.28,
            edge,
            hitDone: false,
            startX: actor.x,
            leapStartX: edge === -1 ? -40 : curW + 40,
            targetX: target.x,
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
          spawnGravityObjects(curW, window.innerHeight || H);
        } else if (st === 3) {
          triggerMihCornerDash(actor, target, 'horiz');
        }
        if (isLocalP1) maybeRebuildUI(true);
        return;
      }

      if (isJolyne) {
        if (!s.active || actor.chokeCd > 0 || target.choke > 0) return;
        const inRange = isGravSide
          ? (Math.abs(actor.y - target.y) <= 185 && Math.abs(actor.x - target.x) <= 110)
          : (Math.abs(actor.x - target.x) <= 185 && Math.abs(actor.y - target.y) <= 110);

        if (inRange) {
          if (target.charId === 'pucci' && (target.pucciStage || 1) === 1 && target.stand.remoteActive) {
            target.stand.remoteStunTimer = 2.0;
            actor.chokeCd = 6.5;
            if (window.EFFECTS) EFFECTS.addHitSpark(target.stand.remoteX, target.y - 95, '#38bdf8');
            return;
          }
          actor.chokeCd = 6.5;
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
            dealDamageToTarget(actor, target, 200, target.x, target.y - 60, '#ff70a6', true);
            applyExplosionKnockback(target, mx, 390);
          }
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
          const fDir = target.x >= actor.x ? 1 : -1;
          actor.facing = fDir;
          actor.dioBarrage = {
            timer: 2.30,
            tick: 0.22, // короткая подготовка позы перед серией
            hitsLeft: 12,
            hitsDone: 0,
            strikeStyle: 0,
            strikePulse: 0,
            standX: target.x - fDir * 54,
            standY: target.y,
            facing: fDir
          };
          if (window.EFFECTS) EFFECTS.addMenacing(actor.x, actor.y - 120, '#facc15');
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
          const dx = (target.x - actor.x) * actor.facing;
          if (window.EFFECTS) EFFECTS.addSlash(actor.x + actor.facing * 92, actor.y - 62, actor.facing, '#fde047', true);
          if (dx >= -25 && dx <= reach && Math.abs(target.y - actor.y) < 95) {
            dealDamageToTarget(actor, target, 75, target.x, target.y - 68, '#fde047', true);
            target.kbVx = actor.facing * 300;
            if (target.onGround && (G.gravityDir || 0) === 0) {
              target.onGround = false;
              target.vy = -135;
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
        // Альтернативная ульта: Поглощение крови Джозефа (HP < 15% = < 330 HP, +45% HP постепенно, 1 раз за бой)
        if (canDioBloodDrain(actor)) {
          const edge = actor.x < curW * 0.5 ? -1 : 1;
          actor.blocking = false;
          const healTotal = Math.round(actor.maxHp * 0.45);
          actor.dioBlood = {
            phase: 'ts_start',
            timer: 0.52,
            elapsed: 0,
            edge,
            returnX: Math.max(130, Math.min(curW - 130, actor.x)),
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
        if (actor.hits < actor.ultReq) return;
        actor.hits = 0;
        const edge = actor.x < curW * 0.5 ? -1 : 1;
        actor.blocking = false;
        G.dioRoadRollerRemnant = null;
        actor.dioRoadRoller = {
          phase: 'ts_start',
          timer: 0.55,
          edge,
          x: Math.max(120, Math.min(curW - 120, target.x)),
          y: -165,
          facing: target.x >= actor.x ? 1 : -1,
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
      const jolyneUltOk = isGravSide
        ? (Math.abs(actor.y - target.y) <= 240 && Math.abs(actor.x - target.x) <= 110)
        : (Math.abs(actor.x - target.x) <= 240 && Math.abs(actor.y - target.y) <= 110);
      if (isJolyne && !jolyneUltOk) return;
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
        const s = G.p1.stand;
        const isPucci = G.p1.charId === 'pucci';
        const standActive = isStandAttackActive(G.p1);
        const col = isPucci ? '#e2e8f0' : (G.p1.charId === 'jolyne' ? '#38bdf8' : '#ff70a6');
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
      sendNet('guest/act', { act: actName });
      return;
    }
    executeFighterAction(G.p1, G.enemy, actName, true);
  }

  const acts = {
    jump: () => triggerLocalOrNetAct('jump'),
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
    executeFighterAction,
    disconnectNet,
    sendNet
  };
})();
