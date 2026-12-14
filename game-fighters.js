window.GAME_FIGHTERS = {
  evolvePucciToCMoon(pucci) {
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
  },

  evolvePucciToMIH(pucci, W) {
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
    if (window.SOUND && SOUND.playMihAwaken) SOUND.playMihAwaken();
    if (window.EFFECTS) {
      EFFECTS.shake(10, 0.45);
      EFFECTS.addMenacing(pucci.x, pucci.y - 110, '#fde047');
    }
  },

  updatePucciEvolutionAndWorld(dt, W, H, helpers) {
    const q = G.pucciQuest;
    if (!q) return;

    const { p1, enemy } = G;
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
        this.evolvePucciToCMoon(pucci);
        helpers.maybeRebuildUI(true);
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
          this.evolvePucciToMIH(pucci, W);
          helpers.maybeRebuildUI(true);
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
              helpers.dealDamageToTarget(pucci, victim, obj.dmg, obj.x, obj.y, '#4ade80', true);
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
  },

  updateSingleFighter(f, opponent, dt, inputMap, isLocalP1, W, H, helpers) {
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
        if (anyBtn && !f.wsSleepHeldPrev) f.wsSleepClicks = (f.wsSleepClicks || 0) + 1;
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
            helpers.dealDamageToTarget(f, opponent, 19, opponent.x, opponent.y - 70, '#e2e8f0', false);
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
      if (f.cmoonFlyTimer <= 0) f.cmoonFlying = false;
    }

    if (isPucci && st === 3) {
      s.active = true;
      if ((f.mihAwakenTimer || 0) > 0) {
        f.mihAwakenTimer = Math.max(0, f.mihAwakenTimer - dt);
        f.vx = 0;
        f.vy = 0;
        f.y = G.groundY;
        f.onGround = true;
        f.unravel = Math.max(f.unravel, 0.15);
        if (opponent) f.facing = opponent.x >= f.x ? 1 : -1;
        if (isLocalP1) helpers.maybeRebuildUI(false);
        return;
      }

      if ((f.mihTime || 0) < 25) f.mihTime = Math.min(25, (f.mihTime || 0) + dt);
      if ((f.mihDashTimer || 0) > 0) {
        f.mihDashTimer -= dt;
        const pRatio = 1 - Math.max(0, f.mihDashTimer / 0.32);
        f.x = f.mihDashStartX + (f.mihDashTargetX - f.mihDashStartX) * pRatio;
        f.y = f.mihDashStartY + (f.mihDashTargetY - f.mihDashStartY) * pRatio;
        f.onGround = f.y >= G.groundY - 5;

        if (!f.mihDashHitDone && opponent && Math.hypot(opponent.x - f.x, (opponent.y - 60) - (f.y - 60)) < 75) {
          f.mihDashHitDone = true;
          const dashDmg = Math.min(270, 160 + Math.floor(Math.max(0, (f.mihTime || 14) - 14)) * 10);
          helpers.dealDamageToTarget(f, opponent, dashDmg, opponent.x, opponent.y - 65, '#fde047', true);
        }
      } else if ((f.mihTime || 0) >= 14) {
        const cornerPt = helpers.getCornerCoords(f.mihCorner || 0);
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
          helpers.interruptRemoteStand(f);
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
        helpers.detonateFighterBubble(f, opponent);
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
          if (left) f.facing = -1;
          else if (right) f.facing = 1;
          else if (opponent) f.facing = opponent.x >= f.x ? 1 : -1;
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

    if (isLocalP1) helpers.maybeRebuildUI(false);
  }
};
