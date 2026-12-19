window.GAME_FIGHTERS = {
  evolvePucciToCMoon(pucci) {
    pucci.pucciStage = 2;
    pucci.name = 'ENRICO PUCCI (C-MOON)';
    pucci.maxHp = 1500;
    pucci.hp = pucci.maxHp;
    pucci.ultReq = 20;
    pucci.hits = 0;
    pucci.stand.maxStamina = 10.0;
    pucci.stand.stamina = 10.0;
    pucci.stand.active = true;
    pucci.stand.mode = 1;
    pucci.stand.remoteActive = false;
    pucci.stand.remoteMode = '';
    pucci.stand.remoteTimer = 0;
    pucci.stand.remoteStunTimer = 0;
    G.mihFlashAlpha = 0.85;
    if (window.EFFECTS) EFFECTS.addExplosion(pucci.x, pucci.y - 70, '#4ade80', 140);
  },

  evolvePucciToMIH(pucci, W) {
    pucci.pucciStage = 3;
    pucci.name = 'ENRICO PUCCI (MADE IN HEAVEN)';
    pucci.maxHp = 1100;
    pucci.hp = pucci.maxHp;
    pucci.cmoonFlying = false;
    pucci.mihPerching = false;
    pucci.choke = 0;
    pucci.suspended = 0;
    pucci.wsSleepTimer = 0;
    pucci.cmoonSlamTimer = 0;
    pucci.cmoonInvertTimer = 0;
    pucci.kbVx = 0;
    pucci.vx = 0;
    pucci.vy = 0;
    pucci.unravel = 0;
    if (pucci.pickup && G.cancelFighterPickup) G.cancelFighterPickup(pucci);
    const other = pucci === G.p1 ? G.enemy : G.p1;
    if (other && G.interruptJolyneUlt) G.interruptJolyneUlt(other, pucci);
    pucci.stand.active = true;
    pucci.stand.mode = 1;
    pucci.mihAwakenTimer = 4.0;
    pucci.mihTime = 0;
    pucci.mihStepTimer = 0;
    pucci.mihDashCd = 0;
    pucci.mihDashTimer = 0;
    pucci.mihCorner = pucci.x < W * 0.5 ? 0 : 1;
    G.mihFlashAlpha = 1.0;
    if (G.rebuildUI) G.rebuildUI();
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
      const layout = G.getGravityLayout ? G.getGravityLayout(W, H) : {
        leftWallX: Math.max(56, Math.round(W * 0.18)),
        rightWallX: Math.min(W - 56, Math.round(W * 0.82))
      };
      const leftWallX = layout.leftWallX;
      const rightWallX = layout.rightWallX;

      for (let i = q.gravObjects.length - 1; i >= 0; i--) {
        const obj = q.gravObjects[i];
        obj.vx += (obj.accel || 0) * dt;
        obj.x += obj.vx * dt;
        obj.rot = (obj.rot || 0) + (obj.vr || 0) * dt;

        if (!obj.hitDone) {
          const hitHalfX = obj.type === 'car' ? 46 : 38;
          const hitHalfY = obj.type === 'car' ? 62 : 46;
          [p1, enemy].forEach((victim) => {
            if (obj.hitDone || !victim || victim.hp <= 0 || victim === pucci) return;
            const vCenterX = victim.x - (obj.dir || 1) * 52;
            const vCenterY = victim.y;
            if (Math.abs(vCenterX - obj.x) < hitHalfX && Math.abs(vCenterY - obj.y) < hitHalfY) {
              obj.hitDone = true;
              helpers.dealDamageToTarget(pucci, victim, obj.dmg, obj.x, obj.y, obj.type === 'car' ? '#f97316' : '#94a3b8', false);
              if (window.EFFECTS) {
                if (obj.type === 'car' && EFFECTS.addCarCrash) EFFECTS.addCarCrash(obj.x, obj.y, obj.dir || 1);
                else if (EFFECTS.addScrapCrash) EFFECTS.addScrapCrash(obj.x, obj.y, obj.dir || 1);
              }
            } else if (G.hitGiornoCreations && G.hitGiornoCreations(pucci, { x: obj.x, y: obj.y, rx: hitHalfX, ry: hitHalfY }, { dmg: obj.dmg, knockback: 260, heavy: true, originX: obj.x, singleHit: true })) {
              obj.hitDone = true;
            }
          });
        }
        if (obj.hitDone) {
          q.gravObjects.splice(i, 1);
          continue;
        }
        const hitLeft = obj.dir === -1 && obj.x <= leftWallX + 20;
        const hitRight = obj.dir === 1 && obj.x >= rightWallX - 20;
        if (hitLeft || hitRight || obj.x < -260 || obj.x > W + 260) {
          if (hitLeft || hitRight) {
            const hitX = obj.dir === -1 ? leftWallX : rightWallX;
            if (window.EFFECTS) {
              if (obj.type === 'car' && EFFECTS.addCarCrash) EFFECTS.addCarCrash(hitX, obj.y, obj.dir || 1);
              else if (EFFECTS.addScrapCrash) EFFECTS.addScrapCrash(hitX, obj.y, obj.dir || 1);
            }
          }
          q.gravObjects.splice(i, 1);
        }
      }
    }
  },

  resolveFighterBounds(f, W, H) {
    if (!f || f.dioOffscreen) return;
    const gDir = G.gravityDir || 0;
    const isPucci = f.charId === 'pucci';
    const st = f.pucciStage || 1;
    if (gDir !== 0 && !(isPucci && st === 3)) {
      const layout = G.getGravityLayout ? G.getGravityLayout(W, H) : {
        leftWallX: Math.max(56, Math.round(W * 0.18)),
        rightWallX: Math.min(W - 56, Math.round(W * 0.82)),
        minWallY: 76,
        maxWallY: G.groundY - 14
      };
      const clampedX = Math.max(layout.leftWallX, Math.min(layout.rightWallX, f.x));
      if (clampedX !== f.x) {
        f.x = clampedX;
        if ((f.vx || 0) * gDir > 0) f.vx = 0;
        if ((f.kbVx || 0) * gDir > 0) f.kbVx = 0;
      }
      f.y = Math.max(layout.minWallY, Math.min(layout.maxWallY, f.y));
    } else {
      f.x = Math.max(52, Math.min(W - 52, f.x));
      f.y = Math.max(110, Math.min(G.groundY, f.y));
    }
  },

  updateDioAbilities(f, opponent, dt, W, H, isLocalP1, helpers) {
    if (!f || f.charId !== 'dio') return;
    if (!f.dioSign && !f.dioRoadRoller && !f.dioBlood && f.dioOffscreen) {
      f.dioOffscreen = false;
    }
    const s = f.stand;
    const gravDir = G.gravityDir || 0;
    const isGravSide = gravDir !== 0 && !f.cmoonFlying;
    const layout = isGravSide ? (G.getGravityLayout ? G.getGravityLayout(W, H) : {
      leftWallX: Math.max(56, Math.round(W * 0.18)),
      rightWallX: Math.min(W - 56, Math.round(W * 0.82)),
      minWallY: 76,
      maxWallY: G.groundY - 14,
      midY: (76 + G.groundY - 14) * 0.5
    }) : null;
    const wallX = isGravSide ? (gravDir === -1 ? layout.leftWallX : layout.rightWallX) : 0;

    if ((f.dioSignCd || 0) > 0) f.dioSignCd = Math.max(0, f.dioSignCd - dt);
    if ((f.dioKickCd || 0) > 0) f.dioKickCd = Math.max(0, f.dioKickCd - dt);
    // Кулдаун Остановки Времени (18с) отсчитывается честно после завершения ОВ (и для игрока, и для бота)
    const dioInTsNow = Boolean(G.isTimeStoppedBy && G.isTimeStoppedBy(f));
    if (!dioInTsNow && (f.dioTsCd || 0) > 0) f.dioTsCd = Math.max(0, f.dioTsCd - dt);
    if ((f.dioKnifeJump || 0) > 0) f.dioKnifeJump = Math.max(0, f.dioKnifeJump - dt);
    if ((f.dioRecoilTimer || 0) > 0) f.dioRecoilTimer = Math.max(0, f.dioRecoilTimer - dt);

    // Плавная синхронизация позиции The World в локальных координатах модели (корректно при любой гравитации)
    if (s) {
      let targetWX = f.x + f.facing * (s.anim === 'punch' || s.anim === 'kick' ? 62 : 48);
      let targetWY = f.y - 12;
      if (f.dioBarrage) {
        const bWX = f.dioBarrage.standX !== undefined ? f.dioBarrage.standX : targetWX;
        const bWY = f.dioBarrage.standY !== undefined ? f.dioBarrage.standY : f.y;
        if (isGravSide) {
          const relX = (bWY - f.y) * (-gravDir);
          const relY = (bWX - f.x) * gravDir;
          targetWX = f.x + relX;
          targetWY = f.y + relY - 10;
        } else {
          targetWX = bWX;
          targetWY = bWY - 10;
        }
      }
      if (s.worldX === undefined) s.worldX = targetWX;
      if (s.worldY === undefined) s.worldY = targetWY;
      if (Math.hypot(targetWX - s.worldX, targetWY - s.worldY) > 360) {
        s.worldX = targetWX;
        s.worldY = targetWY;
      } else {
        const followRate = Math.min(1, dt * (f.dioBarrage ? 18 : 13));
        s.worldX += (targetWX - s.worldX) * followRate;
        s.worldY += (targetWY - s.worldY) * followRate;
      }
    }

    // 1. Знак (подготовка -> рывок за край -> 1.15с ожидания -> динамичный прыжок с вращением -> удар 220 HP)
    if (f.dioSign) {
      const sg = f.dioSign;
      sg.timer -= dt;
      if (isGravSide) {
        const edgeY = sg.edge === -1
          ? (gravDir === 1 ? layout.maxWallY + 70 : layout.minWallY - 70)
          : (gravDir === 1 ? layout.minWallY - 70 : layout.maxWallY + 70);
        if (sg.phase === 'prep') {
          f.vx = 0;
          f.x = wallX;
          f.onGround = true;
          f.facing = sg.edge;
          if (sg.timer <= 0) {
            sg.phase = 'runout';
            sg.timer = 0.34;
            sg.startY = f.y;
          }
        } else if (sg.phase === 'runout') {
          const tProg = Math.min(1, 1 - Math.max(0, sg.timer / 0.34));
          const ease = tProg * tProg;
          const sy0 = sg.startY !== undefined ? sg.startY : f.y;
          f.x = wallX;
          f.y = sy0 + (edgeY - sy0) * ease;
          f.onGround = true;
          f.facing = sg.edge;
          f.walkCycle += dt * 18;
          if (sg.timer <= 0) {
            f.dioOffscreen = true;
            sg.phase = 'wait';
            sg.timer = 1.15;
          }
        } else if (sg.phase === 'wait') {
          f.dioOffscreen = true;
          f.vx = 0;
          if (sg.timer <= 0) {
            f.dioOffscreen = false;
            sg.phase = 'leap';
            sg.timer = 0.56;
            sg.leapStartY = sg.edge === -1
              ? (gravDir === 1 ? layout.maxWallY + 35 : layout.minWallY - 35)
              : (gravDir === 1 ? layout.minWallY - 35 : layout.maxWallY + 35);
            sg.targetY = opponent ? Math.max(layout.minWallY + 24, Math.min(layout.maxWallY - 24, opponent.y)) : layout.midY;
            sg.spin = 0;
            f.x = wallX;
            f.y = sg.leapStartY;
            f.onGround = false;
            f.facing = ((sg.targetY - sg.leapStartY) * (-gravDir)) >= 0 ? 1 : -1;
          }
        } else if (sg.phase === 'leap') {
          const u = Math.min(1, 1 - Math.max(0, sg.timer / 0.56));
          const sDir = f.facing * (-gravDir);
          const lStartY = sg.leapStartY !== undefined ? sg.leapStartY : f.y;
          const lTargetY = sg.targetY !== undefined ? sg.targetY : layout.midY;
          const landY = Math.max(layout.minWallY + 20, Math.min(layout.maxWallY - 20, lTargetY - sDir * 36));
          f.y = lStartY + (landY - lStartY) * u;
          f.x = wallX - gravDir * Math.sin(u * Math.PI) * 225;
          sg.spin = u * Math.PI * 2;
          f.onGround = false;
          if (sg.timer <= 0) {
            sg.phase = 'strike';
            sg.timer = 0.11;
            sg.spin = 0;
            f.x = wallX;
            f.y = landY;
            f.vx = 0;
            f.vy = 0;
            f.onGround = true;
            f.dioRecoilTimer = 0.24;
            if (window.EFFECTS) EFFECTS.addSlash(f.x - gravDir * 72, f.y + sDir * 48, f.facing, '#facc15', false);
          }
        } else if (sg.phase === 'strike') {
          f.x = wallX;
          f.onGround = true;
          if (!sg.hitDone && opponent && opponent.hp > 0) {
            const sDir = f.facing * (-gravDir);
            const strikeY = f.y + sDir * 42;
            if (G.hitGiornoCreations) {
              G.hitGiornoCreations(f, { x: f.x - gravDir * 55, y: strikeY, rx: 75, ry: 76 }, { dmg: 220, knockback: 280, heavy: true, originX: f.x, singleHit: true });
            }
            if (Math.abs(opponent.y - strikeY) < 76 && Math.abs(opponent.x - f.x) < 72) {
              sg.hitDone = true;
              helpers.dealDamageToTarget(f, opponent, 220, opponent.x - gravDir * 68, opponent.y, '#facc15', true);
              opponent.dioSignHitStun = 0.45;
              opponent.kbVx = -gravDir * 280;
              if (window.EFFECTS) EFFECTS.shake(10, 0.26);
            }
          }
          if (sg.timer <= 0) {
            sg.phase = 'recover';
            sg.timer = 0.26;
          }
        } else if (sg.phase === 'recover') {
          f.x = wallX;
          f.y = Math.max(layout.minWallY, Math.min(layout.maxWallY, f.y));
          f.onGround = true;
          if (sg.timer <= 0) {
            f.dioSign = null;
            f.dioOffscreen = false;
            if (isLocalP1) helpers.maybeRebuildUI(true);
          }
        }
      } else {
        if (sg.phase === 'prep') {
          f.vx = 0;
          f.y = G.groundY;
          f.onGround = true;
          f.facing = sg.edge;
          if (sg.timer <= 0) {
            sg.phase = 'runout';
            sg.timer = 0.34;
            sg.startX = f.x;
          }
        } else if (sg.phase === 'runout') {
          const edgeX = sg.edge === -1 ? -70 : W + 70;
          const tProg = Math.min(1, 1 - Math.max(0, sg.timer / 0.34));
          const ease = tProg * tProg;
          f.x = sg.startX + (edgeX - sg.startX) * ease;
          f.y = G.groundY;
          f.onGround = true;
          f.facing = sg.edge;
          f.walkCycle += dt * 18;
          if (sg.timer <= 0) {
            f.dioOffscreen = true;
            sg.phase = 'wait';
            sg.timer = 1.15;
          }
        } else if (sg.phase === 'wait') {
          f.dioOffscreen = true;
          f.vx = 0;
          if (sg.timer <= 0) {
            f.dioOffscreen = false;
            sg.phase = 'leap';
            sg.timer = 0.56;
            sg.leapStartX = sg.edge === -1 ? -35 : W + 35;
            sg.targetX = opponent ? Math.max(70, Math.min(W - 70, opponent.x)) : Math.round(W * 0.5);
            sg.spin = 0;
            f.x = sg.leapStartX;
            f.y = G.groundY;
            f.onGround = false;
            f.facing = sg.targetX >= sg.leapStartX ? 1 : -1;
          }
        } else if (sg.phase === 'leap') {
          const u = Math.min(1, 1 - Math.max(0, sg.timer / 0.56));
          const landX = Math.max(58, Math.min(W - 58, sg.targetX - f.facing * 36));
          f.x = sg.leapStartX + (landX - sg.leapStartX) * u;
          f.y = G.groundY - Math.sin(u * Math.PI) * 225;
          sg.spin = u * Math.PI * 2; // динамичное вращение тела в прыжке
          f.onGround = false;
          if (sg.timer <= 0) {
            sg.phase = 'strike';
            sg.timer = 0.11; // Короткое окно попадания, чтобы противник мог увернуться
            sg.spin = 0;
            f.x = landX;
            f.y = G.groundY;
            f.vy = 0;
            f.onGround = true;
            f.dioRecoilTimer = 0.24;
            if (window.EFFECTS) EFFECTS.addSlash(f.x + f.facing * 48, f.y - 72, f.facing, '#facc15', false);
          }
        } else if (sg.phase === 'strike') {
          f.y = G.groundY;
          f.onGround = true;
          if (!sg.hitDone && opponent && opponent.hp > 0) {
            const strikeX = f.x + f.facing * 42;
            if (G.hitGiornoCreations) {
              G.hitGiornoCreations(f, { x: strikeX, y: f.y - 68, rx: 76, ry: 76 }, { dmg: 220, knockback: 340, heavy: true, originX: f.x, singleHit: true });
            }
            if (Math.abs(opponent.x - strikeX) < 76 && Math.abs(opponent.y - f.y) < 72) {
              sg.hitDone = true;
              helpers.dealDamageToTarget(f, opponent, 220, opponent.x, opponent.y - 68, '#facc15', true);
              opponent.dioSignHitStun = 0.45;
              opponent.kbVx = f.facing * 340;
              if (window.EFFECTS) EFFECTS.shake(10, 0.26);
            }
          }
          if (sg.timer <= 0) {
            sg.phase = 'recover';
            sg.timer = 0.26;
          }
        } else if (sg.phase === 'recover') {
          f.x = Math.max(52, Math.min(W - 52, f.x));
          f.y = G.groundY;
          f.onGround = true;
          if (sg.timer <= 0) {
            f.dioSign = null;
            f.dioOffscreen = false;
            if (isLocalP1) helpers.maybeRebuildUI(true);
          }
        }
      }
    }

    // 2. Шквал ударов в Остановке Времени: поза WRYYYY + смех + 12 разных ударов The World по 15 урона (макс. 180)
    if (f.dioBarrage) {
      const br = f.dioBarrage;
      br.timer -= dt;
      br.tick -= dt;
      if ((br.strikePulse || 0) > 0) br.strikePulse = Math.max(0, br.strikePulse - dt * 6.5);
      s.active = true;
      s.mode = 1;
      s.anim = 'punch';
      s.animDur = 0.16;
      s.animTimer = 0.16;
      if (opponent) {
        const fDir = isGravSide
          ? ((opponent.y - f.y) * (-gravDir) >= 0 ? 1 : -1)
          : (opponent.x >= f.x ? 1 : -1);
        f.facing = fDir;
        br.facing = fDir;
        const sDirB = fDir * (-gravDir);
        br.standX = isGravSide ? opponent.x : (opponent.x - fDir * 54);
        br.standY = isGravSide ? (opponent.y - sDirB * 54) : opponent.y;
      }
      if (br.tick <= 0 && br.hitsLeft > 0) {
        br.tick = 0.16;
        br.hitsLeft -= 1;
        br.hitsDone += 1;
        br.strikeStyle = (br.hitsDone - 1) % 6;
        br.strikePulse = 1.0;
        if (opponent && opponent.hp > 0) {
          // У каждого из 12 ударов своя высота, точка удара и тип вспышки
          const yOffsets = [-94, -56, -82, -44, -98, -68];
          const xOffsets = [8, -6, 12, -10, 4, 14];
          const stIdx = br.strikeStyle;
          const isFinal = br.hitsLeft === 0;
          const col = isFinal ? '#facc15' : (stIdx % 2 === 0 ? '#fde047' : '#fef08a');
          if (isGravSide) {
            const sDirB = br.facing * (-gravDir);
            const hx = opponent.x + (-gravDir) * (-yOffsets[stIdx]);
            const hy = opponent.y + xOffsets[stIdx] * sDirB;
            if (window.EFFECTS) {
              EFFECTS.addSlash(br.standX + (-gravDir) * (-yOffsets[stIdx]), br.standY + sDirB * 36, br.facing, col, stIdx === 3 || isFinal);
            }
            helpers.dealDamageToTarget(f, opponent, 15, hx, hy, col, isFinal);
          } else {
            const hy = opponent.y + yOffsets[stIdx];
            const hx = opponent.x + xOffsets[stIdx] * br.facing;
            if (window.EFFECTS) {
              EFFECTS.addSlash(br.standX + br.facing * 36, hy, br.facing, col, stIdx === 3 || isFinal);
            }
            helpers.dealDamageToTarget(f, opponent, 15, hx, hy, col, isFinal);
          }
          opponent.dioSignHitStun = isFinal ? 0.30 : 0.14;
        }
      }
      if (br.hitsLeft <= 0 || br.timer <= 0) {
        f.dioBarrage = null;
        if (isLocalP1) helpers.maybeRebuildUI(true);
      }
    }

    // 3. Обычная ульта: ROAD ROLLER (40 попаданий, 25 нажатий за 6с, каток НЕ РАЗРУШАЕТСЯ!)
    if (f.dioRoadRoller) {
      const rr = f.dioRoadRoller;
      rr.timer -= dt;
      if ((rr.vibe || 0) > 0) rr.vibe = Math.max(0, rr.vibe - dt * 5);

      if (rr.phase === 'ts_start') {
        f.vx = 0;
        if (rr.timer <= 0) {
          rr.phase = 'runout';
          rr.timer = 0.45;
          rr.startX = f.x;
          rr.startY = f.y;
        }
      } else if (rr.phase === 'runout') {
        const u = Math.min(1, 1 - Math.max(0, rr.timer / 0.45));
        if (isGravSide) {
          const edgeY = rr.edge === -1
            ? (gravDir === 1 ? layout.maxWallY + 75 : layout.minWallY - 75)
            : (gravDir === 1 ? layout.minWallY - 75 : layout.maxWallY + 75);
          const sy0 = rr.startY !== undefined ? rr.startY : f.y;
          f.x = wallX;
          f.y = sy0 + (edgeY - sy0) * (u * u);
        } else {
          const edgeX = rr.edge === -1 ? -75 : W + 75;
          f.x = (rr.startX !== undefined ? rr.startX : f.x) + (edgeX - (rr.startX !== undefined ? rr.startX : f.x)) * (u * u);
        }
        f.facing = rr.edge;
        f.walkCycle += dt * 18;
        if (rr.timer <= 0) {
          f.dioOffscreen = true;
          rr.phase = 'drop';
          rr.timer = 0.85;
          if (isGravSide) {
            rr.y = opponent ? Math.max(layout.minWallY + 60, Math.min(layout.maxWallY - 60, opponent.y)) : layout.midY;
            rr.x = wallX - gravDir * 440;
            rr.facing = opponent && ((opponent.y - layout.midY) * (-gravDir) < 0) ? -1 : 1;
          } else {
            rr.x = opponent ? Math.max(120, Math.min(W - 120, opponent.x)) : Math.round(W * 0.5);
            rr.y = -165;
            rr.facing = opponent && opponent.x < W * 0.5 ? -1 : 1;
          }
          f.facing = rr.facing;
        }
      } else if (rr.phase === 'drop') {
        f.dioOffscreen = false;
        const u = Math.min(1, 1 - Math.max(0, rr.timer / 0.85));
        const ease = 1 - Math.pow(1 - u, 2.2);
        if (isGravSide) {
          const startAltX = wallX - gravDir * 440;
          const hoverAltX = wallX - gravDir * 210;
          rr.x = startAltX + (hoverAltX - startAltX) * ease;
          f.x = rr.x - gravDir * 76;
          f.y = rr.y;
          f.onGround = false;
          if (rr.timer <= 0) {
            rr.phase = 'hover';
            rr.timer = 0.75;
            rr.x = hoverAltX;
            f.x = rr.x - gravDir * 76;
            if (window.EFFECTS) EFFECTS.addMenacing(rr.x - gravDir * 125, rr.y, '#facc15');
          }
        } else {
          const hoverY = G.groundY - 210;
          rr.y = -165 + (hoverY - (-165)) * ease;
          f.x = rr.x;
          f.y = rr.y - 76;
          f.onGround = false;
          if (rr.timer <= 0) {
            rr.phase = 'hover';
            rr.timer = 0.75; // Увеличенная подготовка в воздухе для читаемости
            rr.y = hoverY;
            f.y = rr.y - 76;
            if (window.EFFECTS) EFFECTS.addMenacing(rr.x, rr.y - 125, '#facc15');
          }
        }
      } else if (rr.phase === 'hover') {
        if (isGravSide) {
          f.x = rr.x - gravDir * 76;
          f.y = rr.y;
        } else {
          f.x = rr.x;
          f.y = rr.y - 76;
        }
        if (rr.timer <= 0) {
          rr.phase = 'resume';
          rr.timer = 0.40;
          if (G.endTimeStop) G.endTimeStop(true);
        }
      } else if (rr.phase === 'resume') {
        const u = Math.min(1, 1 - Math.max(0, rr.timer / 0.40));
        if (isGravSide) {
          const hoverAltX = wallX - gravDir * 210;
          const crushAltX = wallX - gravDir * 56;
          rr.x = hoverAltX + (crushAltX - hoverAltX) * (u * u);
          f.x = rr.x - gravDir * 76;
          f.y = rr.y;
          if (rr.timer <= 0) {
            rr.phase = 'crush';
            rr.timer = 6.0;
            rr.hitTick = 0;
            rr.x = crushAltX;
            rr.crushProgress = 0;
            rr.bloodPool = 0.08;
            rr.vibe = 1.0;
            f.x = rr.x - gravDir * 76;
            if (opponent) {
              opponent.x = wallX;
              opponent.y = rr.y;
              opponent.onGround = true;
              opponent.roadRollerTrapped = 6.0;
              opponent.roadRollerClicks = 0;
              opponent.roadRollerReq = 25;
            }
            if (window.EFFECTS) EFFECTS.shake(10, 0.30);
            if (isLocalP1) helpers.maybeRebuildUI(true);
          }
        } else {
          const hoverY = G.groundY - 210;
          const crushTopY = G.groundY - 56;
          rr.y = hoverY + (crushTopY - hoverY) * (u * u);
          f.x = rr.x;
          f.y = rr.y - 76;
          if (rr.timer <= 0) {
            rr.phase = 'crush';
            rr.timer = 6.0;
            rr.hitTick = 0;
            rr.y = crushTopY;
            rr.crushProgress = 0;
            rr.bloodPool = 0.08;
            rr.vibe = 1.0;
            f.y = rr.y - 76;
            if (opponent) {
              opponent.x = rr.x;
              opponent.y = G.groundY;
              opponent.onGround = true;
              opponent.roadRollerTrapped = 6.0;
              opponent.roadRollerClicks = 0;
              opponent.roadRollerReq = 25;
            }
            if (window.EFFECTS) {
              EFFECTS.shake(10, 0.30);
              if (EFFECTS.addGroundImpactDust) EFFECTS.addGroundImpactDust(rr.x, G.groundY, 1.2);
            }
            if (isLocalP1) helpers.maybeRebuildUI(true);
          }
        }
      } else if (rr.phase === 'crush') {
        const clicks = opponent ? (opponent.roadRollerClicks || 0) : 0;
        const req = opponent ? (opponent.roadRollerReq || 25) : 25;
        const progress = Math.max(0, Math.min(1, 1 - rr.timer / 6.0));
        const pushBack = (clicks / req) * 24;
        rr.crushProgress = progress;
        if (isGravSide) {
          rr.x = (wallX - gravDir * 56) + gravDir * (progress * 54 - pushBack);
          rr.bloodPool = Math.min(0.92, 0.08 + progress * 0.84 * (1 - (clicks / req) * 0.35));
          f.x = rr.x - gravDir * 76;
          f.y = rr.y;
          f.onGround = false;
          if (opponent) {
            opponent.x = wallX;
            opponent.y = rr.y;
            opponent.roadRollerTrapped = Math.max(0, rr.timer);
          }
        } else {
          // Плавное давление вниз и постепенное расширение стилизованной лужи крови под катком
          rr.y = (G.groundY - 56) + progress * 54 - pushBack;
          rr.bloodPool = Math.min(0.92, 0.08 + progress * 0.84 * (1 - (clicks / req) * 0.35));
          f.x = rr.x;
          f.y = rr.y - 76;
          f.onGround = false;
          if (opponent) {
            opponent.x = rr.x;
            opponent.y = G.groundY;
            opponent.roadRollerTrapped = Math.max(0, rr.timer);
          }
        }

        rr.hitTick = (rr.hitTick || 0) - dt;
        if (rr.hitTick <= 0) {
          rr.hitTick = 0.22;
          rr.vibe = 1.0;
          if (window.EFFECTS) {
            EFFECTS.addHitSpark(
              isGravSide ? (rr.x - gravDir * 76) : (rr.x + (Math.random() - 0.5) * 44),
              isGravSide ? (rr.y + (Math.random() - 0.5) * 44) : (rr.y - 76),
              '#facc15'
            );
            if (!isGravSide && EFFECTS.addGroundImpactDust) EFFECTS.addGroundImpactDust(rr.x, G.groundY, 0.7);
          }
        }

        if (opponent && clicks >= req) {
          // Противник успел нажать 25 раз за 6 секунд — спасён! Каток НЕ разрушается, плавно откатывается и исчезает целым
          if (!isGravSide && window.EFFECTS && EFFECTS.addGroundImpactDust) {
            EFFECTS.addGroundImpactDust(rr.x, G.groundY, 1.0);
          }
          G.dioRoadRollerRemnant = {
            x: isGravSide ? (wallX - gravDir * 12) : rr.x,
            y: isGravSide ? rr.y : Math.min(G.groundY - 12, rr.y - 10),
            facing: rr.facing,
            bloodPool: rr.bloodPool * 0.45,
            alpha: 1.0,
            fadeOut: true,
            timer: 1.4,
            maxTimer: 1.4,
            intact: true
          };
          opponent.roadRollerTrapped = 0;
          opponent.roadRollerClicks = 0;
          opponent.kbVx = isGravSide ? (-gravDir * 260) : (rr.facing * 310);
          f.dioRoadRoller = null;
          f.dioOffscreen = false;
          if (isGravSide) {
            f.x = wallX;
            f.y = Math.max(layout.minWallY, Math.min(layout.maxWallY, rr.y - (rr.facing * (-gravDir)) * 95));
            f.vx = 0;
            f.onGround = true;
          } else {
            f.y = G.groundY;
            f.vy = 0;
            f.onGround = true;
            f.x = Math.max(52, Math.min(W - 52, rr.x - rr.facing * 95));
          }
          if (isLocalP1) helpers.maybeRebuildUI(true);
        } else if (rr.timer <= 0) {
          // Не успел — каток полностью продавливает противника, остаётся ЦЕЛЫМ с лужей крови под ним!
          if (window.EFFECTS) {
            EFFECTS.shake(12, 0.35);
            if (!isGravSide && EFFECTS.addGroundImpactDust) EFFECTS.addGroundImpactDust(rr.x, G.groundY, 1.6);
          }
          G.dioRoadRollerRemnant = {
            x: isGravSide ? wallX : rr.x,
            y: isGravSide ? rr.y : G.groundY,
            facing: rr.facing,
            bloodPool: 1.0,
            alpha: 1.0,
            fadeOut: false,
            timer: 99,
            maxTimer: 99,
            intact: true
          };
          if (opponent) {
            opponent.hp = 0;
            opponent.flash = 0.25;
            opponent.roadRollerTrapped = 0;
            opponent.roadRollerClicks = 0;
          }
          f.dioRoadRoller = null;
          f.dioOffscreen = false;
          if (isGravSide) {
            f.x = wallX;
            f.y = Math.max(layout.minWallY, Math.min(layout.maxWallY, rr.y - (rr.facing * (-gravDir)) * 105));
            f.vx = 0;
            f.onGround = true;
          } else {
            f.y = G.groundY;
            f.vy = 0;
            f.onGround = true;
            f.x = Math.max(52, Math.min(W - 52, rr.x - rr.facing * 105));
          }
          if (isLocalP1) helpers.maybeRebuildUI(true);
        }
      }
    }

    // 4. Альтернативная ульта: Поглощение крови Джозефа (< 15% HP, +45% HP постепенно, ОВ -> 6с, 1 раз за бой)
    if (f.dioBlood) {
      const bl = f.dioBlood;
      bl.timer -= dt;
      // Кинематографичный лёгкий зум камеры во время сцены с Джозефом
      const targetZoom = (bl.phase === 'hold_joseph' || bl.phase === 'drain' || bl.phase === 'kick_body') ? 0.14 : (bl.phase === 'rewind' ? 0.08 : 0.04);
      G.dioCamZoom = (G.dioCamZoom || 0) + (targetZoom - (G.dioCamZoom || 0)) * Math.min(1, dt * 6);

      if (bl.phase === 'ts_start') {
        f.vx = 0;
        if (bl.timer <= 0) {
          bl.phase = 'runout';
          bl.timer = 0.42;
          bl.startX = f.x;
          bl.startY = f.y;
        }
      } else if (bl.phase === 'runout') {
        const u = Math.min(1, 1 - Math.max(0, bl.timer / 0.42));
        if (isGravSide) {
          const edgeY = bl.edge === -1
            ? (gravDir === 1 ? layout.maxWallY + 75 : layout.minWallY - 75)
            : (gravDir === 1 ? layout.minWallY - 75 : layout.maxWallY + 75);
          const sy0 = bl.startY !== undefined ? bl.startY : f.y;
          f.x = wallX;
          f.y = sy0 + (edgeY - sy0) * (u * u);
        } else {
          const edgeX = bl.edge === -1 ? -75 : W + 75;
          f.x = (bl.startX !== undefined ? bl.startX : f.x) + (edgeX - (bl.startX !== undefined ? bl.startX : f.x)) * (u * u);
          f.y = G.groundY;
        }
        f.facing = bl.edge;
        f.walkCycle += dt * 16;
        if (bl.timer <= 0) {
          f.dioOffscreen = true;
          bl.phase = 'return_joseph';
          bl.timer = 0.55;
          bl.fromX = bl.edge === -1 ? -55 : W + 55;
          bl.fromY = isGravSide
            ? (bl.edge === -1 ? (gravDir === 1 ? layout.maxWallY + 55 : layout.minWallY - 55) : (gravDir === 1 ? layout.minWallY - 55 : layout.maxWallY + 55))
            : G.groundY;
        }
      } else if (bl.phase === 'return_joseph') {
        f.dioOffscreen = false;
        const u = Math.min(1, 1 - Math.max(0, bl.timer / 0.55));
        const ease = 1 - Math.pow(1 - u, 2);
        if (isGravSide) {
          const retY = bl.returnY !== undefined ? Math.max(layout.minWallY + 40, Math.min(layout.maxWallY - 40, bl.returnY)) : layout.midY;
          const fromY = bl.fromY !== undefined ? bl.fromY : retY;
          f.x = wallX;
          f.y = fromY + (retY - fromY) * ease;
          f.facing = ((retY - fromY) * (-gravDir)) >= 0 ? 1 : -1;
        } else {
          f.x = bl.fromX + (bl.returnX - bl.fromX) * ease;
          f.y = G.groundY;
          f.facing = bl.returnX >= bl.fromX ? 1 : -1;
        }
        f.walkCycle += dt * 12;
        if (bl.timer <= 0) {
          bl.phase = 'hold_joseph';
          bl.timer = 0.45;
          if (opponent) {
            f.facing = isGravSide
              ? ((opponent.y - f.y) * (-gravDir) >= 0 ? 1 : -1)
              : (opponent.x >= f.x ? 1 : -1);
          }
        }
      } else if (bl.phase === 'hold_joseph') {
        f.vx = 0;
        if (isGravSide) f.x = wallX;
        if (bl.timer <= 0) {
          bl.phase = 'drain';
          bl.timer = 1.60;
          bl.elapsed = 0;
          if (window.SOUND && SOUND.updateBloodDrainLoop) SOUND.updateBloodDrainLoop(true);
          if (window.EFFECTS) EFFECTS.addMenacing(isGravSide ? (f.x - gravDir * 125) : f.x, isGravSide ? f.y : (f.y - 125), '#dc2626');
        }
      } else if (bl.phase === 'drain') {
        if (window.SOUND && SOUND.updateBloodDrainLoop) SOUND.updateBloodDrainLoop(f.hp > 0);
        bl.elapsed = (bl.elapsed || 0) + dt;
        const drainRatio = Math.min(1, bl.elapsed / 1.60);
        bl.morphRatio = drainRatio;
        f.vx = 0;
        if (isGravSide) f.x = wallX;

        // Постепенное восстановление 45% максимального здоровья в процессе поглощения крови
        const targetHealed = Math.round((bl.healTotal || Math.round(f.maxHp * 0.45)) * drainRatio);
        const deltaHeal = targetHealed - (bl.healedSoFar || 0);
        if (deltaHeal > 0) {
          f.hp = Math.min(f.maxHp, f.hp + deltaHeal);
          bl.healedSoFar = targetHealed;
        }

        if (bl.timer <= 0) {
          // Завершение трансформации High DIO: добиваем остаток +45% HP, ОВ снова 5с, снятие всех дебаффов
          if (!bl.transformed) {
            bl.transformed = true;
            bl.morphRatio = 1;
            const remHeal = (bl.healTotal || Math.round(f.maxHp * 0.45)) - (bl.healedSoFar || 0);
            if (remHeal > 0) {
              f.hp = Math.min(f.maxHp, f.hp + remHeal);
              bl.healedSoFar = bl.healTotal;
            }
            f.dioHighForm = true;
            f.name = 'HIGH DIO';
            f.dioTsUses = 0;
            f.dioTsPenalty = 0;
            f.dioTsCd = 0;
            if (window.EFFECTS) EFFECTS.addExplosion(isGravSide ? (f.x - gravDir * 75) : f.x, isGravSide ? f.y : (f.y - 75), '#facc15', 145);
          }
          // После завершения трансформации Дио швыряет тело Джозефа ногой
          if (window.SOUND && SOUND.updateBloodDrainLoop) SOUND.updateBloodDrainLoop(false);
          bl.phase = 'kick_body';
          bl.timer = 0.55;
          f.anim = 'dioPowerKick';
          f.animDur = 0.34;
          f.animTimer = 0.34;
          const sDirJ = f.facing * (-gravDir);
          G.dioJosephBody = {
            x: isGravSide ? (f.x - gravDir * 78) : (f.x + f.facing * 36),
            y: isGravSide ? (f.y + sDirJ * 36) : (f.y - 78),
            vx: isGravSide ? (-gravDir * 250) : (f.facing * 560),
            vy: isGravSide ? (sDirJ * 560) : -250,
            rot: 0,
            vr: f.facing * 8.5,
            timer: 0.95
          };
          if (window.EFFECTS) EFFECTS.addSlash(isGravSide ? (f.x - gravDir * 68) : (f.x + f.facing * 65), isGravSide ? (f.y + sDirJ * 65) : (f.y - 68), f.facing, '#fde047', true);
        }
      } else if (bl.phase === 'kick_body') {
        f.vx = 0;
        if (bl.timer <= 0) {
          // Время начинает идти вспять
          bl.phase = 'rewind';
          bl.timer = 0.80;
          if (G.timeStop) G.timeStop.rewindTimer = 0.80;
        }
      } else if (bl.phase === 'rewind') {
        f.vx = 0;
        if (bl.timer <= 0) {
          if (G.endTimeStop) G.endTimeStop(true);
          f.dioBlood = null;
          f.dioOffscreen = false;
          G.dioCamZoom = 0;
          if (isLocalP1) helpers.maybeRebuildUI(true);
        }
      }
    } else if ((G.dioCamZoom || 0) > 0.001) {
      G.dioCamZoom = Math.max(0, (G.dioCamZoom || 0) - dt * 0.45);
    }
  },

  updateGiornoAbilities(f, opponent, dt, W, H, isLocalP1, helpers) {
    const gravDir = G.gravityDir || 0;
    const isGravSide = gravDir !== 0 && !(opponent && opponent.charId === 'pucci' && (opponent.pucciStage || 1) === 3 && false);
    const layout = gravDir !== 0 && G.getGravityLayout ? G.getGravityLayout(W, H) : null;

    if (f.giornoTree) {
      const tr = f.giornoTree;
      tr.growth = Math.min(1, (tr.growth || 0.2) + dt * 5.2);
      if ((tr._hitCd || 0) > 0) tr._hitCd = Math.max(0, tr._hitCd - dt);
      tr.timer -= dt;
      if (tr.seated) {
        if (tr.gravDir && tr.gravDir !== 0 && layout) {
          tr.wallX = tr.gravDir === -1 ? layout.leftWallX : layout.rightWallX;
          f.x = tr.wallX - tr.gravDir * (tr.height * tr.growth);
          f.y = tr.y;
        } else {
          f.x = tr.x;
          f.y = (tr.baseY || G.groundY) - tr.height * tr.growth;
        }
        f.vx = 0;
        f.vy = 0;
        f.onGround = false;
      }
      if (tr.timer <= 0 || tr.hp <= 0 || f.hp <= 0) {
        if (G.destroyGiornoTree) G.destroyGiornoTree(f);
        else f.giornoTree = null;
      }
    }

    if (f.giornoSnakeCast) {
      const sc = f.giornoSnakeCast;
      if (f.hp <= 0 || (!sc.spawned && (!f.stand || !f.stand.active)) || (f.choke || 0) > 0 || (f.suspended || 0) > 0 || (f.wsSleepTimer || 0) > 0) {
        f.giornoSnakeCast = null;
        if (f.anim === 'snakeCast' || f.anim === 'snakePlace') {
          f.anim = 'idle';
          f.animTimer = 0;
        }
        if (isLocalP1) helpers.maybeRebuildUI(true);
      } else {
        sc.timer -= dt;
        const tgt = sc.target || opponent;
        if (tgt && tgt.hp > 0) {
          if (gravDir !== 0) {
            f.facing = (tgt.y - f.y) * (-gravDir) >= 0 ? 1 : -1;
          } else {
            f.facing = tgt.x >= f.x ? 1 : -1;
          }
          const curRelDist = gravDir !== 0 ? Math.abs(tgt.y - f.y) : Math.abs(tgt.x - f.x);
          sc.relOffset = Math.max(46, Math.min(135, curRelDist - 22));
        } else {
          sc.relOffset = 68;
        }
        if (sc.phase === 'rip' && sc.timer <= 0) {
          sc.phase = 'place';
          sc.timer = 0.34;
          f.anim = 'snakePlace';
          f.animDur = 0.34;
          f.animTimer = 0.34;
          if (window.EFFECTS && tgt) {
            const ripX = gravDir !== 0 ? (tgt.x - gravDir * 56) : tgt.x;
            const ripY = gravDir !== 0 ? tgt.y : (tgt.y - 68);
            EFFECTS.addHitSpark(ripX, ripY, '#a7f3d0');
          }
        } else if (sc.phase === 'place') {
          if (!sc.spawned && sc.timer <= 0.10) {
            sc.spawned = true;
            const wallX = gravDir !== 0 && layout ? (gravDir === -1 ? layout.leftWallX : layout.rightWallX) : 0;
            const spawnX = gravDir !== 0 ? (wallX - gravDir * 4) : Math.max(44, Math.min(W - 44, f.x + f.facing * 42));
            const spawnY = gravDir !== 0 && layout ? Math.max(layout.minWallY + 12, Math.min(layout.maxWallY - 12, f.y + f.facing * (-gravDir) * 42)) : (G.groundY - 4);
            const clothCol = (tgt && tgt.charId === 'dio') ? '#facc15' : ((tgt && tgt.charId === 'pucci') ? '#4c1d95' : ((tgt && tgt.charId === 'kira') ? '#7c3aed' : '#0ea5e9'));
            if (window.EFFECTS) EFFECTS.addHitSpark(spawnX, gravDir !== 0 ? spawnY : (spawnY - 10), '#22c55e');
            if (window.SOUND && SOUND.playGiornoLifeCreate) SOUND.playGiornoLifeCreate();
            if (!G.giornoSnakes) G.giornoSnakes = [];
            G.giornoSnakes.push({
              owner: f,
              target: tgt,
              phase: 'cloth',
              clothTimer: 3.0,
              morphDur: 0.85,
              x: spawnX,
              y: spawnY,
              vx: f.facing * 175,
              vy: 0,
              life: 10.5,
              phaseSeed: Math.random() * 10,
              clothColor: clothCol
            });
          }
          if (sc.timer <= 0) {
            f.giornoSnakeCast = null;
            if (isLocalP1) helpers.maybeRebuildUI(true);
          }
        }
      }
    }

    if (f.giornoUlt) {
      const ult = f.giornoUlt;
      const tgt = ult.target || opponent;
      const s = f.stand;
      if (f.hp <= 0 || !tgt || tgt.hp <= 0 || (f.choke || 0) > 0 || (f.suspended || 0) > 0 || (f.wsSleepTimer || 0) > 0 || (f.cmoonSlamTimer || 0) > 0 || (G.isPucciMihAwakening && G.isPucciMihAwakening(tgt))) {
        if (tgt) tgt.giornoUltJuggle = 0;
        f.giornoUlt = null;
        if (isLocalP1) helpers.maybeRebuildUI(true);
        return;
      }
      if (G.isGiornoGer && G.isGiornoGer(tgt)) {
        if (tgt) tgt.giornoUltJuggle = 0;
        f.giornoUlt = null;
        G.triggerGerLoop(tgt, f);
        return;
      }

      s.active = true;
      s.mode = 1;
      if (ult.phase === 'barrage') {
        ult.timer -= dt;
        ult.tick -= dt;
        f.anim = 'ultCommand';
        f.animDur = 0.25;
        f.animTimer = 0.25;
        s.anim = 'punch';
        s.animDur = 0.14;
        s.animTimer = 0.14;
        tgt.giornoUltJuggle = Math.max(tgt.giornoUltJuggle || 0, 0.28);

        if (gravDir !== 0 && layout) {
          const sideY = f.y <= tgt.y ? -1 : 1;
          const desiredY = Math.max(layout.minWallY + 20, Math.min(layout.maxWallY - 20, tgt.y + sideY * 102));
          f.y += (desiredY - f.y) * Math.min(1, dt * 10);
          f.facing = (tgt.y - f.y) * (-gravDir) >= 0 ? 1 : -1;
          ult.slamOffset = Math.max(-180, Math.min(180, (tgt.y - f.y) * (-gravDir)));
        } else {
          const side = f.x <= tgt.x ? -1 : 1;
          const desiredX = Math.max(58, Math.min(W - 58, tgt.x + side * 102));
          f.x += (desiredX - f.x) * Math.min(1, dt * 10);
          f.facing = tgt.x >= f.x ? 1 : -1;
          ult.slamOffset = Math.max(-180, Math.min(180, tgt.x - f.x));
        }

        if (ult.tick <= 0 && ult.hitsLeft > 0) {
          ult.tick = 0.13;
          ult.hitsLeft -= 1;
          helpers.dealDamageToTarget(f, tgt, 40, tgt.x, gravDir !== 0 ? tgt.y : (tgt.y - 72), '#fde047', false, { noUltCharge: true });
          if (gravDir !== 0 && layout) {
            const wallX = gravDir === -1 ? layout.leftWallX : layout.rightWallX;
            const distFromWall = Math.abs(tgt.x - wallX);
            if (distFromWall < 210) {
              tgt.vx = -gravDir * 235;
            }
            tgt.onGround = false;
          } else {
            if (tgt.y > 125) {
              tgt.vy = -255;
            } else {
              tgt.vy = 0;
            }
            tgt.onGround = false;
          }
          if (window.EFFECTS) {
            EFFECTS.addHitSpark(tgt.x, gravDir !== 0 ? tgt.y : (tgt.y - 68), '#fde047');
            EFFECTS.addSlash(tgt.x, gravDir !== 0 ? tgt.y : (tgt.y - 72), f.facing, '#ec4899', false);
          }
        }
        if (ult.hitsLeft <= 0 || ult.timer <= 0) {
          ult.phase = 'slam';
          ult.timer = 0.56;
          ult.slammed = false;
          if (gravDir !== 0 && layout) {
            const wallX = gravDir === -1 ? layout.leftWallX : layout.rightWallX;
            ult.slamX = wallX;
            ult.slamY = Math.max(layout.minWallY + 28, Math.min(layout.maxWallY - 28, tgt.y));
            ult.slamOffset = (ult.slamY - f.y) * (-gravDir);
          } else {
            ult.slamX = Math.max(64, Math.min(W - 64, tgt.x));
            ult.slamY = G.groundY;
            ult.slamOffset = ult.slamX - f.x;
          }
          f.anim = 'ultCommand';
          f.animDur = 0.50;
          f.animTimer = 0.50;
          s.anim = 'slam';
          s.animDur = 0.50;
          s.animTimer = 0.50;
        }
      } else if (ult.phase === 'slam') {
        ult.timer -= dt;
        // Обновляем целевую точку под противником до момента удара о поверхность
        if (!ult.slammed) {
          if (gravDir !== 0 && layout) {
            const wallX = gravDir === -1 ? layout.leftWallX : layout.rightWallX;
            ult.slamX = wallX;
            ult.slamY = Math.max(layout.minWallY + 28, Math.min(layout.maxWallY - 28, tgt.y));
            ult.slamOffset = (ult.slamY - f.y) * (-gravDir);
            f.facing = (ult.slamY - f.y) * (-gravDir) >= 0 ? 1 : -1;
          } else {
            ult.slamX = Math.max(64, Math.min(W - 64, tgt.x));
            ult.slamY = G.groundY;
            ult.slamOffset = ult.slamX - f.x;
            f.facing = ult.slamX >= f.x ? 1 : -1;
          }
          // Плавно отпускаем противника в падение незадолго до удара GE по земле
          if (ult.timer <= 0.42) {
            tgt.giornoUltJuggle = 0;
          }
        }
        if (!ult.slammed && ult.timer <= 0.24) {
          ult.slammed = true;
          ult.slamImpact = 1.0;
          tgt.giornoUltJuggle = 0;
          tgt.onGround = false;
          if (gravDir === 0) tgt.vy = Math.max(tgt.vy || 0, 260);
          else tgt.vx = gravDir * 260;

          if (!G.giornoPiranhas) G.giornoPiranhas = [];
          const spreadOffsets = [-128, -64, 0, 64, 128];
          const initDirs = [-1, -1, (Math.random() < 0.5 ? -1 : 1), 1, 1];
          for (let i = 0; i < 5; i++) {
            const offset = spreadOffsets[i] + (Math.random() - 0.5) * 18;
            let pX, pY;
            if (gravDir !== 0 && layout) {
              pX = gravDir === -1 ? layout.leftWallX : layout.rightWallX;
              pY = Math.max(layout.minWallY + 24, Math.min(layout.maxWallY - 24, ult.slamY + offset));
            } else {
              pX = Math.max(48, Math.min(W - 48, ult.slamX + offset));
              if (G.items && G.items.length > 0) {
                for (let k = 0; k < G.items.length; k++) {
                  const it = G.items[k];
                  if (it && it.type === 'crate' && Math.abs(pX - it.x) < 34) {
                    pX = Math.max(48, Math.min(W - 48, pX >= it.x ? it.x + 36 : it.x - 36));
                  }
                }
              }
              pY = G.groundY;
            }
            const hopSpd = 120 + Math.random() * 145;
            G.giornoPiranhas.push({
              owner: f,
              target: tgt,
              x: pX,
              y: pY,
              vx: gravDir !== 0 ? (-gravDir * (220 + Math.random() * 140)) : (initDirs[i] * hopSpd),
              vy: gravDir !== 0 ? (initDirs[i] * hopSpd) : (-(220 + Math.random() * 155)),
              life: 6.0,
              biteCd: 0.35 + i * 0.08,
              biteAnim: 0,
              reflectCd: 0
            });
          }
          if (window.SOUND && SOUND.playGiornoLifeCreate) SOUND.playGiornoLifeCreate();
          if (window.EFFECTS) {
            EFFECTS.shake(11, 0.32);
            if (EFFECTS.addGroundImpactDust) EFFECTS.addGroundImpactDust(ult.slamX, ult.slamY, 1.45);
            EFFECTS.addExplosion(ult.slamX, gravDir !== 0 ? ult.slamY : (ult.slamY - 10), '#fde047', 125);
          }
        }
        if ((ult.slamImpact || 0) > 0) ult.slamImpact = Math.max(0, ult.slamImpact - dt * 2.2);
        if (ult.timer <= 0) {
          if (tgt) tgt.giornoUltJuggle = 0;
          f.giornoUlt = null;
          if (isLocalP1) helpers.maybeRebuildUI(true);
        }
      }
    }
  },

  updateSingleFighter(f, opponent, dt, inputMap, isLocalP1, W, H, helpers) {
    if (G.isInGerLoop && G.isInGerLoop()) {
      f.vx = 0;
      f.vy = 0;
      f.kbVx = 0;
      f.blocking = false;
      return;
    }

    if (G.isTimeFrozenFor && G.isTimeFrozenFor(f)) {
      if (f.flash > 0) f.flash = Math.max(0, f.flash - dt);
      f.vx = 0;
      return;
    }

    if (G.isEnemyLockedByMihAwaken && G.isEnemyLockedByMihAwaken(f)) {
      if (f.flash > 0) f.flash = Math.max(0, f.flash - dt);
      f.vx = 0;
      f.vy = 0;
      f.kbVx = 0;
      f.blocking = false;
      return;
    }

    const s = f.stand;
    const isPucci = f.charId === 'pucci';
    const isDio = f.charId === 'dio';
    const isGiorno = f.charId === 'giorno';
    const st = f.pucciStage || 1;
    const gravDir = G.gravityDir || 0;

    if (f.flash > 0) f.flash = Math.max(0, f.flash - dt);
    if ((f.dioSignHitStun || 0) > 0) f.dioSignHitStun = Math.max(0, f.dioSignHitStun - dt);
    if ((f.giornoReflectStun || 0) > 0) f.giornoReflectStun = Math.max(0, f.giornoReflectStun - dt);
    if ((f.giornoUltJuggle || 0) > 0) f.giornoUltJuggle = Math.max(0, f.giornoUltJuggle - dt);
    if ((f.giornoTreeJumpTimer || 0) > 0) f.giornoTreeJumpTimer = Math.max(0, f.giornoTreeJumpTimer - dt);
    if (!f.giornoTree && (f.giornoTreeCd || 0) > 0) f.giornoTreeCd = Math.max(0, f.giornoTreeCd - dt);
    if ((f.giornoSnakeCd || 0) > 0) f.giornoSnakeCd = Math.max(0, f.giornoSnakeCd - dt);
    if ((f.attackCd || 0) > 0) f.attackCd = Math.max(0, f.attackCd - dt);
    if (f.animTimer > 0) {
      f.animTimer -= dt;
      if (f.animTimer <= 0) f.anim = 'idle';
    }
    if (s.animTimer > 0) {
      s.animTimer -= dt;
      if (s.animTimer <= 0) {
        const prevStandAnim = s.anim;
        s.anim = 'idle';
        if (isLocalP1 && (prevStandAnim === 'gun' || prevStandAnim === 'slam' || prevStandAnim === 'belly')) {
          helpers.maybeRebuildUI(true);
        }
      }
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
    if (G.updatePunchStamina) G.updatePunchStamina(f, dt);

    if (isDio) {
      this.updateDioAbilities(f, opponent, dt, W, H, isLocalP1, helpers);
    }

    if (f.giornoPoison && f.hp > 0) {
      const ps = f.giornoPoison;
      ps.timer -= dt;
      ps.tickTimer -= dt;
      if (ps.tickTimer <= 0 && ps.ticksLeft > 0) {
        ps.tickTimer += 1.0;
        ps.ticksLeft -= 1;
        helpers.dealDamageToTarget(ps.owner, f, 30, f.x, f.y - 68, '#22c55e', false, { isDot: true });
      }
      if (ps.timer <= 0 || ps.ticksLeft <= 0 || f.hp <= 0) {
        f.giornoPoison = null;
      }
    }

    if (isGiorno && (f.gerAwakenTimer || 0) > 0) {
      f.gerAwakenTimer = Math.max(0, f.gerAwakenTimer - dt);
      f.vx = 0;
      f.vy = 0;
      f.blocking = false;
      f.onGround = false;
      const goalY = G.groundY - 175;
      f.y += (goalY - f.y) * Math.min(1, dt * 3.8);
      if (opponent) f.facing = opponent.x >= f.x ? 1 : -1;
      if (f.gerAwakenTimer <= 0) {
        f.isGer = true;
        f.name = 'GIORNO GIOVANNA (GER)';
        s.active = true;
        s.mode = 1;
        s.stamina = s.maxStamina;
        G.mihFlashAlpha = 0.85;
        if (window.EFFECTS) {
          EFFECTS.shake(12, 0.45);
          EFFECTS.addExplosion(f.x, f.y - 70, '#fde047', 165);
          EFFECTS.addMenacing(f.x, f.y - 125, '#fde047');
        }
        helpers.maybeRebuildUI(true);
      } else if (isLocalP1) {
        helpers.maybeRebuildUI(false);
      }
      return;
    }

    if (isGiorno) {
      this.updateGiornoAbilities(f, opponent, dt, W, H, isLocalP1, helpers);
    }

    if ((f.discStolenTimer || 0) > 0) {
      f.discStolenTimer = Math.max(0, f.discStolenTimer - dt);
      s.active = false;
      const hasPucciInMatch = (G.p1 && G.p1.charId === 'pucci') || (G.enemy && G.enemy.charId === 'pucci');
      if (f.discStolenTimer === 0 && opponent && hasPucciInMatch) {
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
      if ((f.cmoonSlamAirTimer || 0) > 0) {
        f.cmoonSlamAirTimer -= dt;
        if (f.cmoonSlamAirTimer <= 0 && f.hp > 0) {
          f.y = G.groundY - 210;
          f.onGround = false;
        }
      }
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
          f.cmoonSlamAirTimer = 0.18;
        }
      }
      if (f.cmoonSlamTimer <= 0) {
        f.cmoonSlamTimer = 0;
        f.cmoonSlamAirTimer = 0;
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
          s.remoteTimer = 0;
          s.remoteStunTimer = 0;
          if (isLocalP1) helpers.maybeRebuildUI(true);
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
          s.remoteTimer = 0;
          if (isLocalP1) helpers.maybeRebuildUI(true);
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
        f.mihPerching = false;
        if (opponent) f.facing = opponent.x >= f.x ? 1 : -1;
        if (f.mihAwakenTimer <= 0) {
          helpers.maybeRebuildUI(true);
        } else if (isLocalP1) {
          helpers.maybeRebuildUI(false);
        }
        return;
      }

      if ((f.mihTime || 0) < 25) f.mihTime = Math.min(25, (f.mihTime || 0) + dt);
      if ((f.mihDodgeTimer || 0) > 0) f.mihDodgeTimer = Math.max(0, f.mihDodgeTimer - dt);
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
        if (f.mihDashTimer <= 0) {
          f.mihDashTimer = 0;
          f.vy = 0;
          if (f.y < G.groundY - 90) {
            f.mihPerching = true;
            f.onGround = false;
          } else {
            f.mihPerching = false;
            f.onGround = f.y >= G.groundY - 5;
          }
        }
      }
    }

    if (f.stringPull) {
      f.stringPull.timer -= dt;
      if (f.stringPull.timer <= 0) f.stringPull = null;
    }
    if (f.pickup) {
      const pk = f.pickup;
      const interrupted = f.hp <= 0 || f.choke > 0 || f.suspended > 0 || (f.wsSleepTimer || 0) > 0 || (f.cmoonSlamTimer || 0) > 0 || (s.btdPhase || 0) > 0 || (pk.mode === 'string' && (f.discStolenTimer || 0) > 0);
      if (interrupted) {
        if (G.cancelFighterPickup) G.cancelFighterPickup(f);
      } else {
        pk.elapsed += dt;
        const p = Math.min(1, pk.elapsed / Math.max(0.05, pk.duration));
        const hold = G.getHeldItemAnchor ? G.getHeldItemAnchor(f, pk.type) : { x: f.x + f.facing * 26, y: f.y - 82 };
        const startCenterY = pk.startY - (pk.type === 'crate' ? 18 : 7);

        if (pk.mode === 'string') {
          if (p < 0.22) {
            pk.curX = pk.startX;
            pk.curY = startCenterY;
            pk.rot = 0;
          } else if (p < 0.38) {
            if (!pk.latchSparkDone) {
              pk.latchSparkDone = true;
              if (window.EFFECTS && EFFECTS.addStringLatch) {
                EFFECTS.addStringLatch(pk.startX, startCenterY);
              }
            }
            const wrapU = (p - 0.22) / 0.16;
            const shakeAmt = pk.type === 'crate' ? Math.sin(wrapU * Math.PI * 3) * 2.5 : 0;
            const preLift = pk.type === 'crate' ? wrapU * 6 : wrapU * 4;
            pk.curX = pk.startX + shakeAmt;
            pk.curY = startCenterY - preLift;
            pk.rot = pk.type === 'crate' ? Math.sin(wrapU * Math.PI * 2) * 0.08 : 0;
          } else if (p < 0.90) {
            const u = (p - 0.38) / 0.52;
            const ease = pk.type === 'crate'
              ? (u * u * (3 - 2 * u))
              : (1 - Math.pow(1 - u, 2.2));
            const arcLift = Math.sin(u * Math.PI) * (pk.type === 'crate' ? 28 : 10);
            const fromY = startCenterY - (pk.type === 'crate' ? 6 : 4);
            pk.curX = pk.startX + (hold.x - pk.startX) * ease;
            pk.curY = fromY + (hold.y - fromY) * ease - arcLift;
            pk.rot = (pk.type === 'crate' ? Math.sin(u * Math.PI * 2) * 0.14 : (1 - u) * 0.35) * (f.facing || 1);
          } else {
            const settleU = (p - 0.90) / 0.10;
            pk.curX = hold.x;
            pk.curY = hold.y;
            pk.rot = (pk.rot || 0) * (1 - settleU);
          }
        } else {
          if (p < 0.32) {
            pk.curX = pk.startX;
            pk.curY = startCenterY;
            pk.rot = Math.sin(p * 32) * 0.03;
          } else if (p < 0.88) {
            const u = (p - 0.32) / 0.56;
            const ease = u * u * (3 - 2 * u);
            pk.curX = pk.startX + (hold.x - pk.startX) * ease;
            pk.curY = startCenterY + (hold.y - startCenterY) * ease;
            pk.rot = Math.sin(u * Math.PI * 2) * 0.08 * (f.facing || 1);
          } else {
            const settleU = (p - 0.88) / 0.12;
            pk.curX = hold.x;
            pk.curY = hold.y;
            pk.rot = (pk.rot || 0) * (1 - settleU);
          }
        }

        if (p >= 1) {
          if (pk.item) {
            pk.item.beingPickedUp = false;
            pk.item.taken = true;
            pk.item.x = hold.x;
            pk.item.y = hold.y;
          }
          f.item = pk.item;
          f.pickup = null;
          if (isLocalP1) helpers.maybeRebuildUI(true);
        }
      }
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
      const shouldInterruptOra =
        f.hp <= 0 ||
        !s.active ||
        (f.discStolenTimer || 0) > 0 ||
        (f.choke || 0) > 0 ||
        (f.suspended || 0) > 0 ||
        (f.wsSleepTimer || 0) > 0 ||
        (f.cmoonSlamTimer || 0) > 0 ||
        (f.roadRollerTrapped || 0) > 0 ||
        (f.dioSignHitStun || 0) > 0 ||
        Math.abs(f.kbVx || 0) > 25 ||
        (!f.onGround && Math.abs(f.vy || 0) > 20) ||
        (gravDir !== 0 && !f.onGround);

      if (shouldInterruptOra) {
        if (helpers.interruptJolyneUlt) {
          helpers.interruptJolyneUlt(f, opponent);
        } else {
          f.oraTimer = 0;
          f.oraTick = 0;
          f.oraHitsLeft = 0;
          s.anim = 'idle';
          s.animTimer = 0;
          opponent.suspended = 0;
        }
      } else {
        f.oraTimer -= dt;
        f.oraTick -= dt;
        if (gravDir !== 0) {
          const sideY = f.y <= opponent.y ? -1 : 1;
          const layoutOra = G.getGravityLayout ? G.getGravityLayout(W, H) : { minWallY: 76, maxWallY: G.groundY - 14 };
          const desiredY = Math.max(layoutOra.minWallY, Math.min(layoutOra.maxWallY, opponent.y + sideY * 115));
          f.y += (desiredY - f.y) * Math.min(1, dt * 14);
          f.facing = (opponent.y - f.y) * (-gravDir) >= 0 ? 1 : -1;
        } else {
          const side = f.x <= opponent.x ? -1 : 1;
          const desiredX = Math.max(58, Math.min(W - 58, opponent.x + side * 115));
          f.x += (desiredX - f.x) * Math.min(1, dt * 14);
          f.facing = opponent.x >= f.x ? 1 : -1;
        }
        s.active = true;
        s.anim = 'punch';
        s.animDur = 0.14;
        s.animTimer = 0.14;

        if (f.oraTick <= 0 && f.oraHitsLeft > 0) {
          f.oraTick = 0.16;
          f.oraHitsLeft -= 1;
          let ox, oy;
          if (gravDir !== 0) {
            ox = opponent.x - gravDir * 120 + (Math.random() - 0.5) * 40;
            oy = opponent.y + (Math.random() - 0.5) * 28;
          } else {
            const side = f.x <= opponent.x ? -1 : 1;
            oy = G.groundY - 120 + (Math.random() - 0.5) * 56;
            ox = opponent.x + side * 24 + (Math.random() - 0.5) * 14;
          }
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
          if (isLocalP1) helpers.maybeRebuildUI(true);
        }
      }
    }

    const bubbleActive = f.charId === 'kira' && Boolean(s.bubble);
    const dioInTs = isDio && G.isTimeStoppedBy && G.isTimeStoppedBy(f);
    const infiniteStand = (isPucci && st === 3) || dioInTs || (isGiorno && Boolean(f.isGer));
    if (s.active) {
      if (!bubbleActive && !infiniteStand) {
        s.stamina -= dt;
        if (s.stamina <= 0) {
          s.stamina = 0;
          s.active = false;
          s.mode = 0;
          s.cd = 3.0;
          s.mine = null;
          if (s.sha && s.sha.active) {
            s.sha.active = false;
            s.shaCd = 17.0;
          }
          f.cmoonFlying = false;
          helpers.interruptRemoteStand(f);
          if (f.charId === 'jolyne') f.unravel = 0;
          if (isLocalP1) helpers.maybeRebuildUI(true);
        }
      }
    } else {
      s.cd = Math.max(0, s.cd - dt);
      s.stamina = Math.min(s.maxStamina, s.stamina + dt * 1.6);
    }

    // Танк Киры (Sheer Heart Attack): скорость 175, езда по стенам при смене гравитации, КД 17с
    if (s.sha && s.sha.active) {
      const sha = s.sha;
      s.shaCd = 17.0;
      sha.timer -= dt;
      if ((sha._dodgeCd || 0) > 0) sha._dodgeCd = Math.max(0, sha._dodgeCd - dt);
      if (sha.stunTimer > 0) {
        sha.stunTimer -= dt;
      } else if (opponent) {
        const speed = 175;
        if (gravDir !== 0) {
          const layout = G.getGravityLayout ? G.getGravityLayout(W, H) : {
            leftWallX: Math.max(56, Math.round(W * 0.18)),
            rightWallX: Math.min(W - 56, Math.round(W * 0.82)),
            minWallY: 80,
            maxWallY: G.groundY - 16
          };
          const leftWallX = layout.leftWallX;
          const rightWallX = layout.rightWallX;
          const minWallY = layout.minWallY;
          const maxWallY = layout.maxWallY;

          sha.x = gravDir === -1 ? leftWallX : rightWallX;
          if (!sha._onWall) {
            sha._onWall = true;
            sha.y = Math.max(minWallY, Math.min(maxWallY, f.y));
          } else {
            sha.y = Math.max(minWallY, Math.min(maxWallY, sha.y));
          }
          const dySha = opponent.y - sha.y;
          if (Math.abs(dySha) > 4) {
            const dirY = dySha > 0 ? 1 : -1;
            sha.facing = dirY >= 0 ? (gravDir === 1 ? -1 : 1) : (gravDir === 1 ? 1 : -1);
            sha.y = Math.max(minWallY, Math.min(maxWallY, sha.y + dirY * speed * dt));
          } else {
            sha.facing = (opponent.y >= sha.y) ? (gravDir === 1 ? -1 : 1) : (gravDir === 1 ? 1 : -1);
          }

          const distFromWall = Math.abs(opponent.x - sha.x);
          if (Math.abs(opponent.y - sha.y) < 46 && distFromWall < 45) {
            if ((G.isPucciMihAwakening && G.isPucciMihAwakening(opponent)) || (G.isGiornoGerAwakening && G.isGiornoGerAwakening(opponent))) {
              // Неуязвим во время пробуждения
            } else if (G.isGiornoGer && G.isGiornoGer(opponent)) {
              G.triggerGerLoop(opponent, f);
            } else if (G.isPucciMihRangedImmune && G.isPucciMihRangedImmune(opponent)) {
              if ((sha._dodgeCd || 0) <= 0) {
                sha._dodgeCd = 0.35;
                if (G.triggerPucciMihDodge) G.triggerPucciMihDodge(opponent, sha.x);
              }
            } else {
              if (window.EFFECTS) EFFECTS.addExplosion(sha.x, sha.y, '#ffbe0b', 120);
              helpers.dealDamageToTarget(f, opponent, 190, opponent.x, opponent.y - 60, '#ffbe0b', true);
              helpers.applyExplosionKnockback(opponent, sha.x, 430);
              sha.blasts += 1;
              if (sha.blasts >= 3) {
                sha.active = false;
                s.active = false;
                s.mode = 0;
                s.shaCd = 17.0;
                if (isLocalP1) helpers.maybeRebuildUI(true);
              } else {
                sha.stunTimer = 3.2;
              }
            }
          }
        } else {
          sha._onWall = false;
          sha.y = G.groundY;
          const dxSha = opponent.x - sha.x;
          if (Math.abs(dxSha) > 4) {
            const dirX = dxSha > 0 ? 1 : -1;
            sha.facing = dirX;
            sha.x = Math.max(56, Math.min(W - 56, sha.x + dirX * speed * dt));
          } else {
            sha.facing = dxSha >= 0 ? 1 : -1;
          }
          const heightAboveGround = G.groundY - opponent.y;
          if (Math.abs(opponent.x - sha.x) < 46 && heightAboveGround < 45) {
            if (G.isPucciMihRangedImmune && G.isPucciMihRangedImmune(opponent)) {
              if ((sha._dodgeCd || 0) <= 0) {
                sha._dodgeCd = 0.35;
                if (G.triggerPucciMihDodge) G.triggerPucciMihDodge(opponent, sha.x);
              }
            } else {
              if (window.EFFECTS) EFFECTS.addExplosion(sha.x, G.groundY - 25, '#ffbe0b', 120);
              helpers.dealDamageToTarget(f, opponent, 190, opponent.x, opponent.y - 60, '#ffbe0b', true);
              helpers.applyExplosionKnockback(opponent, sha.x, 430);
              sha.blasts += 1;
              if (sha.blasts >= 3) {
                sha.active = false;
                s.active = false;
                s.mode = 0;
                s.shaCd = 17.0;
                if (isLocalP1) helpers.maybeRebuildUI(true);
              } else {
                sha.stunTimer = 3.2;
              }
            }
          }
        }
      }
      if (sha.timer <= 0) {
        sha.active = false;
        s.shaCd = 17.0;
        if (s.mode === 2) {
          s.active = false;
          s.mode = 0;
        }
        if (isLocalP1) helpers.maybeRebuildUI(true);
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

      const inBubbleHit = Math.hypot(opponent.x - b.x, (opponent.y - 65) - b.y) < 42;
      if (inBubbleHit && G.isPucciMihRangedImmune && G.isPucciMihRangedImmune(opponent)) {
        if (!b._mihDodged) {
          b._mihDodged = true;
          if (G.triggerPucciMihDodge) G.triggerPucciMihDodge(opponent, b.x);
        }
      } else {
        if (!inBubbleHit) b._mihDodged = false;
        if (inBubbleHit || b.life <= 0 || b.x < 10 || b.x > W - 10) {
          helpers.detonateFighterBubble(f, opponent);
        }
      }
    }

    const left = inputMap ? Boolean(inputMap['KeyA'] || inputMap['ArrowLeft']) : false;
    const right = inputMap ? Boolean(inputMap['KeyD'] || inputMap['ArrowRight']) : false;
    const down = inputMap ? Boolean(inputMap['KeyS'] || inputMap['ArrowDown']) : false;
    const up = inputMap ? Boolean(inputMap['KeyW'] || inputMap['ArrowUp'] || inputMap['Space']) : false;
    const anyMoveKey = Boolean(left || right || down || up);

    if (gravDir !== 0 && !(isPucci && st === 3)) {
      const layout = G.getGravityLayout ? G.getGravityLayout(W, H) : {
        leftWallX: Math.max(56, Math.round(W * 0.18)),
        rightWallX: Math.min(W - 56, Math.round(W * 0.82)),
        minWallY: 76,
        maxWallY: G.groundY - 14
      };
      const leftWallX = layout.leftWallX;
      const rightWallX = layout.rightWallX;
      const minWallY = layout.minWallY;
      const maxWallY = layout.maxWallY;
      const wallX = gravDir === -1 ? leftWallX : rightWallX;

      if (f.cmoonFlying) {
        // Плавный полёт Пуччи в перевёрнутой гравитации: управление совпадает с осями экрана,
        // строгие границы арены не дают вылететь за пределы карты.
        const flySpd = 380;
        let dxMove = 0;
        let dyMove = 0;
        let targetLean = 0;
        if (inputMap) {
          if (left) {
            dyMove = gravDir === 1 ? flySpd : -flySpd;
            f.facing = -1;
            targetLean = -0.14;
          } else if (right) {
            dyMove = gravDir === 1 ? -flySpd : flySpd;
            f.facing = 1;
            targetLean = 0.14;
          }
          if (up) dxMove = -gravDir * flySpd;
          else if (down) dxMove = gravDir * flySpd;
        }
        f.flyLean = (f.flyLean || 0) + (targetLean - (f.flyLean || 0)) * Math.min(1, dt * 10);
        f.vx = dxMove;
        f.vy = dyMove;
        f.blocking = false;
        f.onGround = false;
        f.x = Math.max(leftWallX + 12, Math.min(rightWallX - 12, f.x + (f.vx + (f.kbVx || 0)) * dt));
        f.y = Math.max(minWallY, Math.min(maxWallY, f.y + f.vy * dt));
      } else {
        f.flyLean = (f.flyLean || 0) * Math.max(0, 1 - dt * 12);
        const distToWall = Math.abs(f.x - wallX);
        const onWall = distToWall <= 18;
        const isCMoonOwner = isPucci && st === 2;

        if (!onWall) {
          const gravAccel = (f.giornoUltJuggle || 0) > 0 ? 420 : 1750;
          f.vx = Math.max(-960, Math.min(960, f.vx + gravDir * gravAccel * dt));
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

        const dioTsIntroLock = Boolean(G.isTimeStoppedBy && G.isTimeStoppedBy(f) && G.timeStop && (G.timeStop.introTimer || 0) > 0);
        const seatedOnTree = Boolean(f.giornoTree && f.giornoTree.seated);
        const canAct = !dioTsIntroLock && !seatedOnTree && f.choke <= 0 && f.suspended <= 0 && (f.wsSleepTimer || 0) <= 0 && (f.giornoReflectStun || 0) <= 0 && (f.giornoUltJuggle || 0) <= 0 && !f.giornoUlt && !f.giornoSnakeCast && !f.pickup && !f.dioSign && !f.dioBarrage && !f.dioRoadRoller && !f.dioBlood && (f.roadRollerTrapped || 0) <= 0;

        if (seatedOnTree && inputMap && G.launchGiornoFromTree) {
          const tr = f.giornoTree;
          tr.graceTimer = Math.max(0, (tr.graceTimer || 0) - dt);
          if (!left) tr.needReleaseLeft = false;
          if (!right) tr.needReleaseRight = false;
          if (tr.graceTimer <= 0) {
            if (left && !tr.needReleaseLeft) G.launchGiornoFromTree(f, -1);
            else if (right && !tr.needReleaseRight) G.launchGiornoFromTree(f, 1);
          }
        }

        if (up && onWall && canAct) {
          f.vx = -gravDir * 680;
          f.x += -gravDir * 20;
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
          } else if ((f.giornoTreeJumpTimer || 0) > 0 && !onWall) {
            // Сохраняем направление прыжка с дерева
          }
        }

        f.y = Math.max(minWallY, Math.min(maxWallY, f.y));
        if (!(f.giornoTree && f.giornoTree.seated)) {
          f.x = Math.max(leftWallX, Math.min(rightWallX, f.x + (f.vx + (f.kbVx || 0)) * dt));
          f.onGround = Math.abs(f.x - wallX) <= 18;
          f.vy = 0;
        }
      }

      if (Math.abs(f.kbVx || 0) > 1) {
        f.kbVx *= Math.pow(0.06, dt);
        if (Math.abs(f.kbVx) < 8) f.kbVx = 0;
      }
    } else {
      f.wallHitDone = false;

      if (inputMap) {
        if (f.cmoonFlying) {
          const flySpd = 380;
          f.vx = left ? -flySpd : (right ? flySpd : 0);
          f.vy = up ? -flySpd : (down ? flySpd : 0);
          const targetLean = left ? -0.14 : (right ? 0.14 : 0);
          f.flyLean = (f.flyLean || 0) + (targetLean - (f.flyLean || 0)) * Math.min(1, dt * 10);
          if (left) f.facing = -1;
          else if (right) f.facing = 1;
          f.y = Math.max(110, Math.min(G.groundY, f.y + f.vy * dt));
        } else {
          f.flyLean = (f.flyLean || 0) * Math.max(0, 1 - dt * 12);
        }
        if (f.cmoonFlying) {
          // already handled above
        } else if (f.giornoTree && f.giornoTree.seated) {
          f.chokeHeldPrev = anyMoveKey;
          f.blocking = false;
          const tr = f.giornoTree;
          tr.graceTimer = Math.max(0, (tr.graceTimer || 0) - dt);
          if (!left) tr.needReleaseLeft = false;
          if (!right) tr.needReleaseRight = false;
          if (tr.graceTimer <= 0 && G.launchGiornoFromTree) {
            if (left && !tr.needReleaseLeft) G.launchGiornoFromTree(f, -1);
            else if (right && !tr.needReleaseRight) G.launchGiornoFromTree(f, 1);
          }
        } else if (f.mihPerching) {
          f.chokeHeldPrev = anyMoveKey;
          f.vx = 0;
          f.vy = 0;
          f.blocking = false;
          if (opponent && f.anim === 'idle') f.facing = opponent.x >= f.x ? 1 : -1;
        } else if (f.choke > 0) {
          if (anyMoveKey && !f.chokeHeldPrev && (f.chokeBonusTotal || 0) < 1.0) {
            const add = 0.25;
            f.choke += add;
            f.chokeBonusTotal = (f.chokeBonusTotal || 0) + add;
          }
          f.chokeHeldPrev = anyMoveKey;
          f.vx = 0;
          f.blocking = false;
        } else if (f.suspended > 0 || s.btdPhase > 0 || f.oraTimer > 0 || f.giornoUlt || (f.giornoUltJuggle || 0) > 0 || f.giornoSnakeCast || (f.giornoReflectStun || 0) > 0 || f.pickup || (f.wsSleepTimer || 0) > 0 || (f.cmoonSlamTimer || 0) > 0 || (isPucci && st === 3 && (f.mihDashTimer || 0) > 0) || f.dioSign || f.dioBarrage || f.dioRoadRoller || f.dioBlood || (f.roadRollerTrapped || 0) > 0 || (dioInTs && G.timeStop && (G.timeStop.introTimer || 0) > 0)) {
          f.chokeHeldPrev = anyMoveKey;
          f.vx = 0;
          f.blocking = false;
        } else if (!bubbleActive) {
          f.chokeHeldPrev = anyMoveKey;
          f.blocking = Boolean(down && f.onGround && f.anim === 'idle');
          if (!f.blocking) {
            const mihSpdBonus = (isPucci && st === 3) ? Math.floor((f.mihTime || 0) / 2) * 35 : 0;
            const dioSpdDelta = isDio ? -(f.dioTsPenalty || 0) : 0;
            const spd = Math.max(165, (s.active ? 360 : 290) + mihSpdBonus + dioSpdDelta);
            if (left) {
              f.vx = -spd;
              f.facing = -1;
              f.walkCycle += dt * 10;
            } else if (right) {
              f.vx = spd;
              f.facing = 1;
              f.walkCycle += dt * 10;
            } else if ((f.giornoTreeJumpTimer || 0) > 0 && !f.onGround) {
              // Сохраняем горизонтальный импульс прыжка с дерева
            } else {
              f.vx = 0;
            }
          } else {
            f.vx = 0;
          }
        } else {
          f.chokeHeldPrev = anyMoveKey;
          f.vx = 0;
        }
      }

      const treeSeatedPos = Boolean(f.giornoTree && f.giornoTree.seated);
      const dioControlledPos = Boolean(treeSeatedPos || f.dioOffscreen || (f.dioSign && f.dioSign.phase !== 'recover') || f.dioRoadRoller || f.dioBlood);
      if (!dioControlledPos) {
        f.x += (f.vx + (f.kbVx || 0)) * dt;
      }
      if (Math.abs(f.kbVx || 0) > 1) {
        f.kbVx *= Math.pow(0.06, dt);
        if (Math.abs(f.kbVx) < 8) f.kbVx = 0;
      }

      if (!dioControlledPos && !f.onGround && !f.cmoonFlying && !f.mihPerching && !(isPucci && st === 3 && (f.mihDashTimer || 0) > 0)) {
        const gravAccelY = (f.giornoUltJuggle || 0) > 0 ? 420 : 1800;
        f.vy += gravAccelY * dt;
        f.y += f.vy * dt;
        if (f.y >= G.groundY) {
          f.y = G.groundY;
          f.vy = 0;
          f.onGround = true;
        }
      } else if (!dioControlledPos && f.y < G.groundY && !f.cmoonFlying && !f.mihPerching && !(isPucci && st === 3 && (f.mihDashTimer || 0) > 0)) {
        f.onGround = false;
      }
      if (!dioControlledPos) {
        f.x = Math.max(52, Math.min(W - 52, f.x));
      }
    }

    if (!(f.giornoTree && f.giornoTree.seated) && !f.dioOffscreen && !(f.dioSign && f.dioSign.phase !== 'recover') && !f.dioRoadRoller && !f.dioBlood && !(isPucci && st === 3 && (f.mihDashTimer || 0) > 0)) {
      this.resolveFighterBounds(f, W, H);
    }

    if (isLocalP1) helpers.maybeRebuildUI(false);
  }
};
