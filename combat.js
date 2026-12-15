window.COMBAT = {
  addHit(state, dmg, x, y, color = '#38bdf8', heavy = false) {
    const { p1, enemy } = state;
    if (!enemy || enemy.hp <= 0) return;

    if (state.dealDamageToTarget) {
      state.dealDamageToTarget(p1, enemy, dmg, x, y, color, heavy);
      return;
    }

    if ((enemy.unravel || 0) > 0 || (enemy.stand && (enemy.stand.btdPhase || 0) > 0)) {
      if (window.EFFECTS) EFFECTS.addHitSpark(enemy.x, enemy.y - 70, '#38bdf8');
      return;
    }
    const finalDmg = enemy.blocking && (enemy.choke || 0) <= 0 && (enemy.suspended || 0) <= 0 ? Math.round(dmg * 0.25) : dmg;
    enemy.hp = Math.max(0, enemy.hp - finalDmg);
    enemy.flash = 0.14;
    p1.hits = Math.min(p1.ultReq, (p1.hits || 0) + 1);
    if (window.EFFECTS) {
      if (heavy) EFFECTS.addExplosion(x, y, color, 85);
      else EFFECTS.addHitSpark(x, y, color);
      if (Math.random() < 0.35) EFFECTS.addMenacing(enemy.x, enemy.y - 40, color);
    }
  },

  hitPlayer(state, dmg, x, y, color = '#e63946', heavy = false) {
    const { p1, enemy } = state;
    if (!p1 || p1.hp <= 0) return;

    if (state.dealDamageToTarget && enemy) {
      state.dealDamageToTarget(enemy, p1, dmg, x, y, color, heavy);
      return;
    }

    if ((p1.unravel || 0) > 0 || (p1.stand && (p1.stand.btdPhase || 0) > 0)) return;
    const finalDmg = p1.blocking && (p1.choke || 0) <= 0 && (p1.suspended || 0) <= 0 ? Math.round(dmg * 0.25) : dmg;
    p1.hp = Math.max(0, p1.hp - finalDmg);
    p1.flash = 0.14;
    if (enemy) {
      enemy.hits = Math.min(enemy.ultReq || 10, (enemy.hits || 0) + 1);
    }
    if (window.EFFECTS) {
      if (heavy) EFFECTS.addExplosion(x, y, color, 85);
      else EFFECTS.addHitSpark(x, y, color);
      if (Math.random() < 0.35) EFFECTS.addMenacing(p1.x, p1.y - 40, color);
    }
  },

  doAttack(state, type) {
    const { p1, enemy, charId } = state;
    if (state.mode !== 'play' || !p1 || !enemy || p1.hp <= 0 || enemy.hp <= 0) return;
    if (state.canPerformAction ? !state.canPerformAction(p1, type) : (p1.stand && (p1.stand.btdPhase || 0) > 0)) return;
    const s = p1.stand;
    if (charId === 'kira' && s.bubble) {
      this.detonateBubble(state);
      return;
    }

    const isPucci = charId === 'pucci';
    const isDio = charId === 'dio';
    const dioInTs = isDio && Boolean(state.isTimeStoppedBy && state.isTimeStoppedBy(p1));
    const st = p1.pucciStage || 1;
    const mihBonus = (isPucci && st === 3) ? Math.floor(Math.min(25, p1.mihTime || 0) / 2) * 20 : 0;

    const color = isDio
      ? '#facc15'
      : (isPucci
        ? (st === 3 ? '#fde047' : (st === 2 ? '#4ade80' : '#e2e8f0'))
        : (charId === 'jolyne' ? '#38bdf8' : '#ff70a6'));

    const gDir = state.gravityDir || 0;
    const isGravSide = gDir !== 0 && !p1.cmoonFlying && !(isPucci && st === 3);
    const standActive = state.isStandAttackActive ? state.isStandAttackActive(p1) : ((s.active && (charId === 'jolyne' || isPucci || s.mode === 1)) || (isPucci && st === 3));
    if (!standActive && state.canPerformBaseAttack && !state.canPerformBaseAttack(p1)) return;
    const reach = standActive ? 185 : 115;

    const hitOriginX = (isPucci && st === 1 && s.remoteActive) ? s.remoteX : p1.x;
    const hitOriginY = p1.y;
    const targetX = (enemy.charId === 'pucci' && (enemy.pucciStage || 1) === 1 && enemy.stand.remoteActive)
      ? enemy.stand.remoteX
      : enemy.x;

    const sDir = p1.facing * (-gDir);
    const ax = isGravSide
      ? (hitOriginX - gDir * (type === 'kick' ? 45 : 88))
      : (hitOriginX + p1.facing * (standActive ? 110 : 65));
    const ay = isGravSide
      ? (hitOriginY + sDir * (standActive ? 110 : 65))
      : (hitOriginY - (type === 'kick' ? 45 : 88));

    const dx = (enemy.x - hitOriginX) * p1.facing;
    const effDx = (targetX - hitOriginX) * p1.facing;
    const wallDy = (enemy.y - hitOriginY) * sDir;

    if (standActive) {
      s.anim = type;
      s.animDur = dioInTs ? (type === 'kick' ? 0.29 : 0.17) : (type === 'kick' ? 0.38 : 0.22);
      s.animTimer = s.animDur;
      const slashX = isGravSide ? (hitOriginX - gDir * 75) : (hitOriginX + p1.facing * 75);
      const slashY = isGravSide ? (hitOriginY + sDir * 75) : ay;
      if (window.EFFECTS) EFFECTS.addSlash(slashX, slashY, p1.facing, color, type === 'kick');

      const hitMatch = isGravSide
        ? (wallDy >= -25 && wallDy <= reach && Math.abs(targetX - hitOriginX) < 105)
        : (effDx >= -25 && effDx <= reach && Math.abs(enemy.y - p1.y) < 95);

      if (hitMatch) {
        let dmg = 24;
        if (isDio) {
          dmg = (type === 'kick' ? 28 : 22) + (dioInTs ? 5 : 0);
        } else if (isPucci) {
          if (st === 1) dmg = type === 'kick' ? 27 : 19;
          else if (st === 2) dmg = type === 'kick' ? 32 : 27;
          else dmg = (type === 'kick' ? 25 : 20) + mihBonus;
        } else if (charId === 'kira') {
          dmg = type === 'kick' ? 30 : 25;
        } else {
          dmg = type === 'kick' ? 32 : 24;
        }

        const sparkX = isGravSide ? (targetX - gDir * 65) : targetX;
        const sparkY = isGravSide ? enemy.y : (enemy.y - 70);
        this.addHit(state, dmg, sparkX, sparkY, color, false);
        if (isDio && type === 'kick') p1.dioRecoilTimer = 0.14;

        if (isPucci && st === 2 && type === 'punch' && (enemy.cmoonInvertTimer || 0) <= 0) {
          enemy.cmoonStack = (enemy.cmoonStack || 0) + dmg;
          enemy.cmoonStackDecay = 3.0;
          if (enemy.cmoonStack >= 110) {
            enemy.cmoonStack = 0;
            enemy.cmoonInvertTimer = 2.0;
          }
        }
      }
    } else {
      const baseCfg = (state.BASE_ATTACK_CONFIG && state.BASE_ATTACK_CONFIG[type]) || {
        animDur: type === 'kick' ? 0.40 : 0.28,
        cd: type === 'kick' ? 0.52 : 0.42
      };
      p1.anim = type;
      p1.animDur = dioInTs ? baseCfg.animDur * 0.78 : baseCfg.animDur;
      p1.animTimer = p1.animDur;
      p1.attackCd = dioInTs ? baseCfg.cd * 0.70 : baseCfg.cd;
      if (window.EFFECTS) EFFECTS.addSlash(ax, ay, p1.facing, dioInTs ? '#fde047' : '#ffffff', type === 'kick');

      const hitMatch = isGravSide
        ? (wallDy >= -20 && wallDy <= reach && Math.abs(enemy.x - hitOriginX) < 95)
        : (dx >= -20 && dx <= reach && Math.abs(enemy.y - p1.y) < 85);

      if (hitMatch) {
        const baseDmg = isDio
          ? ((type === 'kick' ? 19 : 14) + (dioInTs ? 5 : 0))
          : (isPucci ? (type === 'kick' ? 15 : 9) : (type === 'kick' ? 20 : 14));
        const sparkX = isGravSide ? (enemy.x - gDir * 60) : enemy.x;
        const sparkY = isGravSide ? enemy.y : (enemy.y - 65);
        this.addHit(state, baseDmg, sparkX, sparkY, dioInTs ? '#fde047' : '#ffffff', false);
        if (isDio && type === 'kick') p1.dioRecoilTimer = 0.14;
      }
    }
  },

  handleItem(state) {
    const { p1 } = state;
    if (state.mode !== 'play' || !p1) return;
    if (state.canPerformAction && !state.canPerformAction(p1, 'item')) return;
    if (p1.pickup && state.cancelFighterPickup) {
      state.cancelFighterPickup(p1);
      return;
    }
    if (p1.item && state.throwFighterItem) {
      state.throwFighterItem(p1, true);
      return;
    }
    if (state.startFighterPickup) {
      state.startFighterPickup(p1, true, window.innerWidth || 1200);
    }
  },

  detonateBubble(state) {
    const { p1, enemy } = state;
    const s = p1.stand;
    if (!s || !s.bubble) return;
    const bx = s.bubble.x, by = s.bubble.y;
    if (window.EFFECTS) EFFECTS.addExplosion(bx, by, '#80ed99', 130);
    if (Math.hypot(enemy.x - bx, (enemy.y - 65) - by) < 120) {
      this.addHit(state, 300, enemy.x, enemy.y - 65, '#80ed99', true);
      if (state.applyExplosionKnockback) state.applyExplosionKnockback(enemy, bx, 420);
    }
    s.bubble = null;
    if (state.rebuildUI) state.rebuildUI();
  },

  detonateBotBubble(state) {
    const { p1, enemy } = state;
    const es = enemy.stand;
    if (!es || !es.bubble) return;
    const bx = es.bubble.x, by = es.bubble.y;
    if (window.EFFECTS) EFFECTS.addExplosion(bx, by, '#80ed99', 130);
    if (Math.hypot(p1.x - bx, (p1.y - 65) - by) < 120) {
      this.hitPlayer(state, 300, p1.x, p1.y - 65, '#80ed99', true);
      if (state.applyExplosionKnockback) state.applyExplosionKnockback(p1, bx, 420);
    }
    es.bubble = null;
  },

  triggerBotUlt(state) {
    const { p1, enemy } = state;
    const es = enemy.stand;
    const botChar = enemy.charId;
    const isGravSide = (state.gravityDir || 0) !== 0;

    if (botChar === 'jolyne') {
      const distOk = isGravSide
        ? (Math.abs(p1.y - enemy.y) <= 240 && Math.abs(p1.x - enemy.x) <= 110)
        : (Math.abs(p1.x - enemy.x) <= 240 && Math.abs(p1.y - enemy.y) <= 110);
      if (!distOk) return;
      enemy.hits = 0;
      es.active = true;
      es.mode = 1;
      es.stamina = Math.max(es.stamina || 0, 5.0);
      p1.suspended = 2.6;
      enemy.oraTimer = 2.4;
      enemy.oraTick = 0.05;
      enemy.oraHitsLeft = 12;
      if (window.EFFECTS) EFFECTS.addMenacing(enemy.x, enemy.y - 120, '#38bdf8');
    } else if (botChar === 'kira') {
      enemy.hits = 0;
      const snap = (state.history && state.history.length > 0) ? state.history[0] : {
        p1X: p1.x, p1Y: p1.y, p1Hp: p1.hp,
        enemyX: enemy.x, enemyY: enemy.y, enemyHp: enemy.hp
      };
      enemy.x = snap.enemyX;
      enemy.y = snap.enemyY;
      enemy.hp = Math.max(enemy.hp, snap.enemyHp);
      p1.x = snap.p1X;
      p1.y = snap.p1Y;
      p1.hp = snap.p1Hp;

      es.btdPhase = 1;
      es.btdTimer = 5.0;
      es.btdLock = 13.0;
      p1.btdMarked = true;
      p1.btdCountdown = 13.0;
      if (window.EFFECTS) {
        EFFECTS.addExplosion(enemy.x, enemy.y - 70, '#ff70a6', 170);
        EFFECTS.addMenacing(p1.x, p1.y - 120, '#ffbe0b');
      }
    } else if (botChar === 'pucci') {
      const st = enemy.pucciStage || 1;
      if (st === 1 && (enemy.wsSleepCd || 0) <= 0 && !es.remoteActive) {
        enemy.hits = 0;
        enemy.wsSleepCd = 18.0;
        es.active = true;
        es.remoteActive = true;
        es.remoteMode = 'sleep';
        es.remoteTimer = 1.5;
        es.remoteDamageTaken = 0;
        es.remoteX = p1.x - enemy.facing * 40;
        es.remoteY = p1.y;
        es.remoteFacing = enemy.facing;
        this.hitPlayer(state, 10, p1.x, p1.y - 75, '#e2e8f0', false);
      } else if (st === 2) {
        enemy.hits = 0;
        es.active = true;
        p1.cmoonSlamTimer = 1.8;
        p1.cmoonSlamCount = 3;
        p1.cmoonSlamTick = 0.45;
        p1.onGround = false;
        p1.y = state.groundY - 220;
        if (window.EFFECTS) EFFECTS.addMenacing(enemy.x, enemy.y - 120, '#4ade80');
      }
    }
  },

  updateBotPucci(state, dt) {
    const { p1, enemy, groundY } = state;
    const es = enemy.stand;
    const st = enemy.pucciStage || 1;
    const W = window.innerWidth || 1200;
    const gDir = state.gravityDir || 0;
    const isGravSide = gDir !== 0 && !enemy.cmoonFlying && st !== 3;

    if (state.pucciQuest && !isGravSide) {
      const q = state.pucciQuest;
      if (st === 1) {
        if (q.bone && !q.boneTaken && !enemy.item) {
          const dir = q.bone.x > enemy.x ? 1 : -1;
          enemy.x += dir * 230 * dt;
          enemy.walkCycle = (enemy.walkCycle || 0) + dt * 10;
          if (Math.abs(enemy.x - q.bone.x) < 40) {
            q.boneTaken = true;
            enemy.item = { type: 'bone' };
            q.ritualZone = { x: Math.round(W * (0.2 + Math.random() * 0.6)) };
          }
          return;
        }
        if (enemy.item && enemy.item.type === 'bone' && q.ritualZone) {
          const dir = q.ritualZone.x > enemy.x ? 1 : -1;
          enemy.x += dir * 230 * dt;
          enemy.walkCycle = (enemy.walkCycle || 0) + dt * 10;
          if (Math.abs(enemy.x - q.ritualZone.x) < 45) {
            enemy.item = null;
            q.ritualTimer = 7.0;
          }
          return;
        }
        if (q.greenBaby) {
          const dir = q.greenBaby.x > enemy.x ? 1 : -1;
          enemy.x += dir * 250 * dt;
          enemy.walkCycle = (enemy.walkCycle || 0) + dt * 10;
          return;
        }
      } else if (st === 2 && q.skyBeam && es.active) {
        if ((enemy.cmoonFlyCd || 0) <= 0 && !enemy.cmoonFlying) {
          enemy.cmoonFlyCd = 10.0;
          enemy.cmoonFlying = true;
          enemy.cmoonFlyTimer = 3.0;
          enemy.onGround = false;
        }
        if (enemy.cmoonFlying) {
          const dx = q.skyBeam.x - enemy.x;
          const dy = q.skyBeam.targetY - enemy.y;
          enemy.x += Math.sign(dx) * Math.min(Math.abs(dx), 380 * dt);
          enemy.y += Math.sign(dy) * Math.min(Math.abs(dy), 380 * dt);
          return;
        }
      }
    }

    if (st === 3 && (enemy.mihTime || 0) >= 14) {
      if ((enemy.mihDashCd || 0) <= 0 && (enemy.mihDashTimer || 0) <= 0) {
        const cur = enemy.mihCorner || 0;
        const nextCorner = [0, 1, 2, 3].filter(c => c !== cur)[Math.floor(Math.random() * 3)];
        const getPt = (idx) => {
          const padX = 58, topY = 165;
          if (idx === 0) return { x: padX, y: groundY };
          if (idx === 1) return { x: W - padX, y: groundY };
          if (idx === 2) return { x: W - padX, y: topY };
          return { x: padX, y: topY };
        };
        const sPt = getPt(cur), ePt = getPt(nextCorner);
        enemy.mihCorner = nextCorner;
        enemy.mihDashCd = 4.0;
        enemy.mihDashTimer = 0.32;
        enemy.mihDashStartX = sPt.x;
        enemy.mihDashStartY = sPt.y;
        enemy.mihDashTargetX = ePt.x;
        enemy.mihDashTargetY = ePt.y;
        enemy.mihDashHitDone = false;
      }
      return;
    }

    const dist = isGravSide ? Math.abs(p1.y - enemy.y) : Math.abs(p1.x - enemy.x);
    const crossDist = isGravSide ? Math.abs(p1.x - enemy.x) : Math.abs(p1.y - enemy.y);

    if (isGravSide) {
      const dy = p1.y - enemy.y;
      enemy.facing = dy >= 0 ? (gDir === 1 ? -1 : 1) : (gDir === 1 ? 1 : -1);
    } else {
      enemy.facing = p1.x < enemy.x ? -1 : 1;
    }

    const stopDist = es.active ? 145 : 95;
    if (dist > stopDist && !enemy.cmoonFlying) {
      const mihBonus = st === 3 ? Math.floor((enemy.mihTime || 0) / 2) * 32 : 0;
      const moveSpd = (es.active ? 225 : 190) + mihBonus;
      if (isGravSide) {
        enemy.y += Math.sign(p1.y - enemy.y) * moveSpd * dt;
      } else {
        enemy.x += enemy.facing * moveSpd * dt;
      }
      enemy.walkCycle = (enemy.walkCycle || 0) + dt * 10;
      enemy.blocking = false;
    }

    enemy.aiTimer = (enemy.aiTimer || 0) - dt;
    if (enemy.aiTimer > 0) return;
    if (es.remoteActive || (es.active && es.anim === 'gun' && (es.animTimer || 0) > 0) || (enemy.mihAwakenTimer || 0) > 0 || (enemy.mihDashTimer || 0) > 0) return;
    enemy.aiTimer = 0.65 + Math.random() * 0.4;
    const roll = Math.random();

    if ((enemy.hits || 0) >= (enemy.ultReq || 25) && st < 3) {
      this.triggerBotUlt(state);
      return;
    }

    if (!es.active && (es.cd || 0) <= 0 && (es.stamina || 0) > 4.0 && (enemy.discStolenTimer || 0) <= 0) {
      es.active = true;
      es.mode = 1;
      if (window.EFFECTS) EFFECTS.addMenacing(enemy.x, enemy.y - 50, st === 2 ? '#4ade80' : '#e2e8f0');
      return;
    }

    if (es.active) {
      if (st === 1) {
        if ((enemy.wsGunCd || 0) <= 0 && dist > 170 && roll < 0.35) {
          enemy.wsGunCd = 7.0;
          es.anim = 'gun';
          es.animDur = 0.45;
          es.animTimer = 0.45;
          const sDir = enemy.facing * (-gDir);
          const sx = isGravSide ? (enemy.x - gDir * 96) : (enemy.x + enemy.facing * 65);
          const sy = isGravSide ? (enemy.y + sDir * 65) : (enemy.y - 96);
          const bvx = isGravSide ? 0 : (enemy.facing * 880);
          const bvy = isGravSide ? (sDir * 880) : 0;
          state.projectiles.push({ owner: 'enemy', x: sx, y: sy, vx: bvx, vy: bvy, type: 'bullet' });
          setTimeout(() => {
            if (state.mode === 'play' && enemy.hp > 0) {
              state.projectiles.push({ owner: 'enemy', x: sx, y: sy, vx: bvx, vy: bvy, type: 'bullet' });
            }
          }, 180);
          return;
        }
        if ((enemy.wsDiscCd || 0) <= 0 && !es.remoteActive && dist < 240 && roll < 0.25) {
          enemy.wsDiscCd = 10.0;
          es.remoteActive = true;
          es.remoteMode = 'disc';
          es.remoteTimer = 2.0;
          es.remoteDamageTaken = 0;
          es.remoteX = p1.x - enemy.facing * 40;
          es.remoteY = p1.y;
          es.remoteFacing = enemy.facing;
          return;
        }
        if ((enemy.wsRushCd || 0) <= 0 && !es.remoteActive && dist < 280 && roll < 0.35) {
          enemy.wsRushCd = 5.0;
          es.remoteActive = true;
          es.remoteMode = 'rush';
          es.remoteTimer = 1.2;
          es.remoteTick = 0.05;
          es.remoteDamageTaken = 0;
          es.remoteX = p1.x - enemy.facing * 42;
          es.remoteY = p1.y;
          es.remoteFacing = enemy.facing;
          return;
        }
      } else if (st === 2) {
        if ((enemy.cmoonGravCd || 0) <= 0 && roll < 0.28) {
          state.gravityDir = Math.random() < 0.5 ? -1 : 1;
          state.gravityTimer = 4.6;
          enemy.cmoonGravCd = 16.0;
          if (state.spawnGravityObjects) {
            state.spawnGravityObjects(W, window.innerHeight || 720);
          }
          return;
        }
      }
    }

    const reach = (es.active || st === 3) ? 180 : 115;
    if (dist <= reach && crossDist < 95) {
      const isKick = roll > 0.7;
      const mihBonus = st === 3 ? Math.floor(Math.min(25, enemy.mihTime || 0) / 2) * 20 : 0;
      const color = st === 3 ? '#fde047' : (st === 2 ? '#4ade80' : '#e2e8f0');
      const sDir = enemy.facing * (-gDir);

      if (es.active || st === 3) {
        es.anim = isKick ? 'kick' : 'punch';
        es.animDur = isKick ? 0.38 : 0.22;
        es.animTimer = es.animDur;
        let dmg = st === 1 ? (isKick ? 27 : 19) : (st === 2 ? (isKick ? 32 : 27) : ((isKick ? 25 : 20) + mihBonus));
        const slX = isGravSide ? (enemy.x - gDir * (isKick ? 45 : 85)) : (enemy.x + enemy.facing * 110);
        const slY = isGravSide ? (enemy.y + sDir * 110) : (enemy.y - (isKick ? 45 : 85));
        if (window.EFFECTS) EFFECTS.addSlash(slX, slY, enemy.facing, color, isKick);
        this.hitPlayer(state, dmg, p1.x, isGravSide ? p1.y : (p1.y - 70), color, false);
        if (st === 2 && !isKick && (p1.cmoonInvertTimer || 0) <= 0) {
          p1.cmoonStack = (p1.cmoonStack || 0) + dmg;
          p1.cmoonStackDecay = 3.0;
          if (p1.cmoonStack >= 110) {
            p1.cmoonStack = 0;
            p1.cmoonInvertTimer = 2.0;
          }
        }
      } else {
        if (state.canPerformBaseAttack && !state.canPerformBaseAttack(enemy)) return;
        const baseType = isKick ? 'kick' : 'punch';
        const baseCfg = (state.BASE_ATTACK_CONFIG && state.BASE_ATTACK_CONFIG[baseType]) || {
          animDur: isKick ? 0.40 : 0.28,
          cd: isKick ? 0.52 : 0.42
        };
        enemy.anim = baseType;
        enemy.animDur = baseCfg.animDur;
        enemy.animTimer = baseCfg.animDur;
        enemy.attackCd = baseCfg.cd;
        const slX = isGravSide ? (enemy.x - gDir * 70) : (enemy.x + enemy.facing * 65);
        const slY = isGravSide ? (enemy.y + sDir * 65) : (enemy.y - 70);
        if (window.EFFECTS) EFFECTS.addSlash(slX, slY, enemy.facing, '#ffffff', isKick);
        this.hitPlayer(state, isKick ? 15 : 9, p1.x, isGravSide ? p1.y : (p1.y - 65), '#ffffff', false);
      }
    }
  },

  updateBotDio(state, dt) {
    const { p1, enemy } = state;
    const es = enemy.stand;
    const exec = window.GAME_CORE && GAME_CORE.executeFighterAction;
    if (!exec) return;

    if (enemy.dioSign || enemy.dioBarrage || enemy.dioRoadRoller || enemy.dioBlood || (enemy.dioKnifeJump || 0) > 0) {
      enemy.vx = 0;
      enemy.blocking = false;
      return;
    }

    const inTs = Boolean(state.isTimeStoppedBy && state.isTimeStoppedBy(enemy));
    const dist = Math.abs(p1.x - enemy.x);
    enemy.facing = p1.x < enemy.x ? -1 : 1;

    const stopDist = es.active ? 150 : 100;
    if (dist > stopDist) {
      const baseSpd = es.active ? 245 : 210;
      const moveSpd = Math.max(145, baseSpd + (inTs ? 55 : 0) - (enemy.dioTsPenalty || 0));
      enemy.x += enemy.facing * moveSpd * dt;
      enemy.walkCycle = (enemy.walkCycle || 0) + dt * 10;
      enemy.blocking = false;
    }

    enemy.aiTimer = (enemy.aiTimer || 0) - dt;
    if (enemy.aiTimer > 0) return;
    enemy.aiTimer = inTs ? 0.38 : (0.58 + Math.random() * 0.35);
    const roll = Math.random();

    // Альтернативная ульта (Кровь Джозефа) при HP < 15%
    if (state.canDioBloodDrain && state.canDioBloodDrain(enemy)) {
      exec(enemy, p1, 'ult', false);
      return;
    }
    // Road Roller при 40 попаданиях
    if (!inTs && (enemy.hits || 0) >= (enemy.ultReq || 40)) {
      exec(enemy, p1, 'ult', false);
      return;
    }
    if (inTs) {
      if (state.canDioUseStandSkill && state.canDioUseStandSkill(enemy, 'sp1') && roll < 0.45) {
        exec(enemy, p1, 'sp1', false);
        return;
      }
      if (state.canDioUseStandSkill && state.canDioUseStandSkill(enemy, 'sp2') && dist < 240 && roll < 0.72) {
        exec(enemy, p1, 'sp2', false);
        return;
      }
      if (dist <= 185) {
        exec(enemy, p1, roll < 0.7 ? 'punch' : 'kick', false);
      }
      return;
    }
    // Общая проверка доступности Time Stop (единый кулдаун с игроком)
    if (state.canDioUseTimeStop && state.canDioUseTimeStop(enemy) && roll < 0.22) {
      exec(enemy, p1, 'st2', false);
      return;
    }
    if (!es.active && (es.cd || 0) <= 0 && (es.stamina || 0) > 4.0 && roll < 0.45) {
      exec(enemy, p1, 'st1', false);
      return;
    }
    // Знак и Кик строго требуют активного The World (единая проверка)
    if (state.canDioUseStandSkill && state.canDioUseStandSkill(enemy, 'sp1') && dist > 160 && roll < 0.30) {
      exec(enemy, p1, 'sp1', false);
      return;
    }
    if (state.canDioUseStandSkill && state.canDioUseStandSkill(enemy, 'sp2') && dist <= 220 && roll < 0.42) {
      exec(enemy, p1, 'sp2', false);
      return;
    }
    const reach = es.active ? 180 : 115;
    if (dist <= reach) {
      exec(enemy, p1, roll > 0.68 ? 'kick' : 'punch', false);
    }
  },

  updateBot(state, dt) {
    const { p1, enemy, groundY } = state;
    if (!p1 || !enemy || !enemy.stand || p1.hp <= 0 || enemy.hp <= 0) return;

    // В Остановке Времени замороженный бот не двигается и не действует
    if (state.isTimeFrozenFor && state.isTimeFrozenFor(enemy)) {
      enemy.vx = 0;
      enemy.blocking = false;
      return;
    }

    // Если бот попал под Road Roller — он пытается отбиваться нажатиями атаки (~3.8 клик/с)
    if ((enemy.roadRollerTrapped || 0) > 0) {
      enemy.vx = 0;
      enemy.blocking = false;
      enemy._rrBotAcc = (enemy._rrBotAcc || 0) + (3.6 + Math.random() * 0.8) * dt;
      while (enemy._rrBotAcc >= 1) {
        enemy._rrBotAcc -= 1;
        enemy.roadRollerClicks = (enemy.roadRollerClicks || 0) + 1;
      }
      return;
    }

    if (state.droppedDisc && state.droppedDisc.owner === enemy) {
      const dir = state.droppedDisc.x > enemy.x ? 1 : -1;
      enemy.x += dir * 240 * dt;
      enemy.walkCycle = (enemy.walkCycle || 0) + dt * 10;
      if (Math.abs(enemy.x - state.droppedDisc.x) < 40) {
        enemy.discStolenTimer = 0;
        state.droppedDisc = null;
      }
      return;
    }

    if ((enemy.suspended || 0) > 0 || (enemy.choke || 0) > 0 || (enemy.wsSleepTimer || 0) > 0 || (enemy.cmoonSlamTimer || 0) > 0 || (enemy.stand.btdPhase || 0) > 0 || (enemy.oraTimer || 0) > 0 || enemy.pickup) {
      if ((enemy.wsSleepTimer || 0) > 0) {
        enemy.wsSleepClicks = (enemy.wsSleepClicks || 0) + 4 * dt;
        if (enemy.wsSleepClicks >= 20) enemy.wsSleepTimer = 0;
      }
      enemy.vx = 0;
      enemy.blocking = false;
      return;
    }

    if (enemy.charId === 'dio') {
      this.updateBotDio(state, dt);
      return;
    }

    if (enemy.charId === 'pucci') {
      this.updateBotPucci(state, dt);
      return;
    }

    const es = enemy.stand;
    const botIsKira = enemy.charId === 'kira';
    const W = window.innerWidth || 1200;
    const gDir = state.gravityDir || 0;
    const isGravSide = gDir !== 0;

    if (es.mine && Math.abs(p1.x - es.mine.x) < 100 && (groundY - p1.y) < 55) {
      const mx = es.mine.x;
      if (window.EFFECTS) EFFECTS.addExplosion(mx, groundY - 20, '#ff70a6', 110);
      this.hitPlayer(state, 200, p1.x, p1.y - 60, '#ff70a6', true);
      if (state.applyExplosionKnockback) state.applyExplosionKnockback(p1, mx, 390);
      es.mine = null;
      es.mineCd = 7.0;
    }

    if (es.bubble) {
      const b = es.bubble;
      const targetY = p1.y - 65;
      if (Math.abs(targetY - b.y) > 8) {
        b.y += Math.sign(targetY - b.y) * 190 * dt;
      }
      if (Math.hypot(p1.x - b.x, targetY - b.y) < 75 || (b.life || 0) <= 0.15 || b.x < 25 || b.x > W - 25) {
        this.detonateBotBubble(state);
      }
    }

    const dist = isGravSide ? Math.abs(p1.y - enemy.y) : Math.abs(p1.x - enemy.x);
    const heightDiff = isGravSide ? Math.abs(p1.x - enemy.x) : Math.abs(p1.y - enemy.y);

    if (isGravSide) {
      const dy = p1.y - enemy.y;
      enemy.facing = dy >= 0 ? (gDir === 1 ? -1 : 1) : (gDir === 1 ? 1 : -1);
    } else {
      enemy.facing = p1.x < enemy.x ? -1 : 1;
    }

    if (!botIsKira && es.active && dist < 175 && heightDiff < 95 && (p1.anim !== 'idle' || (p1.stand && p1.stand.anim !== 'idle')) && (enemy.unravelCd || 0) <= 0 && Math.random() < 0.08) {
      enemy.unravel = 2.2;
      enemy.unravelCd = 5.0;
      if (window.EFFECTS) EFFECTS.addHitSpark(enemy.x, enemy.y - 60, '#38bdf8');
    }

    if (!isGravSide) {
      if (enemy.item && enemy.item.type !== 'bone') {
        const maxThrow = enemy.item.type === 'brick' ? 680 : 520;
        if (dist > 175 && dist < maxThrow && state.throwFighterItem) {
          state.throwFighterItem(enemy, false);
        }
      } else if (!enemy.item && !enemy.pickup && state.items && state.items.length > 0 && state.startFighterPickup) {
        state.startFighterPickup(enemy, false, W);
      }
    }

    const controllingBubble = botIsKira && Boolean(es.bubble);
    const stopDist = es.active ? 145 : 95;
    if (!controllingBubble && dist > stopDist) {
      const moveSpd = es.active ? 225 : 190;
      if (isGravSide) {
        enemy.y += Math.sign(p1.y - enemy.y) * moveSpd * dt;
      } else {
        enemy.x += enemy.facing * moveSpd * dt;
      }
      enemy.walkCycle = (enemy.walkCycle || 0) + dt * 10;
      enemy.blocking = false;
    }

    enemy.aiTimer = (enemy.aiTimer || 0) - dt;
    if (enemy.aiTimer <= 0) {
      if (es.active && (es.anim === 'slam' || es.anim === 'belly') && (es.animTimer || 0) > 0) return;
      enemy.aiTimer = 0.65 + Math.random() * 0.45;
      const roll = Math.random();

      if ((enemy.hits || 0) >= (enemy.ultReq || 10)) {
        if (!botIsKira && dist < 240 && heightDiff < 110) {
          this.triggerBotUlt(state);
          return;
        }
        if (botIsKira && (enemy.hp < enemy.maxHp * 0.75 || roll < 0.65)) {
          this.triggerBotUlt(state);
          return;
        }
      }

      if (!es.active && (es.cd || 0) <= 0 && (es.stamina || 0) > 4.5 && (es.btdLock || 0) <= 0 && (enemy.discStolenTimer || 0) <= 0 && roll < 0.5) {
        if (botIsKira && (es.shaCd || 0) <= 0 && roll < 0.18 && !isGravSide) {
          es.active = true;
          es.mode = 2;
          es.stamina = 17.0;
          es.shaCd = 17.0;
          es.sha = {
            active: true,
            x: enemy.x + enemy.facing * 45,
            y: groundY,
            facing: enemy.facing,
            timer: 17.0,
            blasts: 0,
            stunTimer: 0
          };
          if (window.EFFECTS) EFFECTS.addMenacing(es.sha.x, groundY - 40, '#ffbe0b');
        } else {
          es.active = true;
          es.mode = 1;
          if (window.EFFECTS) EFFECTS.addMenacing(enemy.x, enemy.y - 50, botIsKira ? '#ff70a6' : '#38bdf8');
        }
        return;
      }

      if (es.active && es.mode === 1) {
        if (botIsKira && !isGravSide) {
          if (!es.mine && (es.mineCd || 0) <= 0 && dist < 195 && roll < 0.32) {
            es.anim = 'slam';
            es.animDur = 0.3;
            es.animTimer = 0.3;
            es.mine = { x: enemy.x + enemy.facing * 50 };
            return;
          }
          if (!es.bubble && (es.bubbleCd || 0) <= 0 && dist >= 165 && dist < 480 && roll < 0.48) {
            es.bubbleCd = 8.0;
            es.anim = 'belly';
            es.animDur = 0.35;
            es.animTimer = 0.35;
            es.bubble = {
              x: enemy.x + enemy.facing * 58,
              y: enemy.y - 78,
              vx: enemy.facing * 235,
              vy: 0,
              life: 6.5
            };
            return;
          }
        } else if (!botIsKira) {
          if ((enemy.chokeCd || 0) <= 0 && (p1.choke || 0) <= 0 && dist <= 185 && heightDiff <= 95 && roll < 0.34) {
            enemy.chokeCd = 6.5;
            p1.choke = 2.2;
            p1.chokeActions = 0;
            if (window.EFFECTS) EFFECTS.addHitSpark(p1.x, p1.y - 95, '#38bdf8');
            return;
          }
          if ((enemy.unravelCd || 0) <= 0 && (enemy.unravel || 0) <= 0 && dist < 175 && heightDiff <= 95 && roll < 0.16) {
            enemy.unravel = 2.2;
            enemy.unravelCd = 5.0;
            if (window.EFFECTS) EFFECTS.addHitSpark(enemy.x, enemy.y - 60, '#38bdf8');
            return;
          }
        }
      }

      const botAttackReach = (es.active && es.mode === 1) ? 180 : 115;
      if (dist <= botAttackReach && heightDiff <= 95 && !controllingBubble) {
        if (roll < 0.22 && enemy.onGround) {
          enemy.blocking = true;
        } else {
          enemy.blocking = false;
          const isKick = roll > 0.7;
          const color = botIsKira ? '#ff70a6' : '#38bdf8';
          const sDir = enemy.facing * (-gDir);
          if (es.active && es.mode === 1) {
            es.anim = isKick ? 'kick' : 'punch';
            es.animDur = isKick ? 0.38 : 0.22;
            es.animTimer = es.animDur;
            const slX = isGravSide ? (enemy.x - gDir * (isKick ? 45 : 85)) : (enemy.x + enemy.facing * 110);
            const slY = isGravSide ? (enemy.y + sDir * 110) : (enemy.y - (isKick ? 45 : 85));
            if (window.EFFECTS) EFFECTS.addSlash(slX, slY, enemy.facing, color, isKick);
            this.hitPlayer(state, isKick ? 28 : 22, p1.x, isGravSide ? p1.y : (p1.y - 70), color, false);
          } else {
            if (state.canPerformBaseAttack && !state.canPerformBaseAttack(enemy)) return;
            const baseType = isKick ? 'kick' : 'punch';
            const baseCfg = (state.BASE_ATTACK_CONFIG && state.BASE_ATTACK_CONFIG[baseType]) || {
              animDur: isKick ? 0.40 : 0.28,
              cd: isKick ? 0.52 : 0.42
            };
            enemy.anim = baseType;
            enemy.animDur = baseCfg.animDur;
            enemy.animTimer = baseCfg.animDur;
            enemy.attackCd = baseCfg.cd;
            const slX = isGravSide ? (enemy.x - gDir * 70) : (enemy.x + enemy.facing * 65);
            const slY = isGravSide ? (enemy.y + sDir * 65) : (enemy.y - 70);
            if (window.EFFECTS) EFFECTS.addSlash(slX, slY, enemy.facing, '#ffffff', isKick);
            this.hitPlayer(state, isKick ? 18 : 13, p1.x, isGravSide ? p1.y : (p1.y - 65), '#ffffff', false);
          }
        }
      }
    }
  }
};
