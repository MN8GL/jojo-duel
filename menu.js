window.MENU = {
  mode: 'bot',
  selectedChar: null,
  skillsOpen: false,
  myReady: false,
  oppReady: false,
  oppChar: null,

  SKILLS: {
    jolyne: [
      { key: 'Q', name: 'Stone Free', desc: 'Призывает стенд для мощных ударов и доступа к способностям.' },
      { key: 'U', name: 'Удушье нитями', desc: 'Связывает врага нитями на 2.2с (до 4.5с при сопротивлении) и наносит урон.' },
      { key: 'I', name: 'Расщепление в нити', desc: 'Даёт неуязвимость к ударам на 2.2с.' },
      { key: 'E', name: 'Захват нитями', desc: 'Притягивает предметы с большого расстояния при активном стенде.' },
      { key: 'O / R', name: 'ORA ORA RUSH (Ульта)', desc: 'Подвешивает врага в кокон и обрушивает шквал ударов (нужно 10 попаданий).' }
    ],
    kira: [
      { key: 'Q', name: 'Killer Queen (Режим 1)', desc: 'Призывает стенд для ближнего боя, установки мин и пузырей.' },
      { key: 'U', name: 'Первая бомба (Мина)', desc: 'Ставит наземную мину; повторное нажатие взрывает и отбрасывает врага.' },
      { key: 'I', name: 'Воздушный пузырь', desc: 'Выпускает управляемый (W/S) взрывной пузырь с огромным уроном.' },
      { key: 'X', name: 'Sheer Heart Attack (Режим 2)', desc: 'Автономный танк преследует врага и взрывается (можно перепрыгнуть).' },
      { key: 'O / R', name: 'Bites the Dust (Ульта)', desc: 'Откатывает время назад, взлетает со смехом на 5с и взрывает врага через 13с (30 попаданий).' }
    ],
    pucci: [
      { key: 'Q', name: 'Whitesnake (Стадия 1)', desc: 'Стенд на 15с. Урон ниже на 5, при подлёте стенд можно сбить (200 урона).' },
      { key: 'X', name: 'Подлёт-комбо (WS)', desc: 'Стенд подлетает к врагу и наносит серию ударов (КД 5с).' },
      { key: 'U', name: 'Диск / Гравитация / Рывок', desc: 'WS: забирает диск стенда (КД 10с). C-Moon: поворот арены на 90° и падение машин/ящиков (КД 16с). MIH (с 14с): рывок шаром по углам карты (КД 4с).' },
      { key: 'I', name: 'Пистолет / Полёт', desc: 'WS: 2 выстрела по 90 урона (КД 7с). C-Moon: свободный полёт на 3с (КД 10с).' },
      { key: 'O / R', name: 'Сон / Грави-удар (Ульта)', desc: 'WS (25 ударов): усыпляет в жиже — нужно 20 нажатий за 5с, иначе 450 урона. C-Moon (20 ударов): 3 удара об землю по 180 урона.' },
      { key: '★', name: 'Эволюция стенда', desc: 'Кость Дио -> точка -> 7с -> Зелёный Ребёнок (C-Moon, 1500 HP, 110 урона рукой = выворот на 150). Луч в небе -> полёт вверх (Made in Heaven, 1100 HP, разгон до 25с).' }
    ],
    dio: [
      { key: 'Q', name: 'The World', desc: 'Призывает стенд Дио (стамина 9с). В Остановке Времени удары быстрее и наносят +5 урона.' },
      { key: 'X', name: 'Остановка времени (ZA WARUDO)', desc: 'Останавливает время (6→5→4→3→2→1с, КД 18с). Экран сереет, мир замирает; повторные активации дают штраф скорости.' },
      { key: 'U', name: 'Знак / Ножи (в ОВ)', desc: 'Обычный режим: подготовка, побег за карту и прыжок со знаком на 220 урона (КД 16с). В ОВ: 7 ножей вокруг врага по 65 урона (макс. 455, 1 раз за ОВ).' },
      { key: 'I', name: 'Мощный удар ногой / Шквал (в ОВ)', desc: 'Обычный режим: дальний удар ногой на 75 урона с отбрасыванием (КД 6с). В ОВ: поза WRYYYY, смех и шквал из 12 ударов The World по 15 урона (макс. 180).' },
      { key: 'O / R', name: 'ROAD ROLLER / Кровь Джозефа', desc: '40 попаданий: сбрасывает каток и продавливает врага (25 нажатий атаки за 6с для спасения, иначе гибель). При HP < 15% (<330 HP, 1 раз за бой): кровь Джозефа (+45% HP постепенно, трансформация, сброс ОВ до 6с и снятие дебаффов).' }
    ],
    giorno: [
      { key: 'Q', name: 'Gold Experience', desc: 'Стенд на 10с. Каждый 5-й удар создаёт бабочку (10с), каждый 12-й (40% шанс) замедляет время и даёт +100 урона на 3 удара.' },
      { key: 'U', name: 'Дерево жизни', desc: 'Создаёт под Джорно дерево на 6с (можно спрыгнуть влево/вправо; КД 8с после разрушения). Атаки по дереву, бабочкам и пираньям отражают 60% урона и эффекты контроля.' },
      { key: 'I', name: 'Змея (вблизи)', desc: 'Вырывает клок одежды врага и создаёт змею (250 урона при укусе + 150 урона ядом за 5с, КД 12с).' },
      { key: 'O / R', name: 'MUDA-шквал + Пираньи (вблизи)', desc: 'Подбрасывающий шквал вверх на 400 урона, удар в землю и призыв 5 прыгающих пираний (по 30 урона, 60% отражение).' },
      { key: 'E', name: 'Gold Experience Requiem', desc: 'После 35с боя падает Стрела Реквиема (враг может её уничтожить!). Подбор и вонзание стрелы даёт GER: полную неуязвимость и «Возврат к нулю» при любой атаке.' }
    ]
  },

  init() {
    this.bindEvents();
    this.updateSoundButtons();
  },

  updateSoundButtons() {
    const muted = window.SOUND ? Boolean(SOUND.muted) : false;
    const btnLobby = document.getElementById('btn-sound-lobby');
    const btnHud = document.getElementById('btn-sound-hud');
    if (btnLobby) btnLobby.textContent = muted ? '🔇 ЗВУК: ВЫКЛ' : '🔊 ЗВУК: ВКЛ';
    if (btnHud) btnHud.textContent = muted ? '🔇 ЗВУК' : '🔊 ЗВУК';
  },

  showStep(stepId) {
    ['menu-step-main', 'menu-step-bots', 'menu-step-online', 'menu-step-char'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.classList.toggle('hidden', id !== stepId);
    });
    if (window.LOBBY_SHOWCASE) {
      if (stepId !== 'menu-step-char') {
        LOBBY_SHOWCASE.setCharacter(null, false);
      } else {
        LOBBY_SHOWCASE.setCharacter(this.selectedChar, Boolean(this.selectedChar));
      }
    }
    if (window.SOUND && SOUND.setCharSelectMusic) {
      if (stepId !== 'menu-step-char') {
        SOUND.setCharSelectMusic(null);
      } else {
        SOUND.setCharSelectMusic(this.selectedChar);
      }
    }
  },

  selectChar(charId, playSfx = true) {
    if (playSfx && window.SOUND && SOUND.playCharSelect) {
      SOUND.playCharSelect();
    }
    this.selectedChar = charId;
    if (window.G) G.charId = charId;
    if (window.LOBBY_SHOWCASE) LOBBY_SHOWCASE.setCharacter(charId, true);
    if (window.SOUND && SOUND.setCharSelectMusic) SOUND.setCharSelectMusic(charId);

    const bJ = document.getElementById('btn-pick-jolyne');
    const bK = document.getElementById('btn-pick-kira');
    const bP = document.getElementById('btn-pick-pucci');
    const bD = document.getElementById('btn-pick-dio');
    const bG = document.getElementById('btn-pick-giorno');
    if (bJ) bJ.classList.toggle('selected', charId === 'jolyne');
    if (bK) bK.classList.toggle('selected', charId === 'kira');
    if (bP) bP.classList.toggle('selected', charId === 'pucci');
    if (bD) bD.classList.toggle('selected', charId === 'dio');
    if (bG) bG.classList.toggle('selected', charId === 'giorno');

    const skillsWrap = document.getElementById('skills-btn-wrap');
    if (skillsWrap) skillsWrap.classList.remove('hidden');

    this.renderSkills();

    const startBtn = document.getElementById('btn-start-match');
    if (startBtn) startBtn.disabled = false;

    if (this.mode === 'online' && window.G && G.net && G.net.connected) {
      this.myReady = false;
      this.updateOnlineReadyUI();
      this.sendLobbyState();
    }
  },

  renderSkills() {
    const panel = document.getElementById('skills-panel');
    if (!panel || !this.selectedChar) return;
    const list = this.SKILLS[this.selectedChar] || [];
    panel.innerHTML = list.map((s) => (
      `<div class="skill-item"><span class="skill-key">${s.key}</span><strong>${s.name}:</strong> ${s.desc}</div>`
    )).join('');
  },

  toggleSkills() {
    this.skillsOpen = !this.skillsOpen;
    const panel = document.getElementById('skills-panel');
    const btn = document.getElementById('btn-toggle-skills');
    if (panel) panel.classList.toggle('hidden', !this.skillsOpen);
    if (btn) btn.textContent = this.skillsOpen ? '▲ СКРЫТЬ СКИЛЛЫ' : '📜 СКИЛЛЫ';
  },

  openCharStep(mode) {
    this.mode = mode;
    if (window.G) G.gameMode = mode;
    this.selectedChar = null;
    this.skillsOpen = false;
    this.myReady = false;
    this.oppReady = false;

    const bJ = document.getElementById('btn-pick-jolyne');
    const bK = document.getElementById('btn-pick-kira');
    const bP = document.getElementById('btn-pick-pucci');
    const bD = document.getElementById('btn-pick-dio');
    const bG = document.getElementById('btn-pick-giorno');
    if (bJ) bJ.classList.remove('selected');
    if (bK) bK.classList.remove('selected');
    if (bP) bP.classList.remove('selected');
    if (bD) bD.classList.remove('selected');
    if (bG) bG.classList.remove('selected');

    const skillsWrap = document.getElementById('skills-btn-wrap');
    const skillsPanel = document.getElementById('skills-panel');
    const skillsBtn = document.getElementById('btn-toggle-skills');
    if (skillsWrap) skillsWrap.classList.add('hidden');
    if (skillsPanel) skillsPanel.classList.add('hidden');
    if (skillsBtn) skillsBtn.textContent = '📜 СКИЛЛЫ';

    const readyBox = document.getElementById('ready-status-box');
    const startBtn = document.getElementById('btn-start-match');
    if (readyBox) readyBox.classList.toggle('hidden', mode !== 'online');
    if (startBtn) {
      startBtn.disabled = true;
      startBtn.textContent = mode === 'online' ? '✅ ГОТОВ' : '▶ НАЧАТЬ';
    }

    if (mode === 'online') this.updateOnlineReadyUI();
    if (window.LOBBY_SHOWCASE) LOBBY_SHOWCASE.setCharacter(null, false);
    if (window.SOUND && SOUND.setCharSelectMusic) SOUND.setCharSelectMusic(null);
    this.showStep('menu-step-char');
  },

  onOpponentJoined(oppChar) {
    this.oppChar = oppChar;
    this.oppReady = false;
    if (this.mode === 'online') {
      this.openCharStep('online');
      this.updateOnlineReadyUI();
    }
  },

  onOpponentLobbyUpdate(data) {
    if (!data) return;
    if (data.charId) this.oppChar = data.charId;
    this.oppReady = Boolean(data.ready);
    if (document.getElementById('menu-step-char').classList.contains('hidden')) {
      this.openCharStep('online');
    } else {
      this.updateOnlineReadyUI();
    }
    this.checkBothReady();
  },

  sendLobbyState() {
    if (!window.G || !G.sendNet || !G.net || !G.net.connected) return;
    const topic = G.net.isHost ? 'host/lobby' : 'guest/lobby';
    G.sendNet(topic, {
      charId: this.selectedChar || G.charId || 'jolyne',
      ready: this.myReady
    });
  },

  updateOnlineReadyUI() {
    const box = document.getElementById('ready-status-box');
    const startBtn = document.getElementById('btn-start-match');
    if (!box) return;
    const names = { kira: 'Кира', jolyne: 'Джолин', pucci: 'Пуччи', dio: 'Дио', giorno: 'Джорно' };
    const oppName = names[this.oppChar] || 'Выбирает...';
    box.innerHTML = `Вы: <strong>${this.myReady ? '✅ ГОТОВ' : '⏳ Выбор'}</strong> &nbsp;|&nbsp; Соперник (${oppName}): <strong>${this.oppReady ? '✅ ГОТОВ' : '⏳ Выбор'}</strong>`;
    if (startBtn && this.mode === 'online') {
      startBtn.textContent = this.myReady ? '⏳ ОЖИДАНИЕ СОПЕРНИКА...' : '✅ ГОТОВ';
    }
  },

  checkBothReady() {
    if (this.mode !== 'online' || !this.myReady || !this.oppReady) return;
    if (!window.G || !G.net || !G.net.connected) return;
    const myC = this.selectedChar || 'jolyne';
    const oppC = this.oppChar || (myC === 'jolyne' ? 'kira' : 'jolyne');
    if (G.net.isHost && G.startOnlineMatch) {
      const matchId = 'm_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
      if (window.NET) NET.resetSeqs(matchId);
      G.startOnlineMatch(true, myC, oppC, matchId);
      if (G.sendNet) G.sendNet('host/start', { hostChar: myC, guestChar: oppC, matchId });
    }
  },

  handleStartOrReady() {
    if (!this.selectedChar) return;
    if (this.mode === 'online') {
      this.myReady = !this.myReady;
      this.updateOnlineReadyUI();
      this.sendLobbyState();
      this.checkBothReady();
    } else if (window.G && G.startMatch) {
      if (window.SOUND && SOUND.setCharSelectMusic) SOUND.setCharSelectMusic(null);
      if (window.LOBBY_SHOWCASE) LOBBY_SHOWCASE.setCharacter(null, false);
      G.startMatch(this.selectedChar);
    }
  },

  resetLobby() {
    this.selectedChar = null;
    this.skillsOpen = false;
    this.myReady = false;
    this.oppReady = false;
    if (window.LOBBY_SHOWCASE) LOBBY_SHOWCASE.setCharacter(null, false);
    if (window.SOUND && SOUND.setCharSelectMusic) SOUND.setCharSelectMusic(null);
    this.showStep('menu-step-main');
  },

  bindEvents() {
    const on = (id, fn) => {
      const el = document.getElementById(id);
      if (el && !el.dataset.menuBound) {
        el.dataset.menuBound = '1';
        el.addEventListener('click', (e) => {
          if (window.SOUND && SOUND.init) SOUND.init();
          fn(e);
        });
      }
    };

    on('btn-choose-bots', () => this.showStep('menu-step-bots'));
    on('btn-choose-online', () => {
      this.mode = 'online';
      if (window.G) G.gameMode = 'online';
      this.showStep('menu-step-online');
    });

    on('btn-sub-bot', () => this.openCharStep('bot'));
    on('btn-sub-dummy', () => this.openCharStep('dummy'));

    on('btn-back-from-bots', () => this.showStep('menu-step-main'));
    on('btn-back-from-online', () => {
      if (window.G && G.disconnectNet) G.disconnectNet();
      this.showStep('menu-step-main');
    });
    on('btn-back-from-char', () => {
      if (this.mode === 'online') {
        this.myReady = false;
        this.sendLobbyState();
        this.showStep('menu-step-online');
      } else {
        this.showStep('menu-step-bots');
      }
    });

    on('btn-pick-jolyne', () => this.selectChar('jolyne'));
    on('btn-pick-kira', () => this.selectChar('kira'));
    on('btn-pick-pucci', () => this.selectChar('pucci'));
    on('btn-pick-dio', () => this.selectChar('dio'));
    on('btn-pick-giorno', () => this.selectChar('giorno'));
    on('btn-toggle-skills', () => this.toggleSkills());
    on('btn-start-match', () => this.handleStartOrReady());

    on('btn-open-settings', () => {
      const modal = document.getElementById('settings-modal');
      if (modal) modal.classList.remove('hidden');
      this.updateSoundButtons();
    });
    on('btn-close-settings', () => {
      const modal = document.getElementById('settings-modal');
      if (modal) modal.classList.add('hidden');
    });
    on('btn-toggle-controls', () => {
      const guide = document.getElementById('controls-guide');
      if (guide) guide.classList.toggle('hidden');
    });

    const toggleMute = () => {
      if (window.SOUND && SOUND.toggleMute) SOUND.toggleMute();
      this.updateSoundButtons();
    };
    on('btn-sound-lobby', toggleMute);
    on('btn-sound-hud', toggleMute);
  }
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => MENU.init());
} else {
  MENU.init();
}
