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
    const maxHp = isPucci ? 1700 : (isJolyne ? 2200 : 2300);
    const groundY = Math.round(H * 0.82);
    return {
      charId,
      isPlayer,
      name: isPucci ? 'ENRICO PUCCI (WS)' : (isJolyne ? 'JOLYNE CUJOH' : 'YOSHIKAGE KIRA'),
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
      walkCycle: 0,
      flash: 0,
      item: null,
      hits: 0,
      ultReq: isPucci ? 25 : (isJolyne ? 10 : 30),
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

      stand: {
        active: false,
        mode: 0,
        stamina: isPucci ? 15.0 : 10.0,
        maxStamina: isPucci ? 15.0 : 10.0,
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
      p.hits >= p.ultReq ? 1 : 0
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

    if ((actor.wsSleepTimer || 0) > 0) {
      actor.wsSleepClicks = (actor.wsSleepClicks || 0) + 1;
      if (actor.wsSleepClicks >= 20) {
        actor.wsSleepTimer = 0;
        actor.wsSleepClicks = 0;
      }
      return;
    }

    if (actor.stand.btdPhase > 0 || actor.choke > 0 || actor.suspended > 0 || (actor.cmoonSlamTimer || 0) > 0) return;

    const s = actor.stand;
    const isJolyne = actor.charId === 'jolyne';
    const isKira = actor.charId === 'kira';
    const isPucci = actor.charId === 'pucci';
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
      if (isLocalP1 && typeof COMBAT !== 'undefined' && COMBAT.doAttack) {
        COMBAT.doAttack(G, actName);
      } else {
        const st = actor.pucciStage || 1;
        const mihBonus = (isPucci && st === 3) ? Math.floor(Math.min(25, actor.mihTime || 0) / 2) * 20 : 0;
        const color = isPucci ? (st === 3 ? '#fde047' : (st === 2 ? '#4ade80' : '#e2e8f0')) : (isJolyne ? '#38bdf8' : '#ff70a6');
        const standActive = (s.active && (isJolyne || isPucci || s.mode === 1)) || (isPucci && st === 3);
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

          const hitMatch = isGravSide
            ? (wallDy >= -25 && wallDy <= reach && Math.abs(targetX - hitOriginX) < 105)
            : (dx >= -25 && dx <= reach && Math.abs(target.y - actor.y) < 95);

          if (hitMatch) {
            let dmg = isPucci
              ? (st === 1 ? (actName === 'kick' ? 27 : 19) : (st === 2 ? (actName === 'kick' ? 32 : 27) : ((actName === 'kick' ? 25 : 20) + mihBonus)))
              : (isKira ? (actName === 'kick' ? 30 : 25) : (actName === 'kick' ? 32 : 24));
            dealDamageToTarget(actor, target, dmg, isGravSide ? (targetX - gDir * 65) : targetX, isGravSide ? target.y : (target.y - 70), color, false);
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
          actor.anim = actName;
          actor.animDur = actName === 'kick' ? 0.32 : 0.2;
          actor.animTimer = actor.animDur;
          const slX = isGravSide ? (actor.x - gDir * 75) : (actor.x + actor.facing * 65);
          const slY = isGravSide ? (actor.y + sDir * 65) : (actor.y - 75);
          if (window.EFFECTS) EFFECTS.addSlash(slX, slY, actor.facing, '#ffffff', actName === 'kick');

          const hitMatch = isGravSide
            ? (wallDy >= -20 && wallDy <= reach && Math.abs(target.x - hitOriginX) < 95)
            : (dx >= -20 && dx <= reach && Math.abs(target.y - actor.y) < 85);

          if (hitMatch) {
            const baseDmg = isPucci ? (actName === 'kick' ? 15 : 9) : (actName === 'kick' ? 20 : 14);
            dealDamageToTarget(actor, target, baseDmg, isGravSide ? (target.x - gDir * 60) : target.x, isGravSide ? target.y : (target.y - 65), '#ffffff', false);
          }
        }
      }
      if (isLocalP1) maybeRebuildUI(false);
      return;
    }

    if (actName === 'item') {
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
        const ownerTag = isLocalP1 ? 'p1' : 'enemy';
        if (isGravSide) {
          const sDir = actor.facing * (-gDir);
          G.projectiles.push({
            owner: ownerTag,
            x: actor.x - gDir * 65,
            y: actor.y + sDir * 30,
            vx: -gDir * 80,
            vy: sDir * 620,
            type: actor.item.type
          });
        } else {
          G.projectiles.push({
            owner: ownerTag,
            x: actor.x + actor.facing * 30,
            y: actor.y - 75,
            vx: actor.facing * 620,
            vy: -80,
            type: actor.item.type
          });
        }
        actor.item = null;
        return;
      }
      const maxDist = (isJolyne && s.active) ? 280 : 65;
      for (const it of G.items) {
        if (!it.taken && Math.hypot(it.x - actor.x, it.y - actor.y) <= maxDist) {
          it.taken = true;
          actor.item = it;
          if (isJolyne && s.active && Math.hypot(it.x - actor.x, it.y - actor.y) > 65) {
            actor.stringPull = { x: it.x, y: it.y, timer: 0.28, maxTimer: 0.28 };
            if (window.EFFECTS) EFFECTS.addHitSpark(it.x, it.y, '#38bdf8');
          }
          break;
        }
      }
      return;
    }

    if (actName === 'st1') {
      if (s.btdLock > 0 || (actor.discStolenTimer || 0) > 0) return;
      if (isPucci && (actor.pucciStage || 1) === 3) {
        s.active = true;
        return;
      }
      if (s.active && (isJolyne || isPucci || s.mode === 1)) {
        s.active = false;
        s.mode = 0;
        s.bubble = null;
        actor.cmoonFlying = false;
        interruptRemoteStand(actor);
        if (isJolyne) actor.unravel = 0;
      } else if (!s.active && s.stamina >= 1.2 && s.cd <= 0) {
        s.active = true;
        s.mode = 1;
        const col = isPucci ? ((actor.pucciStage || 1) === 2 ? '#4ade80' : '#e2e8f0') : (isJolyne ? '#38bdf8' : '#ff70a6');
        if (window.EFFECTS) EFFECTS.addMenacing(actor.x, actor.y - 50, col);
      }
      if (isLocalP1) maybeRebuildUI(true);
      return;
    }

    if (actName === 'st2') {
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
          G.gravityDir = Math.random() < 0.5 ? -1 : 1;
          G.gravityTimer = 4.2;
          if (G.pucciQuest) {
            const types = ['car', 'crate', 'trash'];
            G.pucciQuest.gravObjects = [];
            for (let i = 0; i < 3; i++) {
              const tp = types[Math.floor(Math.random() * types.length)];
              G.pucciQuest.gravObjects.push({
                type: tp,
                dir: G.gravityDir,
                x: G.gravityDir === -1 ? (curW * 0.55 + i * 160) : (curW * 0.45 - i * 160),
                y: 140 + ((i * 155) % Math.max(180, G.groundY - 190)),
                vx: G.gravityDir * (420 + i * 65),
                h: tp === 'trash' ? 36 : 40,
                dmg: tp === 'car' ? 100 : (tp === 'crate' ? 60 : 40),
                hitDone: false
              });
            }
          }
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
            if (G.mode === 'play' && actor.hp > 0) {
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
      G.net.localPredUntil = performance.now() + 220;
      if (actName === 'jump') {
        executeFighterAction(G.p1, G.enemy, 'jump', true);
      } else if (actName === 'punch' || actName === 'kick') {
        const s = G.p1.stand;
        const isPucci = G.p1.charId === 'pucci';
        const standActive = (s && s.active && (G.p1.charId === 'jolyne' || isPucci || s.mode === 1)) || (isPucci && (G.p1.pucciStage || 1) === 3);
        const col = isPucci ? '#e2e8f0' : (G.p1.charId === 'jolyne' ? '#38bdf8' : '#ff70a6');
        if (standActive && s) {
          s.anim = actName;
          s.animDur = actName === 'kick' ? 0.38 : 0.22;
          s.animTimer = s.animDur;
          if (window.EFFECTS) EFFECTS.addSlash(G.p1.x + G.p1.facing * 75, G.p1.y - 75, G.p1.facing, col, actName === 'kick');
        } else {
          G.p1.anim = actName;
          G.p1.animDur = actName === 'kick' ? 0.32 : 0.2;
          G.p1.animTimer = G.p1.animDur;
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
