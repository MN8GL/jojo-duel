window.RENDER = {
  _tintCanvas: null,
  _lastControlsSig: '',
  _shadowPatched: false,
  _bgGradCache: null,
  _bgGradKey: '',

  CHAR_THEMES: {
    jolyne: {
      name: 'ДЖОЛИН КУДЖО',
      stand: 'STONE FREE',
      c1: '#7dd3fc',
      c2: '#38bdf8',
      c3: '#d9ed92',
      bg: 'rgba(8, 47, 73, 0.78)',
      border: '#38bdf8'
    },
    kira: {
      name: 'ЙОШИКАГЕ КИРА',
      stand: 'KILLER QUEEN',
      c1: '#fde047',
      c2: '#ff70a6',
      c3: '#c084fc',
      bg: 'rgba(59, 7, 100, 0.78)',
      border: '#ff70a6'
    },
    pucci: {
      name: 'ЭНРИКО ПУЧЧИ',
      stand: 'WHITESNAKE',
      c1: '#ffffff',
      c2: '#fde047',
      c3: '#4ade80',
      bg: 'rgba(24, 24, 27, 0.85)',
      border: '#fde047'
    },
    dio: {
      name: 'ДИО БРАНДО',
      stand: 'THE WORLD',
      c1: '#fef08a',
      c2: '#facc15',
      c3: '#22c55e',
      bg: 'rgba(66, 32, 6, 0.85)',
      border: '#facc15'
    },
    giorno: {
      name: 'ДЖОРНО ДЖОВАННА',
      stand: 'GOLD EXPERIENCE',
      c1: '#fef08a',
      c2: '#f472b6',
      c3: '#fde047',
      bg: 'rgba(80, 7, 36, 0.84)',
      border: '#fde047'
    },
    dummy: {
      name: 'МАНЕКЕН',
      stand: 'TRAINING TARGET',
      c1: '#f8fafc',
      c2: '#94a3b8',
      c3: '#cbd5e1',
      bg: 'rgba(30, 41, 59, 0.82)',
      border: '#94a3b8'
    }
  },

  ensurePerfOptimizations(ctx) {
    if (this._shadowPatched || !ctx) return;
    this._shadowPatched = true;
    try {
      Object.defineProperty(ctx, 'shadowBlur', {
        get() { return 0; },
        set(val) {
          if (window.G && (G.vsIntroTimer || 0) > 0 && val > 0) {
            ctx.shadowColor = ctx.shadowColor || 'rgba(0,0,0,0)';
          }
        }
      });
    } catch (e) {}
  },

  getTintBuffer() {
    if (!this._tintCanvas) {
      this._tintCanvas = document.createElement('canvas');
      this._tintCanvas.width = 260;
      this._tintCanvas.height = 260;
    }
    return this._tintCanvas;
  },

  setIntroUiHidden(hide) {
    const hud = document.getElementById('hud');
    const ctrls = document.getElementById('controls');
    if (hide) {
      if (hud) hud.style.visibility = 'hidden';
      if (ctrls) ctrls.style.visibility = 'hidden';
    } else {
      if (hud) hud.style.visibility = '';
      if (ctrls) ctrls.style.visibility = '';
    }
  },

  getSkillCooldownInfo(G, actName) {
    const p1 = G && G.p1;
    if (!p1 || !actName) return null;
    const s = p1.stand || {};
    const charId = p1.charId;
    if (actName === 'st1') {
      if (!s.active && (s.cd || 0) > 0 && !(charId === 'pucci' && (p1.pucciStage || 1) === 3) && !(charId === 'giorno' && p1.isGer)) {
        return { rem: s.cd, max: 3.0 };
      }
      return null;
    }
    if (charId === 'giorno') {
      if (actName === 'sp1' && !p1.giornoTree && (p1.giornoTreeCd || 0) > 0) return { rem: p1.giornoTreeCd, max: 8.0 };
      if (actName === 'sp2' && (p1.giornoSnakeCd || 0) > 0) return { rem: p1.giornoSnakeCd, max: 12.0 };
      return null;
    }
    if (charId === 'jolyne') {
      if (actName === 'sp1' && (p1.chokeCd || 0) > 0) return { rem: p1.chokeCd, max: 9.5 };
      if (actName === 'sp2' && (p1.unravelCd || 0) > 0) return { rem: p1.unravelCd, max: 5.0 };
      return null;
    }
    if (charId === 'kira') {
      if (actName === 'sp1' && !s.mine && (s.mineCd || 0) > 0) return { rem: s.mineCd, max: 7.0 };
      if (actName === 'sp2' && !s.bubble && (s.bubbleCd || 0) > 0) return { rem: s.bubbleCd, max: 8.0 };
      if (actName === 'st2' && !(s.active && s.mode === 2) && (s.shaCd || 0) > 0) return { rem: s.shaCd, max: 17.0 };
      return null;
    }
    if (charId === 'dio') {
      const dioInTs = Boolean(G.isTimeStoppedBy && G.isTimeStoppedBy(p1));
      if (actName === 'st2' && (p1.dioTsCd || 0) > 0) return { rem: p1.dioTsCd, max: 18.0 };
      if (actName === 'sp1' && !dioInTs && (p1.dioSignCd || 0) > 0) return { rem: p1.dioSignCd, max: 16.0 };
      if (actName === 'sp2' && !dioInTs && (p1.dioKickCd || 0) > 0) return { rem: p1.dioKickCd, max: 6.0 };
      return null;
    }
    if (charId === 'pucci') {
      const st = p1.pucciStage || 1;
      if (st === 1) {
        if (actName === 'st2' && (p1.wsRushCd || 0) > 0) return { rem: p1.wsRushCd, max: 5.0 };
        if (actName === 'sp1' && (p1.wsDiscCd || 0) > 0) return { rem: p1.wsDiscCd, max: 10.0 };
        if (actName === 'sp2' && (p1.wsGunCd || 0) > 0) return { rem: p1.wsGunCd, max: 7.0 };
        if (actName === 'ult' && (p1.wsSleepCd || 0) > 0) return { rem: p1.wsSleepCd, max: 18.0 };
      } else if (st === 2) {
        if (actName === 'sp1' && (p1.cmoonGravCd || 0) > 0) return { rem: p1.cmoonGravCd, max: 16.0 };
        if (actName === 'sp2' && (p1.cmoonFlyCd || 0) > 0) return { rem: p1.cmoonFlyCd, max: 10.0 };
      } else if (st === 3) {
        if ((actName === 'sp1' || actName === 'sp2' || actName === 'st2') && (p1.mihDashCd || 0) > 0) {
          return { rem: p1.mihDashCd, max: 2.0 };
        }
      }
    }
    return null;
  },

  updateCooldownVisuals(G) {
    const rp = document.getElementById('right-pad');
    if (!rp || !G || !G.p1) return;
    const btns = rp.querySelectorAll('.btn[data-act]');
    for (let i = 0; i < btns.length; i++) {
      const btn = btns[i];
      const act = btn.dataset.act;
      const cd = this.getSkillCooldownInfo(G, act);
      if (cd && cd.rem > 0 && cd.max > 0) {
        const frac = Math.max(0, Math.min(1, 1 - cd.rem / cd.max));
        btn.classList.add('on-cd');
        btn.style.setProperty('--cd-deg', `${(frac * 360).toFixed(1)}deg`);
      } else {
        btn.classList.remove('on-cd');
        btn.style.removeProperty('--cd-deg');
      }
    }
  },

  buildControls(G, keys, acts) {
    const lp = document.getElementById('left-pad');
    const rp = document.getElementById('right-pad');
    if (!lp || !rp || !G.p1) return;

    const s = G.p1.stand || {};
    const actionLock = G.getActionLock ? G.getActionLock(G.p1) : 'none';
    const matchEnded = (G.p1.hp <= 0 || (G.enemy && G.enemy.hp <= 0)) ? 1 : 0;
    const sig = [
      G.charId,
      G.p1.pucciStage || 1,
      matchEnded,
      s.active ? 1 : 0,
      s.mode || 0,
      (s.cd || 0) > 0 ? 1 : 0,
      (s.stamina || 0) >= 1.2 ? 1 : 0,
      s.mine ? 1 : 0,
      s.bubble ? 1 : 0,
      s.remoteActive ? 1 : 0,
      (G.p1.chokeCd || 0) > 0 ? 1 : 0,
      (G.enemy && (G.enemy.choke || 0) > 0) ? 1 : 0,
      (G.p1.unravel || 0) > 0 ? 1 : 0,
      (G.p1.unravelCd || 0) > 0 ? 1 : 0,
      (s.mineCd || 0) > 0 ? 1 : 0,
      (s.bubbleCd || 0) > 0 ? 1 : 0,
      (s.shaCd || 0) > 0 ? 1 : 0,
      (s.btdLock || 0) > 0 ? 1 : 0,
      (G.p1.discStolenTimer || 0) > 0 ? 1 : 0,
      (G.gravityDir || 0) !== 0 ? 1 : 0,
      G.p1.cmoonFlying ? 1 : 0,
      (G.p1.hits || 0) >= (G.p1.ultReq || 10) ? 1 : 0,
      (G.p1.wsRushCd || 0) > 0 ? 1 : 0,
      (G.p1.wsDiscCd || 0) > 0 ? 1 : 0,
      (G.p1.wsGunCd || 0) > 0 ? 1 : 0,
      (G.p1.wsSleepCd || 0) > 0 ? 1 : 0,
      (G.p1.cmoonGravCd || 0) > 0 ? 1 : 0,
      (G.p1.cmoonFlyCd || 0) > 0 ? 1 : 0,
      ((G.p1.mihTime || 0) >= 14 && (G.p1.mihDashCd || 0) <= 0) ? 1 : 0,
      (G.p1.dioSignCd || 0) > 0 ? 1 : 0,
      (G.p1.dioKickCd || 0) > 0 ? 1 : 0,
      (G.p1.dioTsCd || 0) > 0 ? 1 : 0,
      (G.timeStop && G.timeStop.active) ? 1 : 0,
      (G.timeStop && (G.timeStop.introTimer || 0) > 0) ? 1 : 0,
      (G.isTimeStoppedBy && G.isTimeStoppedBy(G.p1)) ? 1 : 0,
      G.p1.dioKnivesUsedThisTs ? 1 : 0,
      (G.canDioUseStandSkill && G.canDioUseStandSkill(G.p1, 'sp1')) ? 1 : 0,
      (G.canDioBloodDrain && G.canDioBloodDrain(G.p1)) ? 1 : 0,
      G.p1.dioHighForm ? 1 : 0,
      (G.p1.roadRollerTrapped || 0) > 0 ? 1 : 0,
      G.p1.giornoTree ? 1 : 0,
      (G.p1.giornoTreeCd || 0) > 0 ? 1 : 0,
      (G.p1.giornoSnakeCd || 0) > 0 ? 1 : 0,
      G.p1.charId === 'giorno' ? ((G.isGiornoInSnakeRange && G.isGiornoInSnakeRange(G.p1)) ? 1 : 0) : 0,
      G.p1.charId === 'giorno' ? ((G.isGiornoInUltRange && G.isGiornoInUltRange(G.p1)) ? 1 : 0) : 0,
      (G.getRequiemArrowPrompt && G.getRequiemArrowPrompt(G.p1)) || '',
      G.p1.hasRequiemArrow ? 1 : 0,
      G.p1.isGer ? 1 : 0,
      (G.p1.gerAwakenTimer || 0) > 0 ? 1 : 0,
      (G.canPerformPunch ? G.canPerformPunch(G.p1) : ((G.p1.punchStamina ?? 1) >= 1)) ? 1 : 0,
      actionLock
    ].join('|');

    if (sig === this._lastControlsSig && lp.children.length > 0 && rp.children.length > 0) return;
    this._lastControlsSig = sig;

    const { p1, charId } = G;
    const bubbleMode = charId === 'kira' && s.bubble;
    const pucciStage = p1.pucciStage || 1;
    const isMatchOver = p1.hp <= 0 || (G.enemy && G.enemy.hp <= 0);
    const discStolen = (p1.discStolenTimer || 0) > 0;
    const isGravSide = (G.gravityDir || 0) !== 0 && !p1.cmoonFlying && !(charId === 'pucci' && pucciStage === 3);
    const canAct = (name) => !isMatchOver && (G.canPerformAction ? G.canPerformAction(p1, name) : true);
    const blockLocked = isMatchOver || bubbleMode || actionLock === 'btd' || actionLock === 'cc' || actionLock === 'mih_awaken' || actionLock === 'mih_awaken_freeze' || actionLock === 'jolyne_ult' || actionLock === 'giorno_ult' || actionLock === 'giorno_ability' || actionLock === 'giorno_tree' || actionLock === 'ger_awaken' || actionLock === 'ger_loop' || actionLock === 'mih_dash' || actionLock === 'time_frozen' || actionLock === 'rr_trapped' || actionLock === 'dio_ult' || actionLock === 'dio_ability' || actionLock === 'dio_ts_intro';
    const ctrlRoot = document.getElementById('controls');
    if (ctrlRoot) {
      ctrlRoot.dataset.char = charId;
      ctrlRoot.dataset.stage = String(pucciStage);
      ctrlRoot.dataset.ger = p1.isGer ? '1' : '0';
    }

    const mkBtn = ({ cls = '', attr = '', icon = '', label = '', key = '', disabled = false }) => (
      `<button class="btn ${cls}" ${attr} ${disabled ? 'disabled' : ''}>` +
        `<span class="btn-cd-overlay"></span>` +
        `${key ? `<span class="btn-key">${key}</span>` : ''}` +
        `<span class="btn-icon">${icon}</span>` +
        `<span class="btn-label">${label}</span>` +
      `</button>`
    );

    const arrowPrompt = G.getRequiemArrowPrompt ? G.getRequiemArrowPrompt(p1) : null;
    const itemBtnCls = arrowPrompt === 'destroy' ? 'action-btn utility-act detonate' : (arrowPrompt === 'stab' ? 'action-btn utility-act ult-ready' : (arrowPrompt === 'pickup' ? 'action-btn utility-act stand-on' : 'action-btn utility-act'));
    const itemBtnIcon = arrowPrompt === 'destroy' ? '💥' : (arrowPrompt === 'stab' ? '✨' : (arrowPrompt === 'pickup' ? '🏹' : '📦'));
    const itemBtnLabel = arrowPrompt === 'destroy' ? 'УНИЧТОЖИТЬ' : (arrowPrompt === 'stab' ? 'ВОТКНУТЬ' : (arrowPrompt === 'pickup' ? 'СТРЕЛА' : 'ВЕЩЬ'));

    // Группа 1: Основные боевые действия (без дублирования стрелок движения и прыжка)
    const seatedOnTree = Boolean(charId === 'giorno' && p1.giornoTree && p1.giornoTree.seated);
    const actionsRow = seatedOnTree
      ? [
          mkBtn({
            cls: 'action-btn primary-act stand-on',
            attr: 'data-act="treeJumpLeft"',
            icon: '⬅',
            label: 'ВЛЕВО',
            key: 'A',
            disabled: false
          }),
          mkBtn({
            cls: 'action-btn utility-act',
            attr: 'data-k="ArrowDown"',
            icon: '🛡',
            label: 'БЛОК',
            key: 'S',
            disabled: true
          }),
          mkBtn({
            cls: 'action-btn primary-act stand-on',
            attr: 'data-act="treeJumpRight"',
            icon: '➡',
            label: 'ВПРАВО',
            key: 'D',
            disabled: false
          })
        ].join('')
      : [
          mkBtn({
            cls: 'action-btn primary-act',
            attr: 'data-act="kick"',
            icon: '🦵',
            label: 'НОГА',
            key: 'K',
            disabled: !canAct('kick')
          }),
          mkBtn({
            cls: 'action-btn utility-act',
            attr: 'data-k="ArrowDown"',
            icon: '🛡',
            label: 'БЛОК',
            key: 'S',
            disabled: blockLocked
          }),
          mkBtn({
            cls: itemBtnCls,
            attr: 'data-act="item"',
            icon: itemBtnIcon,
            label: itemBtnLabel,
            key: 'E',
            disabled: !canAct('item')
          })
        ].join('');

    lp.innerHTML =
      `<div class="pad-header"><span class="pad-title">ДЕЙСТВИЯ</span></div>` +
      `<div class="pad-row">${actionsRow}</div>`;

    // Группа 2: Способности (рука, стенд, скиллы и ульта)
    const punchBtn = mkBtn({
      cls: `skill-btn punch-skill ${bubbleMode ? 'detonate' : ''}`,
      attr: 'data-act="punch"',
      icon: bubbleMode ? '💥' : '👊',
      label: bubbleMode ? 'БАХ' : 'РУКА',
      key: 'J',
      disabled: !canAct('punch')
    });

    let standTag = 'STONE FREE';
    let skillsBtns = [];

    const st1Blocked = s.btdLock > 0 || discStolen || (!s.active && ((s.cd || 0) > 0 || (s.stamina || 0) < 1.2));

    if (charId === 'jolyne') {
      standTag = 'STONE FREE';
      const jSt1Dis = st1Blocked || !canAct('st1');
      const jSp1Dis = !s.active || (p1.chokeCd || 0) > 0 || (G.enemy && (G.enemy.choke || 0) > 0) || !canAct('sp1');
      const jSp2Dis = !s.active || (p1.unravelCd || 0) > 0 || (p1.unravel || 0) > 0 || !canAct('sp2');
      const jUltDis = p1.hits < p1.ultReq || !canAct('ult');
      skillsBtns = [
        punchBtn,
        mkBtn({
          cls: `skill-btn stand-skill stand ${s.active && !jSt1Dis ? 'stand-on' : ''}`,
          attr: 'data-act="st1"',
          icon: s.active ? '✖' : '★',
          label: s.active ? 'ОТЗОВ' : 'СТЕНД',
          key: 'Q',
          disabled: jSt1Dis
        }),
        mkBtn({
          cls: 'skill-btn',
          attr: 'data-act="sp1"',
          icon: '🧵',
          label: 'ДУШИТЬ',
          key: 'U',
          disabled: jSp1Dis
        }),
        mkBtn({
          cls: 'skill-btn',
          attr: 'data-act="sp2"',
          icon: '🌀',
          label: 'НИТИ',
          key: 'I',
          disabled: jSp2Dis
        }),
        mkBtn({
          cls: `skill-btn ult-skill ${!jUltDis ? 'ult-ready' : ''}`,
          attr: 'data-act="ult"',
          icon: '⚡',
          label: 'УЛЬТА',
          key: 'O/R',
          disabled: jUltDis
        })
      ];
    } else if (charId === 'kira') {
      standTag = 'KILLER QUEEN';
      const m1 = s.active && s.mode === 1, m2 = s.active && s.mode === 2;
      const kSt1Dis = m2 || s.btdLock > 0 || discStolen || (!m1 && ((s.cd || 0) > 0 || (s.stamina || 0) < 1.2)) || !canAct('st1');
      const kSp1Dis = !m1 || (!s.mine && ((s.mineCd || 0) > 0 || isGravSide)) || !canAct('sp1');
      const kSp2Dis = !m1 || (s.bubbleCd || 0) > 0 || Boolean(s.bubble) || !canAct('sp2');
      const kSt2Dis = m1 || (!m2 && ((s.shaCd || 0) > 0 || isGravSide)) || s.btdLock > 0 || discStolen || !canAct('st2');
      const kUltDis = p1.hits < p1.ultReq || !canAct('ult');
      skillsBtns = [
        punchBtn,
        mkBtn({
          cls: `skill-btn stand-skill kira-m ${m1 && !kSt1Dis ? 'stand-on' : ''}`,
          attr: 'data-act="st1"',
          icon: m1 ? '✖' : '🐱',
          label: m1 ? 'ОТЗОВ' : 'РЕЖ 1',
          key: 'Q',
          disabled: kSt1Dis
        }),
        mkBtn({
          cls: `skill-btn ${s.mine && !kSp1Dis ? 'detonate' : ''}`,
          attr: 'data-act="sp1"',
          icon: s.mine ? '💥' : '💣',
          label: s.mine ? 'ВЗРЫВ' : 'МИНА',
          key: 'U',
          disabled: kSp1Dis
        }),
        mkBtn({
          cls: 'skill-btn',
          attr: 'data-act="sp2"',
          icon: '🟢',
          label: 'ПУЗЫРЬ',
          key: 'I',
          disabled: kSp2Dis
        }),
        mkBtn({
          cls: `skill-btn stand-skill kira-m ${m2 && !kSt2Dis ? 'stand-on' : ''}`,
          attr: 'data-act="st2"',
          icon: m2 ? '✖' : '💣',
          label: m2 ? 'ОТЗОВ' : 'ТАНК',
          key: 'X',
          disabled: kSt2Dis
        }),
        mkBtn({
          cls: `skill-btn ult-skill ${!kUltDis ? 'ult-ready' : ''}`,
          attr: 'data-act="ult"',
          icon: '⏳',
          label: 'BTD',
          key: 'O/R',
          disabled: kUltDis
        })
      ];
    } else if (charId === 'dio') {
      const dioInTs = Boolean(G.isTimeStoppedBy && G.isTimeStoppedBy(p1));
      const bloodReady = Boolean(G.canDioBloodDrain && G.canDioBloodDrain(p1));
      const dSt1Dis = st1Blocked || !canAct('st1');
      const dSt2Dis = isMatchOver || !(G.canDioUseTimeStop ? G.canDioUseTimeStop(p1) : ((p1.dioTsCd || 0) <= 0 && !(G.timeStop && G.timeStop.active) && canAct('st2')));
      const dSp1Dis = isMatchOver || !(G.canDioUseStandSkill ? G.canDioUseStandSkill(p1, 'sp1') : (s.active && canAct('sp1')));
      const dSp2Dis = isMatchOver || !(G.canDioUseStandSkill ? G.canDioUseStandSkill(p1, 'sp2') : (s.active && canAct('sp2')));
      const dUltDis = (!bloodReady && p1.hits < p1.ultReq) || !canAct('ult');
      const ultReady = !dUltDis;
      standTag = dioInTs ? 'ZA WARUDO!' : (p1.dioHighForm ? 'HIGH DIO • TW' : 'THE WORLD');
      skillsBtns = [
        punchBtn,
        mkBtn({
          cls: `skill-btn stand-skill stand ${s.active && !dSt1Dis ? 'stand-on' : ''}`,
          attr: 'data-act="st1"',
          icon: s.active ? '✖' : '★',
          label: s.active ? 'ОТЗОВ' : 'TW',
          key: 'Q',
          disabled: dSt1Dis
        }),
        mkBtn({
          cls: `skill-btn stand-skill ${dioInTs && !dSt2Dis ? 'stand-on' : ''}`,
          attr: 'data-act="st2"',
          icon: '⏱',
          label: 'ОВ',
          key: 'X',
          disabled: dSt2Dis
        }),
        mkBtn({
          cls: 'skill-btn',
          attr: 'data-act="sp1"',
          icon: dioInTs ? '🔪' : '🛑',
          label: dioInTs ? 'НОЖИ' : 'ЗНАК',
          key: 'U',
          disabled: dSp1Dis
        }),
        mkBtn({
          cls: 'skill-btn',
          attr: 'data-act="sp2"',
          icon: dioInTs ? '💥' : '🦶',
          label: dioInTs ? 'ШКВАЛ' : 'КИК',
          key: 'I',
          disabled: dSp2Dis
        }),
        mkBtn({
          cls: `skill-btn ult-skill ${ultReady ? 'ult-ready' : ''}`,
          attr: 'data-act="ult"',
          icon: bloodReady ? '🩸' : '🚜',
          label: bloodReady ? 'КРОВЬ' : 'ROLLER',
          key: 'O/R',
          disabled: dUltDis
        })
      ];
    } else if (charId === 'giorno') {
      standTag = p1.isGer ? 'GOLD EXPERIENCE REQUIEM' : 'GOLD EXPERIENCE';
      const gSt1Dis = p1.isGer || st1Blocked || !canAct('st1');
      const gSp1Dis = !s.active || Boolean(p1.giornoTree) || (p1.giornoTreeCd || 0) > 0 || !canAct('sp1');
      const gSp2Dis = !s.active || (p1.giornoSnakeCd || 0) > 0 || !(G.isGiornoInSnakeRange && G.isGiornoInSnakeRange(p1)) || !canAct('sp2');
      const gUltDis = p1.hits < p1.ultReq || !(G.isGiornoInUltRange && G.isGiornoInUltRange(p1)) || !canAct('ult');
      skillsBtns = [
        punchBtn,
        mkBtn({
          cls: `skill-btn stand-skill stand ${s.active && !gSt1Dis ? 'stand-on' : ''}`,
          attr: 'data-act="st1"',
          icon: p1.isGer ? '👑' : (s.active ? '✖' : '🐞'),
          label: p1.isGer ? 'GER' : (s.active ? 'ОТЗОВ' : 'GE'),
          key: 'Q',
          disabled: gSt1Dis
        }),
        mkBtn({
          cls: 'skill-btn',
          attr: 'data-act="sp1"',
          icon: '🌳',
          label: p1.giornoTree ? 'СИДИТ' : 'ДЕРЕВО',
          key: 'U',
          disabled: gSp1Dis
        }),
        mkBtn({
          cls: 'skill-btn',
          attr: 'data-act="sp2"',
          icon: '🐍',
          label: 'ЗМЕЯ',
          key: 'I',
          disabled: gSp2Dis
        }),
        mkBtn({
          cls: `skill-btn ult-skill ${!gUltDis ? 'ult-ready' : ''}`,
          attr: 'data-act="ult"',
          icon: '🐟',
          label: 'ШКВАЛ',
          key: 'O/R',
          disabled: gUltDis
        })
      ];
    } else {
      if (pucciStage === 1) {
        standTag = 'WHITESNAKE';
        const p1St1Dis = st1Blocked || !canAct('st1');
        const p1St2Dis = !s.active || s.remoteActive || (p1.wsRushCd || 0) > 0 || !canAct('st2');
        const p1Sp1Dis = !s.active || s.remoteActive || (p1.wsDiscCd || 0) > 0 || !canAct('sp1');
        const p1Sp2Dis = !s.active || (p1.wsGunCd || 0) > 0 || !canAct('sp2');
        const p1UltDis = p1.hits < p1.ultReq || s.remoteActive || (p1.wsSleepCd || 0) > 0 || !canAct('ult');
        skillsBtns = [
          punchBtn,
          mkBtn({
            cls: `skill-btn stand-skill stand ${s.active && !p1St1Dis ? 'stand-on' : ''}`,
            attr: 'data-act="st1"',
            icon: s.active ? '✖' : '✝',
            label: s.active ? 'ОТЗОВ' : 'WS',
            key: 'Q',
            disabled: p1St1Dis
          }),
          mkBtn({
            cls: 'skill-btn',
            attr: 'data-act="st2"',
            icon: '⚡',
            label: 'ПОДЛЁТ',
            key: 'X',
            disabled: p1St2Dis
          }),
          mkBtn({
            cls: 'skill-btn',
            attr: 'data-act="sp1"',
            icon: '💿',
            label: 'ДИСК',
            key: 'U',
            disabled: p1Sp1Dis
          }),
          mkBtn({
            cls: 'skill-btn',
            attr: 'data-act="sp2"',
            icon: '🔫',
            label: 'ОГОНЬ',
            key: 'I',
            disabled: p1Sp2Dis
          }),
          mkBtn({
            cls: `skill-btn ult-skill ${!p1UltDis ? 'ult-ready' : ''}`,
            attr: 'data-act="ult"',
            icon: '💤',
            label: 'СОН',
            key: 'O/R',
            disabled: p1UltDis
          })
        ];
      } else if (pucciStage === 2) {
        standTag = 'C-MOON';
        const p2St1Dis = st1Blocked || !canAct('st1');
        const p2Sp1Dis = !s.active || (p1.cmoonGravCd || 0) > 0 || !canAct('sp1');
        const p2Sp2Dis = !s.active || (p1.cmoonFlyCd || 0) > 0 || Boolean(p1.cmoonFlying) || !canAct('sp2');
        const p2UltDis = p1.hits < p1.ultReq || !canAct('ult');
        skillsBtns = [
          punchBtn,
          mkBtn({
            cls: `skill-btn stand-skill stand ${s.active && !p2St1Dis ? 'stand-on' : ''}`,
            attr: 'data-act="st1"',
            icon: s.active ? '✖' : '🌑',
            label: s.active ? 'ОТЗОВ' : 'C-MOON',
            key: 'Q',
            disabled: p2St1Dis
          }),
          mkBtn({
            cls: 'skill-btn',
            attr: 'data-act="sp1"',
            icon: '🌀',
            label: 'ГРАВИ',
            key: 'U',
            disabled: p2Sp1Dis
          }),
          mkBtn({
            cls: 'skill-btn',
            attr: 'data-act="sp2"',
            icon: '🕊',
            label: 'ПОЛЁТ',
            key: 'I',
            disabled: p2Sp2Dis
          }),
          mkBtn({
            cls: `skill-btn ult-skill ${!p2UltDis ? 'ult-ready' : ''}`,
            attr: 'data-act="ult"',
            icon: '💥',
            label: 'УДАР',
            key: 'O/R',
            disabled: p2UltDis
          })
        ];
      } else {
        standTag = 'MADE IN HEAVEN';
        const canDash = (p1.mihTime || 0) >= 14 && (p1.mihDashCd || 0) <= 0;
        const mSp1Dis = !canDash || !canAct('sp1');
        const mSp2Dis = !canDash || !canAct('sp2');
        const mSt2Dis = !canDash || !canAct('st2');
        skillsBtns = [
          punchBtn,
          mkBtn({
            cls: `skill-btn ${!mSp1Dis ? 'ult-ready' : ''}`,
            attr: 'data-act="sp1"',
            icon: '➡',
            label: 'ГОРИЗ',
            key: 'U',
            disabled: mSp1Dis
          }),
          mkBtn({
            cls: `skill-btn ${!mSp2Dis ? 'ult-ready' : ''}`,
            attr: 'data-act="sp2"',
            icon: '⬆',
            label: 'ВЕРТ',
            key: 'I',
            disabled: mSp2Dis
          }),
          mkBtn({
            cls: `skill-btn ${!mSt2Dis ? 'ult-ready' : ''}`,
            attr: 'data-act="st2"',
            icon: '↗',
            label: 'ДИАГ',
            key: 'X',
            disabled: mSt2Dis
          })
        ];
      }
    }

    rp.innerHTML =
      `<div class="pad-header pad-header-skills"><span class="pad-title">★ СПОСОБНОСТИ</span><span class="pad-stand-tag">${standTag}</span></div>` +
      `<div class="pad-row">${skillsBtns.join('')}</div>`;
    this.updateCooldownVisuals(G);

    if (!this._controlsBound) {
      this._controlsBound = true;
      const activePointers = new Map();
      const ctrlEl = document.getElementById('controls');
      const releasePointer = (pointerId) => {
        const entry = activePointers.get(pointerId);
        if (!entry) return;
        activePointers.delete(pointerId);
        if (entry.btn) entry.btn.classList.remove('pressed');
        if (entry.k) {
          let stillHeld = false;
          for (const v of activePointers.values()) {
            if (v.k === entry.k) { stillHeld = true; break; }
          }
          if (!stillHeld) keys[entry.k] = false;
        }
      };
      const releaseAllPointers = () => {
        for (const pid of Array.from(activePointers.keys())) {
          releasePointer(pid);
        }
      };

      if (ctrlEl) {
        ctrlEl.addEventListener('contextmenu', (e) => e.preventDefault());
        ctrlEl.addEventListener('pointerdown', (e) => {
          const btn = e.target && e.target.closest ? e.target.closest('.btn') : null;
          if (!btn || btn.disabled) return;
          e.preventDefault();
          const k = btn.dataset.k;
          const act = btn.dataset.act;
          btn.classList.add('pressed');
          if (k) keys[k] = true;
          activePointers.set(e.pointerId, { k, btn });
          if (act && acts[act] && (G.vsIntroTimer || 0) <= 0) {
            acts[act]();
          }
        });
      }

      window.addEventListener('pointerup', (e) => releasePointer(e.pointerId));
      window.addEventListener('pointercancel', (e) => releasePointer(e.pointerId));
      window.addEventListener('blur', releaseAllPointers);
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) releaseAllPointers();
      });
    }
  },

  drawWorldSHAs(ctx, G, W, H, groundY, curScale) {
    if (!G || !G.p1 || !G.enemy || !window.FIGHTERS || !FIGHTERS.drawSHA) return;
    const gDir = G.gravityDir || 0;
    const layout = G.getGravityLayout ? G.getGravityLayout(W, H) : {
      leftWallX: Math.max(56, Math.round(W * 0.18)),
      rightWallX: Math.min(W - 56, Math.round(W * 0.82)),
      minWallY: 80,
      maxWallY: groundY - 16
    };

    [G.p1, G.enemy].forEach((owner) => {
      const sha = owner && owner.stand && owner.stand.sha;
      if (!sha || !sha.active) return;

      ctx.save();
      if (gDir !== 0) {
        const wallX = gDir === -1 ? layout.leftWallX : layout.rightWallX;
        const drawY = Math.max(layout.minWallY, Math.min(layout.maxWallY, sha.y || groundY));
        ctx.translate(wallX, drawY);
        ctx.rotate(-G.currentTilt);
        FIGHTERS.drawSHA(ctx, { ...sha, x: 0, y: 0, facing: sha.facing });
      } else {
        FIGHTERS.drawSHA(ctx, { ...sha, y: groundY });
      }
      ctx.restore();
    });
  },

  drawGravityArenaFrame(ctx, W, H, G, layout, tiltAbs) {
    const gDir = G.gravityDir || (G.currentTilt >= 0 ? 1 : -1);
    const isMorioh = window.BACKGROUNDS && BACKGROUNDS.current === 'morioh';
    const wallTopY = Math.round(layout.minWallY - 260);
    const wallBotY = Math.round(layout.maxWallY + 260);
    const spanY = wallBotY - wallTopY;
    const activeWallX = gDir === -1 ? layout.leftWallX : layout.rightWallX;
    const ceilWallX = gDir === -1 ? layout.rightWallX : layout.leftWallX;
    const floorDepth = 260;
    const t = Date.now() * 0.004;

    ctx.save();
    ctx.globalAlpha = Math.min(1, tiltAbs * 1.25);

    // 1. Атмосферная глубина и лёгкое изумрудное свечение C-Moon по направлению гравитации
    const atmoGrad = ctx.createLinearGradient(ceilWallX, 0, activeWallX, 0);
    atmoGrad.addColorStop(0, 'rgba(5, 16, 28, 0.28)');
    atmoGrad.addColorStop(0.65, 'rgba(16, 185, 129, 0.05)');
    atmoGrad.addColorStop(1, 'rgba(74, 222, 128, 0.16)');
    ctx.fillStyle = atmoGrad;
    ctx.fillRect(Math.min(leftWallXSafe(layout), rightWallXSafe(layout)), wallTopY, Math.abs(layout.rightWallX - layout.leftWallX), spanY);

    // Лёгкие потоки гравитационной пыли, тянущиеся к новой поверхности пола
    ctx.strokeStyle = 'rgba(74, 222, 128, 0.24)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 12; i++) {
      const sy = layout.minWallY + ((i * 73) % Math.max(120, layout.maxWallY - layout.minWallY));
      const prog = ((t * 0.85 + i * 0.23) % 1);
      const sx = ceilWallX + (activeWallX - ceilWallX) * prog;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx - gDir * 24, sy);
      ctx.stroke();
    }

    // 2. Пропорциональный архитектурный пол на активной стороне (компактная полоса, не перекрывает арену)
    const floorX = gDir === -1 ? activeWallX - floorDepth : activeWallX;
    const deckGrad = ctx.createLinearGradient(activeWallX, 0, activeWallX + gDir * floorDepth, 0);
    if (isMorioh) {
      deckGrad.addColorStop(0, '#3b1d5e');
      deckGrad.addColorStop(0.28, '#23113d');
      deckGrad.addColorStop(1, '#090614');
    } else {
      deckGrad.addColorStop(0, '#1e293b');
      deckGrad.addColorStop(0.28, '#0f172a');
      deckGrad.addColorStop(1, '#050814');
    }
    ctx.fillStyle = deckGrad;
    ctx.fillRect(floorX, wallTopY, floorDepth, spanY);

    // Архитектурные плиты и линии перспективы для визуальной глубины новой поверхности
    ctx.strokeStyle = isMorioh ? 'rgba(253, 224, 71, 0.16)' : 'rgba(56, 189, 248, 0.18)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    for (let py = wallTopY; py <= wallBotY; py += 58) {
      ctx.moveTo(activeWallX, py);
      ctx.lineTo(activeWallX + gDir * floorDepth, py + (py - (layout.midY || H * 0.5)) * 0.14);
    }
    // Продольные полосы глубины
    [22, 54, 96].forEach((d) => {
      ctx.moveTo(activeWallX + gDir * d, wallTopY);
      ctx.lineTo(activeWallX + gDir * d, wallBotY);
    });
    ctx.stroke();

    // Аккуратный светящийся кант нового пола + направляющие метки гравитации
    const edgeCol = (G.gravityDir || 0) !== 0 ? '#4ade80' : '#38bdf8';
    ctx.strokeStyle = edgeCol;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(activeWallX, wallTopY);
    ctx.lineTo(activeWallX, wallBotY);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(activeWallX + gDir * 3.5, wallTopY);
    ctx.lineTo(activeWallX + gDir * 3.5, wallBotY);
    ctx.stroke();

    // Деликатная верхняя граница арены (чтобы не съедать полезный обзор)
    const ceilGrad = ctx.createLinearGradient(ceilWallX, 0, ceilWallX - gDir * 140, 0);
    ceilGrad.addColorStop(0, 'rgba(15, 23, 42, 0.65)');
    ceilGrad.addColorStop(1, 'rgba(7, 11, 25, 0.95)');
    ctx.fillStyle = ceilGrad;
    ctx.fillRect(gDir === -1 ? ceilWallX : ceilWallX - 140, wallTopY, 140, spanY);

    ctx.strokeStyle = 'rgba(74, 222, 128, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ceilWallX, wallTopY);
    ctx.lineTo(ceilWallX, wallBotY);
    ctx.stroke();

    ctx.restore();

    function leftWallXSafe(l) { return l.leftWallX; }
    function rightWallXSafe(l) { return l.rightWallX; }
  },

  drawVsIntro(ctx, W, H, G) {
    const rem = G.vsIntroTimer;
    const elapsed = 3.0 - rem;
    const ease = 1 - Math.pow(1 - Math.min(1, elapsed / 0.35), 3);
    const fadeOut = rem < 0.35 ? (rem / 0.35) : 1;

    const t1 = this.CHAR_THEMES[G.p1.charId] || this.CHAR_THEMES.jolyne;
    const t2 = G.gameMode === 'dummy' ? this.CHAR_THEMES.dummy : (this.CHAR_THEMES[G.enemy.charId] || this.CHAR_THEMES.kira);

    ctx.save();
    ctx.globalAlpha = fadeOut;
    ctx.fillStyle = 'rgba(8, 11, 22, 0.9)';
    ctx.fillRect(0, 0, W, H);

    const gL = ctx.createRadialGradient(W * 0.25, H * 0.5, 10, W * 0.25, H * 0.5, H * 0.58);
    gL.addColorStop(0, t1.bg);
    gL.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gL;
    ctx.fillRect(0, 0, W, H);

    const gR = ctx.createRadialGradient(W * 0.75, H * 0.5, 10, W * 0.75, H * 0.5, H * 0.58);
    gR.addColorStop(0, t2.bg);
    gR.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gR;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(W * 0.53, 0);
    ctx.lineTo(W * 0.47, H);
    ctx.stroke();

    const drawHeroShowcase = (fighter, targetX, baseY, facingDir) => {
      if (!window.FIGHTERS) return;
      const fake = {
        ...fighter,
        x: 0, y: 0, facing: facingDir, onGround: false, anim: 'idle',
        unravel: 0, flash: 0, blocking: false, item: null,
        pucciStage: fighter.pucciStage || 1,
        stand: { ...(fighter.stand || {}), active: true, mode: 1, anim: 'idle', remoteActive: false, bubble: null }
      };
      const sc = Math.max(1.3, Math.min(2.0, H / 390));
      ctx.save();
      ctx.translate(targetX, baseY);
      ctx.scale(sc, sc);
      if (fake.charId === 'kira') {
        if (FIGHTERS.drawKillerQueen) FIGHTERS.drawKillerQueen(ctx, fake);
        if (FIGHTERS.drawKira) FIGHTERS.drawKira(ctx, fake, 0);
      } else if (fake.charId === 'pucci') {
        if (FIGHTERS.drawPucciStand) FIGHTERS.drawPucciStand(ctx, fake);
        if (FIGHTERS.drawPucci) FIGHTERS.drawPucci(ctx, fake);
      } else if (fake.charId === 'dio') {
        if (FIGHTERS.drawTheWorld) FIGHTERS.drawTheWorld(ctx, fake);
        if (FIGHTERS.drawDio) FIGHTERS.drawDio(ctx, fake);
      } else if (fake.charId === 'giorno') {
        if (FIGHTERS.drawGoldExperience) FIGHTERS.drawGoldExperience(ctx, fake);
        if (FIGHTERS.drawGiorno) FIGHTERS.drawGiorno(ctx, fake);
      } else {
        if (FIGHTERS.drawStoneFree) FIGHTERS.drawStoneFree(ctx, fake);
        if (FIGHTERS.drawJolyne) FIGHTERS.drawJolyne(ctx, fake);
      }
      ctx.restore();
    };

    drawHeroShowcase(G.p1, (W * 0.25) - (1 - ease) * 260, Math.round(H * 0.72), 1);
    drawHeroShowcase(G.enemy, (W * 0.75) + (1 - ease) * 260, Math.round(H * 0.72), -1);

    const drawStylizedName = (theme, cx, cy, slideOffset) => {
      ctx.save();
      ctx.translate(cx + slideOffset, cy);

      const fontSize = Math.max(24, Math.min(38, Math.round(W * 0.03)));
      ctx.font = `italic 900 ${fontSize}px sans-serif`;
      const textW = ctx.measureText(theme.name).width;
      const boxW = textW + 46;
      const boxH = fontSize + 34;

      ctx.beginPath();
      ctx.moveTo(-boxW * 0.5 + 14, -boxH * 0.5);
      ctx.lineTo(boxW * 0.5 + 14, -boxH * 0.5);
      ctx.lineTo(boxW * 0.5 - 14, boxH * 0.5);
      ctx.lineTo(-boxW * 0.5 - 14, boxH * 0.5);
      ctx.closePath();

      ctx.fillStyle = theme.bg;
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = theme.border;
      ctx.stroke();

      const tGrad = ctx.createLinearGradient(-textW * 0.5, -fontSize * 0.5, textW * 0.5, fontSize * 0.5);
      tGrad.addColorStop(0, theme.c1);
      tGrad.addColorStop(0.55, theme.c2);
      tGrad.addColorStop(1, theme.c3);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#090d16';
      ctx.strokeText(theme.name, 0, -5);
      ctx.fillStyle = tGrad;
      ctx.fillText(theme.name, 0, -5);

      ctx.font = `800 ${Math.max(11, Math.round(fontSize * 0.38))}px sans-serif`;
      ctx.fillStyle = theme.c1;
      ctx.fillText(`★ ${theme.stand} ★`, 0, fontSize * 0.52);

      ctx.restore();
    };

    const bannerY = Math.round(H * 0.85);
    drawStylizedName(t1, W * 0.25, bannerY, -(1 - ease) * 180);
    drawStylizedName(t2, W * 0.75, bannerY, (1 - ease) * 180);

    ctx.save();
    ctx.translate(W * 0.5, H * 0.48);
    const pulse = 1 + Math.sin(elapsed * 8) * 0.06;
    ctx.scale(pulse, pulse);
    ctx.font = 'italic 900 62px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 9;
    ctx.strokeText('VS', 0, 0);
    ctx.fillStyle = '#fde047';
    ctx.fillText('VS', 0, 0);
    ctx.restore();

    ctx.restore();
  },

  drawItemModel(ctx, type, cx, cy, opts = {}) {
    const rot = opts.rot || 0;
    const scale = opts.scale || 1;
    const showShadow = Boolean(opts.shadow);

    ctx.save();
    if (showShadow) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
      ctx.beginPath();
      if (type === 'crate') {
        ctx.ellipse(cx + 2, cy + 18 * scale, 22 * scale, 5.5 * scale, 0, 0, Math.PI * 2);
      } else {
        ctx.ellipse(cx + 1, cy + 7.5 * scale, 14 * scale, 3.6 * scale, 0, 0, Math.PI * 2);
      }
      ctx.fill();
    }

    if (opts.motionBlur && type === 'brick') {
      const vx = opts.vx || 0;
      const vy = opts.vy || 0;
      const spd = Math.hypot(vx, vy);
      if (spd > 200) {
        const dx = (vx / spd) * 26;
        const dy = (vy / spd) * 26;
        const trail = ctx.createLinearGradient(cx, cy, cx - dx, cy - dy);
        trail.addColorStop(0, 'rgba(224, 122, 95, 0.45)');
        trail.addColorStop(1, 'rgba(224, 122, 95, 0)');
        ctx.strokeStyle = trail;
        ctx.lineWidth = 9 * scale;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx - dx, cy - dy);
        ctx.stroke();
      }
    }

    ctx.translate(cx, cy);
    if (rot) ctx.rotate(rot);
    if (scale !== 1) ctx.scale(scale, scale);

    if (type === 'crate') {
      // Объёмный 3D-деревянный ящик: верхняя грань, правый срез, передняя рама, доски, диагональная рейка, гвозди и сколы
      const w = 32;
      const h = 30;
      const hw = w * 0.5;
      const hh = h * 0.5;
      const dX = 6;
      const dY = -5.5;

      // Верхняя 3D-грань
      const topGrad = ctx.createLinearGradient(-hw, -hh + dY, hw + dX, -hh);
      topGrad.addColorStop(0, '#e3b06b');
      topGrad.addColorStop(1, '#c48947');
      ctx.fillStyle = topGrad;
      ctx.strokeStyle = '#3b210d';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-hw, -hh);
      ctx.lineTo(-hw + dX, -hh + dY);
      ctx.lineTo(hw + dX, -hh + dY);
      ctx.lineTo(hw, -hh);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Швы досок на верхней грани
      ctx.strokeStyle = 'rgba(59, 33, 13, 0.5)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-hw + dX * 0.45, -hh + dY * 0.45);
      ctx.lineTo(hw + dX * 0.45, -hh + dY * 0.45);
      ctx.stroke();

      // Правая боковая 3D-грань (в тени)
      const sideGrad = ctx.createLinearGradient(hw, -hh, hw + dX, hh);
      sideGrad.addColorStop(0, '#8c5323');
      sideGrad.addColorStop(1, '#633814');
      ctx.fillStyle = sideGrad;
      ctx.strokeStyle = '#3b210d';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(hw, -hh);
      ctx.lineTo(hw + dX, -hh + dY);
      ctx.lineTo(hw + dX, hh + dY);
      ctx.lineTo(hw, hh);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Передняя грань: основа с горизонтальными досками
      const frontGrad = ctx.createLinearGradient(-hw, -hh, hw, hh);
      frontGrad.addColorStop(0, '#c98e4e');
      frontGrad.addColorStop(0.5, '#b27438');
      frontGrad.addColorStop(1, '#8f5926');
      ctx.fillStyle = frontGrad;
      ctx.fillRect(-hw, -hh, w, h);

      // Горизонтальные стыки досок и текстура древесины
      ctx.strokeStyle = 'rgba(59, 33, 13, 0.58)';
      ctx.lineWidth = 1.1;
      [-5, 5].forEach((py) => {
        ctx.beginPath();
        ctx.moveTo(-hw + 3, py);
        ctx.lineTo(hw - 3, py);
        ctx.stroke();
      });

      // Тонкие волокна дерева
      ctx.strokeStyle = 'rgba(74, 43, 19, 0.34)';
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(-hw + 4, -9); ctx.quadraticCurveTo(0, -10.5, hw - 4, -8.5);
      ctx.moveTo(-hw + 4, 0.5); ctx.quadraticCurveTo(-2, 2.2, hw - 4, -0.5);
      ctx.moveTo(-hw + 4, 9.5); ctx.quadraticCurveTo(3, 8, hw - 4, 10.2);
      ctx.stroke();

      // Диагональная усиливающая доска
      ctx.save();
      ctx.beginPath();
      ctx.rect(-hw + 3.5, -hh + 3.5, w - 7, h - 7);
      ctx.clip();
      ctx.strokeStyle = '#9a6029';
      ctx.lineWidth = 6.2;
      ctx.beginPath();
      ctx.moveTo(-hw + 2, hh - 2);
      ctx.lineTo(hw - 2, -hh + 2);
      ctx.stroke();
      ctx.strokeStyle = '#d8a15d';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-hw + 1, hh - 4.8);
      ctx.lineTo(hw - 4.8, -hh + 1);
      ctx.stroke();
      ctx.strokeStyle = '#4a2b13';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-hw + 4.8, hh - 1);
      ctx.lineTo(hw - 1, -hh + 4.8);
      ctx.stroke();
      ctx.restore();

      // Наружная деревянная рама
      ctx.strokeStyle = '#c88d4c';
      ctx.lineWidth = 3.4;
      ctx.strokeRect(-hw + 1.8, -hh + 1.8, w - 3.6, h - 3.6);

      // Контур, лёгкая потёртость внизу и небольшой скол угла
      ctx.fillStyle = 'rgba(42, 22, 8, 0.25)';
      ctx.fillRect(-hw + 1, hh - 5, w - 2, 4);
      ctx.strokeStyle = '#3b210d';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-hw, -hh, w, h);

      // Металлические уголки и шляпки гвоздей
      const nails = [
        [-hw + 3.2, -hh + 3.2],
        [hw - 3.2, -hh + 3.2],
        [-hw + 3.2, hh - 3.2],
        [hw - 3.2, hh - 3.2]
      ];
      nails.forEach(([nx, ny]) => {
        ctx.fillStyle = '#334155';
        ctx.beginPath();
        ctx.arc(nx, ny, 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(nx - 0.5, ny - 0.6, 0.8, 0.8);
      });

      // Небольшая трещина для естественности
      ctx.strokeStyle = 'rgba(40, 20, 8, 0.72)';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(-hw + 7, -hh);
      ctx.lineTo(-hw + 9.5, -hh + 5.5);
      ctx.lineTo(-hw + 8, -hh + 8);
      ctx.stroke();
    } else if (type === 'brick') {
      // Реалистичный обожжённый 3D-кирпич со сколом, неровностями и технологическими выемками
      const w = 22;
      const h = 10;
      const hw = w * 0.5;
      const hh = h * 0.5;
      const dX = 4.2;
      const dY = -3.8;

      // Верхняя грань кирпича
      const topGrad = ctx.createLinearGradient(-hw, -hh + dY, hw + dX, -hh);
      topGrad.addColorStop(0, '#de6f50');
      topGrad.addColorStop(0.6, '#c25136');
      topGrad.addColorStop(1, '#a93e27');
      ctx.fillStyle = topGrad;
      ctx.strokeStyle = '#3b120b';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(-hw, -hh);
      ctx.lineTo(-hw + dX, -hh + dY);
      ctx.lineTo(hw + dX - 1.5, -hh + dY);
      ctx.lineTo(hw + dX, -hh + dY + 1.5);
      ctx.lineTo(hw, -hh);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Углубления (технологические выемки) на верхней поверхности кирпича
      ctx.fillStyle = 'rgba(72, 20, 11, 0.45)';
      ctx.beginPath();
      ctx.ellipse(-2.5, -hh + dY * 0.5, 3.2, 1.1, 0, 0, Math.PI * 2);
      ctx.ellipse(5.5, -hh + dY * 0.5, 3.2, 1.1, 0, 0, Math.PI * 2);
      ctx.fill();

      // Правая боковая грань (тёмный обожжённый срез)
      ctx.fillStyle = '#6e2114';
      ctx.strokeStyle = '#3b120b';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(hw, -hh);
      ctx.lineTo(hw + dX, -hh + dY + 1.5);
      ctx.lineTo(hw + dX, hh + dY);
      ctx.lineTo(hw, hh);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Передняя грань со слегка неровным сколотым углом
      const frontGrad = ctx.createLinearGradient(-hw, -hh, hw, hh);
      frontGrad.addColorStop(0, '#b9442c');
      frontGrad.addColorStop(0.55, '#9d331f');
      frontGrad.addColorStop(1, '#7a2214');
      ctx.fillStyle = frontGrad;
      ctx.beginPath();
      ctx.moveTo(-hw, -hh);
      ctx.lineTo(hw - 1.2, -hh);
      ctx.lineTo(hw, -hh + 1.6);
      ctx.lineTo(hw, hh);
      ctx.lineTo(-hw + 1.6, hh);
      ctx.lineTo(-hw, hh - 1.6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Пористая фактура обожжённой глины, подпалины и микротрещина
      ctx.fillStyle = 'rgba(65, 18, 10, 0.42)';
      ctx.fillRect(-hw + 3, -1.5, 3.2, 2.1);
      ctx.fillRect(2.5, 1.0, 4.0, 2.0);
      ctx.fillStyle = 'rgba(238, 168, 130, 0.45)';
      ctx.fillRect(-hw + 8, -3.2, 2.2, 1.4);
      ctx.fillRect(5.2, -2.5, 1.8, 1.3);

      ctx.strokeStyle = 'rgba(54, 15, 8, 0.72)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(-1, -hh);
      ctx.lineTo(0.4, -0.5);
      ctx.lineTo(-0.8, 2.2);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#adb5bd';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1.3;
      ctx.fillRect(-10, -5, 20, 10);
      ctx.strokeRect(-10, -5, 20, 10);
    }

    ctx.restore();
  },

  drawScene(ctx, W, H, G) {
    this.ensurePerfOptimizations(ctx);

    if (G.mode !== 'play') {
      ctx.fillStyle = '#0a0614';
      ctx.fillRect(0, 0, W, H);
      this.setIntroUiHidden(false);
      return;
    }

    const { p1, enemy, groundY } = G;
    if (!p1 || !enemy) return;

    ctx.save();
    if (window.EFFECTS) EFFECTS.applyCamera(ctx);

    const targetTilt = (G.gravityDir || 0) * (Math.PI / 2);
    G.currentTilt = (G.currentTilt || 0) + (targetTilt - (G.currentTilt || 0)) * 0.14;
    if (Math.abs(targetTilt - G.currentTilt) < 0.002) G.currentTilt = targetTilt;
    const tiltAbs = Math.abs(Math.sin(G.currentTilt));
    const layout = G.getGravityLayout ? G.getGravityLayout(W, H) : {
      scale: 0.84,
      leftWallX: Math.max(56, Math.round(W * 0.18)),
      rightWallX: Math.min(W - 56, Math.round(W * 0.82)),
      minWallY: 76,
      maxWallY: groundY - 12,
      midY: H * 0.45,
      camOffsetY: -36
    };
    const curScale = 1 + (layout.scale - 1) * tiltAbs;
    const camOffY = layout.camOffsetY * tiltAbs;
    const camOffX = Math.sin(G.currentTilt) * layout.scale * (layout.midY - H * 0.5);

    const camZoom = G.dioCamZoom || 0;
    if (Math.abs(G.currentTilt) > 0.003) {
      ctx.fillStyle = '#0a0614';
      ctx.fillRect(0, 0, W, H);
      ctx.translate(W / 2 + camOffX, H / 2 + camOffY);
      ctx.rotate(G.currentTilt);
      ctx.scale(curScale, curScale);
      ctx.translate(-W / 2, -H / 2);
    } else if (camZoom > 0.002) {
      // Кинематографичный лёгкий зум камеры во время сцены Поглощения крови Джозефа
      const focusFighter = (p1.dioBlood ? p1 : (enemy.dioBlood ? enemy : p1));
      const fx = Math.max(W * 0.22, Math.min(W * 0.78, focusFighter.x));
      const fy = Math.max(H * 0.35, Math.min(H * 0.75, focusFighter.y - 75));
      const zScale = 1 + camZoom;
      ctx.translate(W * 0.5, H * 0.5);
      ctx.scale(zScale, zScale);
      ctx.translate(-fx, -fy);
    }

    const tsActive = Boolean(G.timeStop && G.timeStop.active);
    const tsOwner = tsActive ? G.timeStop.owner : null;

    if (window.BACKGROUNDS) {
      BACKGROUNDS.draw(ctx, W, H, G);
    } else {
      const gradKey = `${groundY}`;
      if (!this._bgGradCache || this._bgGradKey !== gradKey) {
        this._bgGradKey = gradKey;
        this._bgGradCache = ctx.createLinearGradient(0, 0, 0, groundY);
        this._bgGradCache.addColorStop(0, '#131829');
        this._bgGradCache.addColorStop(1, '#232c47');
      }
      ctx.fillStyle = this._bgGradCache;
      ctx.fillRect(0, 0, W, groundY);
      ctx.fillStyle = '#1b2030';
      ctx.fillRect(0, groundY, W, H - groundY);
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, groundY); ctx.lineTo(W, groundY); ctx.stroke();
    }

    if (tiltAbs > 0.03) {
      this.drawGravityArenaFrame(ctx, W, H, G, layout, tiltAbs);
    }

    if (window.EFFECTS && EFFECTS.drawPucciWorldObjects) {
      EFFECTS.drawPucciWorldObjects(ctx, G, W, groundY);
    }
    this.drawWorldSHAs(ctx, G, W, H, groundY, curScale);

    if (G.droppedDisc) {
      ctx.save();
      ctx.translate(G.droppedDisc.x, groundY - 8 + Math.sin(Date.now() * 0.01) * 3);
      ctx.fillStyle = '#e2e8f0';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath(); ctx.arc(0, 0, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    for (const it of G.items) {
      if (!it.taken && !it.beingPickedUp) {
        const halfH = it.type === 'crate' ? 18 : 7;
        this.drawItemModel(ctx, it.type, it.x, it.y - halfH, { shadow: true });
      }
    }
    [p1, enemy].forEach((f) => {
      if (f && f.pickup && f.pickup.item) {
        this.drawItemModel(ctx, f.pickup.type, f.pickup.curX, f.pickup.curY, {
          rot: f.pickup.rot || 0,
          shadow: f.pickup.curY > groundY - 26
        });
      }
    });
    if (p1.stand.mine) { ctx.fillStyle = '#ffbe0b'; ctx.beginPath(); ctx.arc(p1.stand.mine.x, groundY - 3, 8, Math.PI, 0); ctx.fill(); }
    if (enemy.stand.mine) { ctx.fillStyle = '#ff006e'; ctx.beginPath(); ctx.arc(enemy.stand.mine.x, groundY - 3, 8, Math.PI, 0); ctx.fill(); }

    const renderFighterModel = (targetCtx, fighter, liftVal) => {
      if (fighter.charId === 'kira') {
        FIGHTERS.drawKira(targetCtx, fighter, liftVal);
        FIGHTERS.drawKillerQueen(targetCtx, fighter);
      } else if (fighter.charId === 'pucci') {
        if (FIGHTERS.drawPucci) {
          FIGHTERS.drawPucci(targetCtx, fighter);
          FIGHTERS.drawPucciStand(targetCtx, fighter);
        }
      } else if (fighter.charId === 'dio') {
        if (FIGHTERS.drawDio) {
          FIGHTERS.drawDio(targetCtx, fighter);
          if (FIGHTERS.drawTheWorld) FIGHTERS.drawTheWorld(targetCtx, fighter);
        }
      } else if (fighter.charId === 'giorno') {
        if (FIGHTERS.drawGiorno) {
          FIGHTERS.drawGiorno(targetCtx, fighter);
          if (FIGHTERS.drawGoldExperience) FIGHTERS.drawGoldExperience(targetCtx, fighter);
        }
      } else {
        FIGHTERS.drawJolyne(targetCtx, fighter);
        FIGHTERS.drawStoneFree(targetCtx, fighter);
      }
    };

    const drawFighterWithKo = (fighter, liftVal) => {
      ctx.save();
      const isInverted = (fighter.cmoonInvertTimer || 0) > 0;
      const isSleepingInGoo = (fighter.wsSleepTimer || 0) > 0;

      if (fighter.hp <= 0) {
        ctx.save();
        const poolGrad = ctx.createRadialGradient(fighter.x, groundY + 1, 4, fighter.x, groundY + 1, 58);
        poolGrad.addColorStop(0, 'rgba(120, 0, 0, 0.92)');
        poolGrad.addColorStop(0.65, 'rgba(193, 18, 31, 0.78)');
        poolGrad.addColorStop(1, 'rgba(193, 18, 31, 0)');
        ctx.fillStyle = poolGrad;
        ctx.beginPath();
        ctx.ellipse(fighter.x + fighter.facing * 12, groundY + 1, 58, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.translate(fighter.x, groundY - 12);
        ctx.rotate(-fighter.facing * (Math.PI / 2));
        ctx.translate(-fighter.x, -fighter.y);
      } else if (fighter.suspended > 0) {
        const gDir = G.gravityDir || 0;
        const maxSusp = fighter.suspendedMax || 3.1;
        const elapsed = Math.max(0, maxSusp - fighter.suspended);
        const rawT = Math.min(1, elapsed / 0.45);
        const liftEase = 1 - Math.pow(1 - rawT, 3);
        const flipAngle = liftEase * Math.PI;
        const struggleWobble = rawT < 1 ? Math.sin(elapsed * 32) * (1 - rawT) * 7 : Math.sin(Date.now() * 0.008) * 1.5;

        if (gDir !== 0) {
          const startCenterX = fighter.x - gDir * 65;
          const endCenterX = fighter.x - gDir * 120;
          const cx = startCenterX + (endCenterX - startCenterX) * liftEase;
          const cy = fighter.y + struggleWobble;
          ctx.translate(cx, cy);
          ctx.rotate(-gDir * (Math.PI / 2) + flipAngle);
          ctx.translate(-fighter.x, -(fighter.y - 65));
        } else {
          const startCenterY = fighter.y - 65;
          const endCenterY = groundY - 120;
          const cy = startCenterY + (endCenterY - startCenterY) * liftEase;
          ctx.translate(fighter.x + struggleWobble, cy);
          ctx.rotate(flipAngle);
          ctx.translate(-fighter.x, -(fighter.y - 65));
        }
      } else {
        // Плавная синхронизация ориентации модели бойца (включая летающего Пуччи) с поворотом камеры гравитации
        const modelTilt = -(G.currentTilt || 0) + (fighter.flyLean || 0);
        if (Math.abs(modelTilt) > 0.002) {
          ctx.translate(fighter.x, fighter.y);
          ctx.rotate(modelTilt);
          ctx.translate(-fighter.x, -fighter.y);
        }

        if (fighter.choke > 0) {
          const tChoke = Date.now() * 0.036;
          const resist = 1 + (fighter.chokeBonusTotal || 0) * 1.3;
          const thrashX = Math.sin(tChoke * 1.35) * 4.5 * resist;
          const crouchY = 7 + Math.abs(Math.sin(tChoke * 0.9)) * 4.5;
          const bendAng = fighter.facing * (0.16 + Math.sin(tChoke * 1.15) * 0.11 * resist);
          ctx.translate(fighter.x + thrashX, fighter.y + crouchY);
          ctx.rotate(bendAng);
          ctx.scale(1 + Math.sin(tChoke * 2) * 0.03, 0.93);
          ctx.translate(-fighter.x, -fighter.y);
        }

        // Реакция противника на удар Знаком и на каждый удар Шквала
        if ((fighter.dioSignHitStun || 0) > 0) {
          const stAmt = Math.min(1, fighter.dioSignHitStun / 0.35);
          const jitter = Math.sin(Date.now() * 0.07) * 4 * stAmt;
          ctx.translate(fighter.x + jitter, fighter.y);
          ctx.rotate(-fighter.facing * 0.24 * stAmt);
          ctx.translate(-fighter.x, -fighter.y);
        }

        // Продавливание противника под асфальтоукладчиком Road Roller
        if ((fighter.roadRollerTrapped || 0) > 0) {
          const crushFrac = Math.max(0, Math.min(1, 1 - fighter.roadRollerTrapped / 6.0));
          const squashY = Math.max(0.28, 0.62 - crushFrac * 0.34);
          ctx.translate(fighter.x, groundY);
          ctx.scale(1.14 + crushFrac * 0.18, squashY);
          ctx.translate(-fighter.x, -groundY);
        }

        if (isInverted) {
          const tPulse = Date.now() * 0.025;
          const scalePulse = 1 + Math.sin(tPulse) * 0.04;
          ctx.translate(fighter.x + (Math.random() - 0.5) * 6, fighter.y);
          ctx.scale(scalePulse, 1 - (scalePulse - 1) * 0.6);
          ctx.translate(-fighter.x, -fighter.y);
        }

        if (isSleepingInGoo) {
          ctx.beginPath();
          ctx.rect(fighter.x - 140, fighter.y - 240, 280, 242);
          ctx.clip();

          const tGoo = Date.now() * 0.008;
          const sink = Math.min(1, (5.0 - fighter.wsSleepTimer) / 1.2) * 18;
          ctx.translate(fighter.x, fighter.y + sink);
          ctx.rotate(Math.sin(tGoo) * 0.14);
          ctx.translate(-fighter.x, -fighter.y);
        }
      }

      if (isInverted && fighter.hp > 0) {
        const buf = this.getTintBuffer();
        const bctx = buf.getContext('2d');
        bctx.clearRect(0, 0, buf.width, buf.height);
        bctx.save();
        bctx.translate(130 - fighter.x, 220 - fighter.y);
        renderFighterModel(bctx, fighter, liftVal);
        bctx.restore();

        bctx.save();
        bctx.globalCompositeOperation = 'source-atop';
        const meatGrad = bctx.createLinearGradient(0, 50, 0, 220);
        meatGrad.addColorStop(0, 'rgba(220, 38, 38, 0.78)');
        meatGrad.addColorStop(0.5, 'rgba(185, 28, 28, 0.85)');
        meatGrad.addColorStop(1, 'rgba(127, 29, 29, 0.88)');
        bctx.fillStyle = meatGrad;
        bctx.fillRect(0, 0, buf.width, buf.height);
        bctx.restore();

        ctx.drawImage(buf, fighter.x - 130, fighter.y - 220);
      } else {
        renderFighterModel(ctx, fighter, liftVal);
      }
      ctx.restore();

      if (window.EFFECTS && EFFECTS.drawPucciDebuffs) {
        ctx.save();
        if (Math.abs(G.currentTilt || 0) > 0.002) {
          ctx.translate(fighter.x, fighter.y);
          ctx.rotate(-(G.currentTilt || 0));
          ctx.translate(-fighter.x, -fighter.y);
        }
        EFFECTS.drawPucciDebuffs(ctx, fighter);
        ctx.restore();
      }
    };

    const drawFighterLayer = (fighter, isDummyEnemy) => {
      // Асфальтоукладчик Дио рисуется прямо под ним (целый, с лужей крови под катком)
      if (fighter.dioRoadRoller && ['drop', 'hover', 'resume', 'crush'].includes(fighter.dioRoadRoller.phase)) {
        if (window.FIGHTERS && FIGHTERS.drawRoadRoller) {
          FIGHTERS.drawRoadRoller(ctx, fighter.dioRoadRoller);
        }
      }

      if (isDummyEnemy) {
        ctx.save();
        if (fighter.suspended > 0) {
          const maxSusp = fighter.suspendedMax || 3.1;
          const elapsed = Math.max(0, maxSusp - fighter.suspended);
          const rawT = Math.min(1, elapsed / 0.45);
          const liftEase = 1 - Math.pow(1 - rawT, 3);
          const startCenterY = groundY - 62;
          const endCenterY = groundY - 120;
          const cy = startCenterY + (endCenterY - startCenterY) * liftEase;
          ctx.translate(fighter.x, cy);
          ctx.rotate(liftEase * Math.PI);
          ctx.translate(-fighter.x, -(groundY - 62));
        } else if (fighter.choke > 0) {
          const tChoke = Date.now() * 0.036;
          const thrashX = Math.sin(tChoke * 1.35) * 5;
          ctx.translate(fighter.x + thrashX, groundY);
          ctx.rotate(Math.sin(tChoke * 1.15) * 0.14);
          ctx.translate(-fighter.x, -groundY);
        } else if ((fighter.roadRollerTrapped || 0) > 0) {
          const crushFrac = Math.max(0, Math.min(1, 1 - fighter.roadRollerTrapped / 6.0));
          ctx.translate(fighter.x, groundY);
          ctx.scale(1.15, Math.max(0.30, 0.65 - crushFrac * 0.34));
          ctx.translate(-fighter.x, -groundY);
        }
        ctx.strokeStyle = '#6c757d'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(fighter.x, 0); ctx.lineTo(fighter.x, groundY - 125); ctx.stroke();
        ctx.fillStyle = fighter.flash > 0 ? '#fff' : '#d62828'; ctx.beginPath(); ctx.roundRect(fighter.x - 22, groundY - 125, 44, 105, 16); ctx.fill();
        ctx.restore();
      } else {
        const fLift = fighter.stand && fighter.stand.btdPhase === 1 ? 110 : 0;
        drawFighterWithKo(fighter, fLift);
      }

      // Предупреждение у края экрана, пока Дио готовится вылететь со Знаком
      if (fighter.dioSign && fighter.dioSign.phase === 'wait') {
        const sgGDir = G.gravityDir || 0;
        ctx.save();
        if (sgGDir !== 0) {
          const wallX = sgGDir === -1 ? layout.leftWallX : layout.rightWallX;
          const warnY = fighter.dioSign.edge === -1
            ? (sgGDir === 1 ? layout.maxWallY - 24 : layout.minWallY + 24)
            : (sgGDir === 1 ? layout.minWallY + 24 : layout.maxWallY - 24);
          ctx.translate(wallX - sgGDir * 115, warnY);
          ctx.rotate(-G.currentTilt);
        } else {
          const warnX = fighter.dioSign.edge === -1 ? 46 : W - 46;
          ctx.translate(warnX, groundY - 115);
        }
        ctx.font = '900 18px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#facc15';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 4;
        const txt = fighter.dioSign.edge === -1 ? '⚠ 🛑 →' : '← 🛑 ⚠';
        ctx.strokeText(txt, 0, 0);
        ctx.fillText(txt, 0, 0);
        ctx.restore();
      }
    };

    const drawWorldOverlays = () => {
      if (window.EFFECTS) {
        EFFECTS.drawChokeStrings(ctx, p1, enemy);
        EFFECTS.drawJolyneCocoon(ctx, enemy, groundY);
        if (G.gameMode === 'dummy' && EFFECTS.drawPucciDebuffs) EFFECTS.drawPucciDebuffs(ctx, enemy);
        EFFECTS.drawChokeStrings(ctx, enemy, p1);
        EFFECTS.drawJolyneCocoon(ctx, p1, groundY);
      }
      const drawBubble = (b) => {
        if (!b) return;
        ctx.save(); ctx.fillStyle = 'rgba(128,237,153,0.35)'; ctx.strokeStyle = '#80ed99'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(b.x, b.y, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore();
      };
      drawBubble(p1.stand.bubble);
      drawBubble(enemy.stand.bubble);

      for (let i = 0; i < G.projectiles.length; i++) {
        const pr = G.projectiles[i];
        if (pr.type === 'bullet') {
          ctx.fillStyle = '#fde047';
          ctx.fillRect(pr.x - 9, pr.y - 2.5, 18, 5);
        } else {
          this.drawItemModel(ctx, pr.type, pr.x, pr.y, {
            rot: pr.rot || 0,
            motionBlur: pr.type === 'brick',
            vx: pr.vx,
            vy: pr.vy
          });
        }
      }
      if (window.FIGHTERS && FIGHTERS.drawGiornoWorldEntities) {
        FIGHTERS.drawGiornoWorldEntities(ctx, G, W, H, groundY, layout);
      }
    };

    if (tsActive) {
      // 1. Рисуем замороженного противника и замороженные мировые объекты
      if (tsOwner === enemy) {
        drawFighterLayer(p1, false);
      } else {
        drawFighterLayer(enemy, G.gameMode === 'dummy');
      }
      drawWorldOverlays();

      // 2. Единый аппаратно-ускоренный GPU-проход серого экрана (0 CPU ctx.filter, стабильные 60 FPS!)
      ctx.save();
      if (ctx.setTransform) ctx.setTransform(1, 0, 0, 1, 0, 0);
      const cw = ctx.canvas ? ctx.canvas.width : W;
      const ch = ctx.canvas ? ctx.canvas.height : H;
      ctx.globalCompositeOperation = 'saturation';
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, cw, ch);
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
      ctx.fillRect(0, 0, cw, ch);
      ctx.restore();

      // 3. Рисуем активного владельца ОВ (Дио + The World + Road Roller) поверх серого мира в полном цвете!
      if (tsOwner === enemy) {
        drawFighterLayer(enemy, G.gameMode === 'dummy');
      } else {
        drawFighterLayer(p1, false);
      }
    } else {
      drawFighterLayer(enemy, G.gameMode === 'dummy');
      drawFighterLayer(p1, false);
      drawWorldOverlays();
    }

    // Целый асфальтоукладчик после ульты (остаётся на карте поверх поверженного врага или плавно исчезает целым)
    if (G.dioRoadRollerRemnant && window.FIGHTERS && FIGHTERS.drawRoadRoller) {
      FIGHTERS.drawRoadRoller(ctx, G.dioRoadRollerRemnant);
    }

    if (G.dioKnives && G.dioKnives.length > 0 && window.FIGHTERS && FIGHTERS.drawDioKnife) {
      for (let i = 0; i < G.dioKnives.length; i++) {
        FIGHTERS.drawDioKnife(ctx, G.dioKnives[i]);
      }
    }

    if (G.dioJosephBody && window.FIGHTERS && FIGHTERS.drawJosephBody) {
      FIGHTERS.drawJosephBody(ctx, G.dioJosephBody.x, G.dioJosephBody.y, 1, G.dioJosephBody.rot);
    }

    if (window.EFFECTS) EFFECTS.draw(ctx);

    if (G.giornoSlowState && G.giornoSlowState.active) {
      ctx.save();
      ctx.fillStyle = 'rgba(139, 92, 246, 0.14)';
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }

    if (G.gerLoop && G.gerLoop.active && window.FIGHTERS && FIGHTERS.drawGerLoopOverlay) {
      FIGHTERS.drawGerLoopOverlay(ctx, W, H, G);
    }

    // Визуальные эффекты Остановки Времени (световая волна, обратная волна, отмотка времени)
    if (window.EFFECTS && EFFECTS.drawTimeStopEffects) {
      EFFECTS.drawTimeStopEffects(ctx, W, H, G);
    }

    // Индикатор спасения от Road Roller (25 нажатий за 6 секунд)
    [p1, enemy].forEach((victim) => {
      if (!victim || (victim.roadRollerTrapped || 0) <= 0) return;
      const clicks = victim.roadRollerClicks || 0;
      const req = victim.roadRollerReq || 25;
      const pct = Math.max(0, Math.min(1, clicks / req));
      const bx = Math.max(150, Math.min(W - 150, victim.x));
      const by = Math.max(96, groundY - 245);

      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(bx - 135, by - 36, 270, 62, 10);
      ctx.fill();
      ctx.stroke();

      ctx.font = '900 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fef08a';
      ctx.fillText(`⚔️ ЖМИ АТАКУ [J / K]: ${clicks} / ${req} (${victim.roadRollerTrapped.toFixed(1)}с)`, bx, by - 14);

      ctx.fillStyle = '#1e293b';
      ctx.fillRect(bx - 115, by, 230, 14);
      const barGrad = ctx.createLinearGradient(bx - 115, by, bx + 115, by);
      barGrad.addColorStop(0, '#ef4444');
      barGrad.addColorStop(0.6, '#facc15');
      barGrad.addColorStop(1, '#22c55e');
      ctx.fillStyle = barGrad;
      ctx.fillRect(bx - 115, by, 230 * pct, 14);
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(bx - 115, by, 230, 14);
      ctx.restore();
    });

    let whiteAlpha = G.mihFlashAlpha || 0;
    [p1, enemy].forEach((f) => {
      if (!f || !f.stand) return;
      if (f.stand.btdPhase === 1 && f.stand.btdTimer <= 0.65) {
        whiteAlpha = Math.max(whiteAlpha, 1 - (f.stand.btdTimer / 0.65));
      } else if (f.stand.btdPhase === 0 && f.stand.btdLock > 7.2 && f.stand.btdLock <= 8.0) {
        whiteAlpha = Math.max(whiteAlpha, (f.stand.btdLock - 7.2) / 0.8);
      }
    });
    if (whiteAlpha > 0) {
      ctx.save();
      ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(1, whiteAlpha)})`;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }

    if (p1.hp <= 0 || enemy.hp <= 0) {
      ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = p1.hp > 0 ? '#52b788' : '#e63946'; ctx.font = 'bold 34px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(p1.hp > 0 ? 'ПОБЕДА!' : 'ПОРАЖЕНИЕ', W / 2, H / 2 - 20);
    }
    ctx.restore();

    if ((G.vsIntroTimer || 0) > 0) {
      this._introUiWasHidden = true;
      this.setIntroUiHidden(true);
      this.drawVsIntro(ctx, W, H, G);
    } else if (this._introUiWasHidden) {
      this._introUiWasHidden = false;
      this.setIntroUiHidden(false);
    }
  }
};
