window.SOUND = {
  ctx: null,
  master: null,
  bus: null,
  muted: false,
  unlocked: false,

  bgm: {
    lobby: null,
    battle: null,
    current: null,
    fadeTimer: null,
    duckTimer: null
  },
  voiceDuckActive: false,
  _activeVoiceChar: null,
  charVoiceSpecs: {
    pucci: {
      path: 'sounds/made-in-heaven-(anime)---enrico-pucci-made-with-Voicemod.mp3',
      volume: 0.78
    },
    jolyne: {
      path: 'sounds/yare-yare-dawa-made-with-Voicemod.mp3',
      volume: 0.42
    }
  },
  charVoiceAudios: {},
  pucciVoiceAudio: null,
  pucciVoiceVolume: 0.78,
  charSelectAudio: null,
  charSelectVolume: 0.30,
  _lastCharSelectAt: 0,

  samples: {},
  available: {},
  samplePaths: {
    ora: 'sounds/ora.mp3',
    stone_free: 'sounds/stone_free.mp3',
    killer_queen: 'sounds/killer_queen.mp3',
    click: 'sounds/click.mp3',
    explosion: 'sounds/explosion.mp3',
    btd: 'sounds/btd.mp3',
    sha: 'sounds/sha.mp3',
    shesterenka: 'sounds/shesterenka3.mp3',
    hit: 'sounds/hit.mp3',
    slash: 'sounds/slash.mp3',
    block: 'sounds/block.mp3',
    string: 'sounds/string.mp3',
    mih: 'sounds/made_in_heaven_test_animationyoutubetomp3.mp3',
    ts_start: 'sounds/za-warudo-time-stop-louder.mp3',
    ts_sfx: 'sounds/za-warudo-sfx-no-voice.mp3',
    ts_end: 'sounds/dio-time-start.mp3',
    road_roller: 'sounds/hd_-stardust-crusaders-road-roller-damp3.mp3',
    knife_throw: 'sounds/a-sharp-swing-of-a-sharp-knife.mp3'
  },

  _sampleDurations: {},
  tsMusicPaused: false,
  tsSavedBattleTime: 0,
  shaGearAudio: null,
  shaGearPlaying: false,
  walkAudio: null,
  walkPlaying: false,
  walkVolume: 0.24,
  bloodDrainAudio: null,
  bloodDrainPlaying: false,
  _bloodDrainLoopTimer: null,
  _tsStartSnd: null,
  _tsStartTimer: null,
  _tsEndSnd: null,
  _tsEndTimer: null,
  _dioUltSnd: null,
  _dioUltTimer: null,
  _dioUltFadeTimer: null,
  _dioUltTsSfxSnd: null,
  _dioUltTsSfxTimer: null,
  _dioKnifeSnd: null,
  _dioKnifeTimer: null,
  _lastKnifePlayAt: 0,

  init() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        this.ctx = new AC();
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -16;
        comp.knee.value = 18;
        comp.ratio.value = 6;
        comp.attack.value = 0.003;
        comp.release.value = 0.15;

        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.85;
        comp.connect(this.master);
        this.master.connect(this.ctx.destination);
        this.bus = comp;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.unlocked) {
      this.unlocked = true;
      this.syncMusicState();
    }
  },

  preloadAll() {
    for (const [key, path] of Object.entries(this.samplePaths)) {
      const audio = new Audio();
      audio.preload = 'auto';
      audio.src = path;
      audio.addEventListener('loadedmetadata', () => {
        if (audio.duration && isFinite(audio.duration)) {
          this._sampleDurations[key] = audio.duration;
        }
      });
      audio.addEventListener('loadeddata', () => {
        this.available[key] = true;
        if (audio.duration && isFinite(audio.duration)) {
          this._sampleDurations[key] = audio.duration;
        }
      }, { once: true });
      audio.addEventListener('error', () => {
        this.available[key] = false;
      }, { once: true });
      this.samples[key] = audio;
    }

    const gear = new Audio('sounds/shesterenka3.mp3');
    gear.loop = true;
    gear.preload = 'auto';
    gear.volume = 0.72;
    gear._ready = true;
    gear.addEventListener('error', () => {
      gear._ready = false;
    }, { once: true });
    this.shaGearAudio = gear;

    const walk = new Audio('sounds/fast-walking-on-a-concrete-surface.mp3');
    walk.loop = true;
    walk.preload = 'auto';
    walk.volume = this.walkVolume;
    walk._ready = true;
    walk.addEventListener('error', () => {
      walk._ready = false;
    }, { once: true });
    this.walkAudio = walk;

    const blood = new Audio('sounds/dcb1f3dca74d638.mp3');
    blood.loop = false;
    blood.preload = 'auto';
    blood.volume = 0.80;
    blood._ready = true;
    blood.addEventListener('ended', () => {
      if (this.bloodDrainPlaying && !this.muted) {
        try {
          blood.currentTime = 0;
          blood.play().catch(() => {});
        } catch (e) {}
      }
    });
    blood.addEventListener('error', () => {
      blood._ready = false;
    }, { once: true });
    this.bloodDrainAudio = blood;

    ['lobby', 'battle'].forEach((trackName) => {
      const a = new Audio(`sounds/bgm_${trackName}.mp3`);
      a.loop = true;
      a.preload = 'auto';
      a.volume = 0;
      a._ready = true;
      a.addEventListener('error', () => {
        a._ready = false;
      }, { once: true });
      this.bgm[trackName] = a;
    });

    // Одноразовые голосовые реплики при выборе персонажей (без зацикливания, единый экземпляр на персонажа)
    for (const [charId, spec] of Object.entries(this.charVoiceSpecs)) {
      const voice = new Audio(spec.path);
      voice.loop = false;
      voice.preload = 'auto';
      voice.volume = spec.volume;
      voice._ready = true;
      voice.addEventListener('ended', () => {
        try {
          voice.pause();
          voice.currentTime = 0;
        } catch (e) {}
        if (this._activeVoiceChar === charId) {
          this.setLobbyDuck(false);
        }
      });
      voice.addEventListener('error', () => {
        voice._ready = false;
        if (this._activeVoiceChar === charId) {
          this.setLobbyDuck(false);
        }
      }, { once: true });
      this.charVoiceAudios[charId] = voice;
    }
    this.pucciVoiceAudio = this.charVoiceAudios.pucci || null;

    // Звук нажатия кнопки выбора персонажа (индивидуально сниженная громкость 30% без влияния на остальные звуки)
    const charSel = new Audio(encodeURI('sounds/выбор перса.wav'));
    charSel.preload = 'auto';
    charSel.volume = this.charSelectVolume;
    charSel._ready = true;
    charSel.addEventListener('error', () => {
      charSel._ready = false;
    }, { once: true });
    this.charSelectAudio = charSel;
  },

  updateShaGearLoop(active) {
    const gear = this.shaGearAudio;
    if (!gear || !gear._ready) return;

    const shouldPlay = Boolean(active) && !this.muted && this.unlocked;
    if (shouldPlay) {
      if (gear.paused) {
        gear.volume = 0.72;
        gear.play().catch(() => {});
      }
      this.shaGearPlaying = true;
    } else {
      if (!gear.paused || this.shaGearPlaying) {
        try {
          gear.pause();
          gear.currentTime = 0;
        } catch (e) {}
      }
      this.shaGearPlaying = false;
    }
  },

  getTrackTargetVolume(trackName) {
    if (this.muted) return 0;
    if (trackName === 'battle') return 0.34;
    return this.voiceDuckActive ? 0.13 : 0.38;
  },

  getDesiredMusicTrack() {
    const inBattle = Boolean(window.G && window.G.mode === 'play');
    return inBattle ? 'battle' : 'lobby';
  },

  setLobbyDuck(active) {
    const next = Boolean(active);
    if (this.voiceDuckActive === next) return;
    this.voiceDuckActive = next;

    const lobby = this.bgm.lobby;
    if (!lobby || this.muted || this.bgm.current !== 'lobby') return;

    if (this.bgm.duckTimer) {
      clearInterval(this.bgm.duckTimer);
      this.bgm.duckTimer = null;
    }

    const targetVol = this.getTrackTargetVolume('lobby');
    const step = next ? 0.032 : 0.022; // Плавное приглушение и ещё более плавное восстановление

    this.bgm.duckTimer = setInterval(() => {
      if (!this.bgm.lobby || this.muted || this.bgm.current !== 'lobby') {
        clearInterval(this.bgm.duckTimer);
        this.bgm.duckTimer = null;
        return;
      }
      const desired = this.getTrackTargetVolume('lobby');
      const cur = this.bgm.lobby.volume;
      if (Math.abs(cur - desired) <= step) {
        this.bgm.lobby.volume = desired;
        clearInterval(this.bgm.duckTimer);
        this.bgm.duckTimer = null;
      } else {
        this.bgm.lobby.volume = Math.max(0, Math.min(1, cur + (cur < desired ? step : -step)));
      }
    }, 35);
  },

  updateWalkLoop(active) {
    const walk = this.walkAudio;
    if (!walk || !walk._ready) return;

    const shouldPlay = Boolean(active) && !this.muted && this.unlocked;
    if (shouldPlay) {
      if (walk.paused) {
        walk.loop = true;
        walk.volume = this.walkVolume;
        walk.play().catch(() => {});
      }
      this.walkPlaying = true;
    } else {
      if (!walk.paused || this.walkPlaying) {
        try {
          walk.pause();
          walk.currentTime = 0;
        } catch (e) {}
      }
      this.walkPlaying = false;
    }
  },

  updateBloodDrainLoop(active) {
    const blood = this.bloodDrainAudio;
    if (!blood || !blood._ready) return;

    const shouldPlay = Boolean(active) && !this.muted && this.unlocked;
    if (shouldPlay) {
      if (!this.bloodDrainPlaying) {
        this.bloodDrainPlaying = true;
        try {
          blood.volume = 0.80;
          blood.currentTime = 0;
          blood.play().catch(() => {});
        } catch (e) {}
        if (this._bloodDrainLoopTimer) {
          clearInterval(this._bloodDrainLoopTimer);
        }
        // Цикличное воспроизведение строго первой секунды аудиофайла
        this._bloodDrainLoopTimer = setInterval(() => {
          if (!this.bloodDrainPlaying || this.muted) return;
          if ((blood.currentTime || 0) >= 0.98) {
            try {
              blood.currentTime = 0;
              if (blood.paused) blood.play().catch(() => {});
            } catch (e) {}
          }
        }, 35);
      }
    } else {
      if (this._bloodDrainLoopTimer) {
        clearInterval(this._bloodDrainLoopTimer);
        this._bloodDrainLoopTimer = null;
      }
      if (!blood.paused || this.bloodDrainPlaying) {
        try {
          blood.pause();
          blood.currentTime = 0;
        } catch (e) {}
      }
      this.bloodDrainPlaying = false;
    }
  },

  stopCharVoices() {
    for (const voice of Object.values(this.charVoiceAudios)) {
      if (!voice) continue;
      try {
        if (!voice.paused) voice.pause();
        voice.currentTime = 0;
      } catch (e) {}
    }
    this.setLobbyDuck(false);
  },

  stopPucciVoice() {
    this.stopCharVoices();
  },

  setCharSelectMusic(charId) {
    const nextChar = charId || null;
    if (nextChar && this.charVoiceSpecs[nextChar]) {
      // Если персонаж уже выбран, не дублируем и не перезапускаем реплику
      if (this._activeVoiceChar === nextChar) return;
      this.stopCharVoices();
      this._activeVoiceChar = nextChar;
      this.playCharVoice(nextChar);
      return;
    }

    this._activeVoiceChar = nextChar;
    this.stopCharVoices();
  },

  playCharVoice(charId) {
    if (this.muted) return false;
    const voice = this.charVoiceAudios[charId];
    const spec = this.charVoiceSpecs[charId];
    if (!voice || !spec || voice._ready === false) return false;

    try {
      if (!voice.paused) {
        voice.pause();
      }
      voice.loop = false;
      voice.volume = spec.volume;
      voice.currentTime = 0;
      this.setLobbyDuck(true);
      const p = voice.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          this.setLobbyDuck(false);
        });
      }
      return true;
    } catch (e) {
      this.setLobbyDuck(false);
      return false;
    }
  },

  playPucciVoice() {
    return this.playCharVoice('pucci');
  },

  playCharSelect() {
    if (this.muted) return false;
    const sfx = this.charSelectAudio;
    if (!sfx || sfx._ready === false) return false;

    const now = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    if (now - (this._lastCharSelectAt || 0) < 45) return false;
    this._lastCharSelectAt = now;

    try {
      if (!sfx.paused) {
        sfx.pause();
      }
      // Устанавливаем сниженную громкость (30% от исходной) строго для этого WAV перед воспроизведением
      sfx.volume = Math.min(1, Math.max(0, this.charSelectVolume));
      sfx.currentTime = 0;
      const p = sfx.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {});
      }
      return true;
    } catch (e) {
      return false;
    }
  },

  switchMusic(targetName) {
    if (this.bgm.current === targetName) return;
    this.bgm.current = targetName;

    const lobby = this.bgm.lobby;
    const battle = this.bgm.battle;
    if (!lobby || !battle) return;

    const activeTrack = targetName === 'battle' ? battle : lobby;
    const inactiveTrack = targetName === 'battle' ? lobby : battle;

    if (this.bgm.fadeTimer) {
      clearInterval(this.bgm.fadeTimer);
      this.bgm.fadeTimer = null;
    }

    if (!this.muted && this.unlocked && activeTrack && activeTrack._ready) {
      if (targetName === 'battle' && (this.tsMusicPaused || (window.G && window.G.timeStop && window.G.timeStop.active))) {
        // Во время Time Stop музыка боя не запускается и не сбрасывается
      } else {
        if (targetName === 'battle') {
          try { activeTrack.currentTime = 0; } catch (e) {}
        }
        activeTrack.play().catch(() => {});
      }
    }

    this.bgm.fadeTimer = setInterval(() => {
      let done = true;
      const targetVol = this.getTrackTargetVolume(targetName);

      if (inactiveTrack && !inactiveTrack.paused) {
        if (inactiveTrack.volume > 0.03) {
          inactiveTrack.volume = Math.max(0, inactiveTrack.volume - 0.04);
          done = false;
        } else {
          inactiveTrack.volume = 0;
          inactiveTrack.pause();
        }
      }

      if (activeTrack && !this.muted && activeTrack._ready && !(targetName === 'battle' && this.tsMusicPaused)) {
        if (Math.abs(activeTrack.volume - targetVol) > 0.03) {
          activeTrack.volume += activeTrack.volume < targetVol ? 0.035 : -0.035;
          activeTrack.volume = Math.max(0, Math.min(1, activeTrack.volume));
          done = false;
        } else {
          activeTrack.volume = targetVol;
        }
      }

      if (done) {
        clearInterval(this.bgm.fadeTimer);
        this.bgm.fadeTimer = null;
      }
    }, 45);
  },

  syncMusicState() {
    this.switchMusic(this.getDesiredMusicTrack());
  },

  pauseBattleMusicForTimeStop() {
    const battle = this.bgm.battle;
    if (!this.tsMusicPaused && battle) {
      this.tsSavedBattleTime = battle.currentTime || 0;
    }
    this.tsMusicPaused = true;
    if (this.bgm.fadeTimer) {
      clearInterval(this.bgm.fadeTimer);
      this.bgm.fadeTimer = null;
    }
    if (battle && !battle.paused) {
      try {
        battle.pause();
      } catch (e) {}
    }
  },

  resumeBattleMusicFromTimeStop() {
    if (window.G && window.G.timeStop && window.G.timeStop.active) return;
    if (!this.tsMusicPaused) return;
    this.tsMusicPaused = false;

    if (this.muted || !this.unlocked || this.getDesiredMusicTrack() !== 'battle') return;
    const battle = this.bgm.battle;
    if (!battle || !battle._ready) return;
    try {
      const saved = this.tsSavedBattleTime || 0;
      if (Math.abs((battle.currentTime || 0) - saved) > 0.05) {
        battle.currentTime = saved;
      }
    } catch (e) {}
    battle.volume = this.getTrackTargetVolume('battle');
    if (battle.paused) {
      battle.play().catch(() => {});
    }
  },

  startMusicWatcher() {
    setInterval(() => {
      const G = window.G;
      const inBattle = Boolean(G && G.mode === 'play');
      const inTs = Boolean(G && G.timeStop && G.timeStop.active);
      const hasShaOnField = inBattle && Boolean(
        (G.p1 && G.p1.hp > 0 && G.p1.stand && G.p1.stand.sha && G.p1.stand.sha.active) ||
        (G.enemy && G.enemy.hp > 0 && G.enemy.stand && G.enemy.stand.sha && G.enemy.stand.sha.active)
      );
      this.updateShaGearLoop(hasShaOnField);
      if (!inBattle) {
        this.updateWalkLoop(false);
        this.updateBloodDrainLoop(false);
      }

      // Если мы в бою или покинули шаг выбора персонажа — останавливаем реплику и снимаем приглушение
      if (inBattle && this._activeVoiceChar !== null) {
        this._activeVoiceChar = null;
        this.stopCharVoices();
      } else if (this._activeVoiceChar !== null && typeof document !== 'undefined') {
        const selScreen = document.getElementById('select-screen');
        const charStep = document.getElementById('menu-step-char');
        if ((selScreen && selScreen.classList.contains('hidden')) || (charStep && charStep.classList.contains('hidden'))) {
          this._activeVoiceChar = null;
          this.stopCharVoices();
        }
      }

      if (!this.unlocked) return;
      const desired = this.getDesiredMusicTrack();
      if (this.bgm.current !== desired) {
        this.switchMusic(desired);
      }
      if (inBattle && inTs) {
        if (!this.tsMusicPaused) {
          this.pauseBattleMusicForTimeStop();
        }
        return;
      }
      if (this.tsMusicPaused && (!inBattle || !inTs)) {
        this.resumeBattleMusicFromTimeStop();
      }
      const curTrack = this.bgm[desired];
      if (curTrack && !this.muted && curTrack.paused && curTrack._ready && !(desired === 'battle' && this.tsMusicPaused)) {
        curTrack.volume = this.getTrackTargetVolume(desired);
        curTrack.play().catch(() => {});
      }
    }, 100);
  },

  playSample(key, volume = 0.95, maxDurationSec = 0) {
    if (this.muted || this.available[key] === false || !this.samples[key]) return false;
    try {
      const snd = this.samples[key].cloneNode();
      snd.volume = Math.min(1, Math.max(0, volume));
      snd.currentTime = 0;
      const p = snd.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {});
      }
      if (maxDurationSec > 0) {
        setTimeout(() => {
          try {
            snd.pause();
            snd.currentTime = 0;
          } catch (e) {}
        }, maxDurationSec * 1000);
      }
      return true;
    } catch (e) {
      return false;
    }
  },

  playMihAwaken() {
    if (this.muted) return;
    if (this.available['mih'] !== false) {
      this.playSample('mih', 0.42, 4.0);
    }
  },

  _stopTrackedSound(sndProp, timerProp) {
    if (this[timerProp]) {
      clearTimeout(this[timerProp]);
      this[timerProp] = null;
    }
    const snd = this[sndProp];
    if (snd) {
      try {
        snd.pause();
        snd.currentTime = 0;
      } catch (e) {}
      this[sndProp] = null;
    }
  },

  stopDioRoadRollerAudio() {
    if (this._dioUltFadeTimer) {
      clearInterval(this._dioUltFadeTimer);
      this._dioUltFadeTimer = null;
    }
    this._stopTrackedSound('_dioUltSnd', '_dioUltTimer');
  },

  playDioKnifeThrow() {
    if (this.muted) return false;
    const now = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    if (now - (this._lastKnifePlayAt || 0) < 120) return false;
    this._lastKnifePlayAt = now;
    return this._playTrackedSample('knife_throw', 0.82, 1.2, '_dioKnifeSnd', '_dioKnifeTimer');
  },

  playDioRoadRoller() {
    if (this.muted || this.available['road_roller'] === false || !this.samples['road_roller']) return false;
    this.stopDioRoadRollerAudio();
    try {
      const snd = this.samples['road_roller'].cloneNode();
      const baseVol = 0.78;
      snd.loop = false;
      snd.volume = baseVol;
      snd.currentTime = 0;
      this._dioUltSnd = snd;

      const playDur = 3.0;
      const fadeDur = 0.80;
      const fadeStartMs = Math.max(0, (playDur - fadeDur) * 1000);

      this._dioUltTimer = setTimeout(() => {
        if (this._dioUltSnd !== snd) return;
        const stepMs = 25;
        const totalSteps = Math.max(4, Math.round((fadeDur * 1000) / stepMs));
        let step = 0;
        this._dioUltFadeTimer = setInterval(() => {
          if (this._dioUltSnd !== snd) {
            clearInterval(this._dioUltFadeTimer);
            this._dioUltFadeTimer = null;
            return;
          }
          step += 1;
          const t = Math.min(1, step / totalSteps);
          const curve = (1 - t) * (1 - t);
          snd.volume = Math.max(0, baseVol * curve);
          if (t >= 1) {
            this.stopDioRoadRollerAudio();
          }
        }, stepMs);
      }, fadeStartMs);

      snd.addEventListener('ended', () => {
        if (this._dioUltSnd === snd) {
          this.stopDioRoadRollerAudio();
        }
      }, { once: true });

      const p = snd.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {});
      }
      return true;
    } catch (e) {
      this.stopDioRoadRollerAudio();
      return false;
    }
  },

  playDioUltTimeStopSfx() {
    if (this.muted) return false;
    return this._playTrackedSample('ts_sfx', 0.78, 2.5, '_dioUltTsSfxSnd', '_dioUltTsSfxTimer');
  },

  stopTimeStopAudio() {
    this._stopTrackedSound('_tsStartSnd', '_tsStartTimer');
    this._stopTrackedSound('_tsEndSnd', '_tsEndTimer');
    this._stopTrackedSound('_dioKnifeSnd', '_dioKnifeTimer');
    this._stopTrackedSound('_dioUltTsSfxSnd', '_dioUltTsSfxTimer');
    this.stopDioRoadRollerAudio();
    this.updateBloodDrainLoop(false);
  },

  _playTrackedSample(key, volume, maxDurationSec, sndProp, timerProp) {
    if (this.muted || this.available[key] === false || !this.samples[key]) return false;
    this._stopTrackedSound(sndProp, timerProp);
    try {
      const snd = this.samples[key].cloneNode();
      snd.loop = false;
      snd.volume = Math.min(1, Math.max(0, volume));
      snd.currentTime = 0;
      this[sndProp] = snd;
      snd.addEventListener('ended', () => {
        if (this[sndProp] === snd) {
          this._stopTrackedSound(sndProp, timerProp);
        }
      }, { once: true });
      const p = snd.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {});
      }
      if (maxDurationSec > 0) {
        this[timerProp] = setTimeout(() => {
          if (this[sndProp] === snd) {
            this._stopTrackedSound(sndProp, timerProp);
          }
        }, maxDurationSec * 1000);
      }
      return true;
    } catch (e) {
      this._stopTrackedSound(sndProp, timerProp);
      return false;
    }
  },

  playTimeStop(isStart = true, isFirstTs = true) {
    if (this.muted) return;
    if (isStart) {
      if (isFirstTs) {
        if (this._playTrackedSample('ts_start', 0.30, 4.0, '_tsStartSnd', '_tsStartTimer')) {
          return;
        }
      } else {
        if (this._playTrackedSample('ts_sfx', 0.78, 2.0, '_tsStartSnd', '_tsStartTimer')) {
          return;
        }
      }
    } else {
      this._stopTrackedSound('_tsStartSnd', '_tsStartTimer');
      if (this._playTrackedSample('ts_end', 0.85, 1.0, '_tsEndSnd', '_tsEndTimer')) {
        return;
      }
    }

    this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;

    if (isStart) {
      // Характерный бас-дроп + искажение времени ZA WARUDO!
      const sub = this.ctx.createOscillator();
      sub.type = 'sawtooth';
      sub.frequency.setValueAtTime(220, t);
      sub.frequency.exponentialRampToValueAtTime(34, t + 0.65);

      const flt = this.ctx.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(1600, t);
      flt.frequency.exponentialRampToValueAtTime(120, t + 0.65);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.01, t);
      g.gain.linearRampToValueAtTime(0.65, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.68);

      sub.connect(flt);
      flt.connect(g);
      g.connect(this.bus);
      sub.start(t);
      sub.stop(t + 0.70);

      // Замедляющееся тиканье часов
      [0.05, 0.17, 0.34].forEach((off, i) => {
        const tick = this.ctx.createOscillator();
        tick.type = 'square';
        tick.frequency.setValueAtTime(1200 - i * 260, t + off);
        const gt = this.ctx.createGain();
        gt.gain.setValueAtTime(0.18, t + off);
        gt.gain.exponentialRampToValueAtTime(0.001, t + off + 0.05);
        tick.connect(gt);
        gt.connect(this.bus);
        tick.start(t + off);
        tick.stop(t + off + 0.06);
      });
    } else {
      // Обратная волна возобновления времени
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(55, t);
      osc.frequency.exponentialRampToValueAtTime(380, t + 0.32);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.02, t);
      g.gain.linearRampToValueAtTime(0.42, t + 0.20);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
      osc.connect(g);
      g.connect(this.bus);
      osc.start(t);
      osc.stop(t + 0.35);
    }
  },

  playMetalCrash(isCar = false) {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;

    if (isCar) {
      // Тяжёлый металлический удар автомобиля: глубокий саб-бас + лязг кузова + ударный шум
      const sub = this.ctx.createOscillator();
      sub.type = 'triangle';
      sub.frequency.setValueAtTime(125, t);
      sub.frequency.exponentialRampToValueAtTime(28, t + 0.42);
      const gSub = this.ctx.createGain();
      gSub.gain.setValueAtTime(0.85, t);
      gSub.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
      sub.connect(gSub);
      gSub.connect(this.bus);
      sub.start(t);
      sub.stop(t + 0.43);

      [310, 470, 740].forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, t);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.55, t + 0.34);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.18 / (idx + 1), t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
        osc.connect(g);
        g.connect(this.bus);
        osc.start(t);
        osc.stop(t + 0.35);
      });

      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer(0.32);
      const flt = this.ctx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.setValueAtTime(950, t);
      flt.frequency.exponentialRampToValueAtTime(180, t + 0.32);
      flt.Q.value = 1.4;
      const gN = this.ctx.createGain();
      gN.gain.setValueAtTime(0.55, t);
      gN.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
      src.connect(flt);
      flt.connect(gN);
      gN.connect(this.bus);
      src.start(t);
    } else {
      // Металлический скрежет и звонкий разлёт кучи железяк
      [620, 980, 1460, 2120].forEach((freq, idx) => {
        const startOff = idx * 0.025;
        const osc = this.ctx.createOscillator();
        osc.type = idx % 2 === 0 ? 'square' : 'triangle';
        osc.frequency.setValueAtTime(freq, t + startOff);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.72, t + startOff + 0.28);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.14, t + startOff);
        g.gain.exponentialRampToValueAtTime(0.001, t + startOff + 0.28);
        osc.connect(g);
        g.connect(this.bus);
        osc.start(t + startOff);
        osc.stop(t + startOff + 0.29);
      });

      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer(0.34);
      const flt = this.ctx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.setValueAtTime(2400, t);
      flt.frequency.exponentialRampToValueAtTime(750, t + 0.34);
      flt.Q.value = 3.2;
      const gN = this.ctx.createGain();
      gN.gain.setValueAtTime(0.38, t);
      gN.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
      src.connect(flt);
      flt.connect(gN);
      gN.connect(this.bus);
      src.start(t);
    }
  },

  toggleMute() {
    this.muted = !this.muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.85, this.ctx.currentTime, 0.02);
    }
    if (this.muted) {
      this.updateShaGearLoop(false);
      this.updateWalkLoop(false);
      this.updateBloodDrainLoop(false);
      this.stopTimeStopAudio();
      this.stopCharVoices();
    }
    ['lobby', 'battle'].forEach((name) => {
      const tr = this.bgm[name];
      if (!tr) return;
      if (this.muted) {
        tr.pause();
      } else if (this.bgm.current === name && this.unlocked && tr._ready && !(name === 'battle' && this.tsMusicPaused)) {
        tr.volume = this.getTrackTargetVolume(name);
        tr.play().catch(() => {});
      }
    });
    return this.muted;
  },

  noiseBuffer(dur = 0.4) {
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  },

  playSlash(isKick = false) {
    if (this.muted) return;
    if (this.available['slash'] && this.playSample('slash', 0.7, 0.4)) return;
    this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const dur = isKick ? 0.22 : 0.14;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer(dur);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 2.4;
    filter.frequency.setValueAtTime(isKick ? 550 : 950, t);
    filter.frequency.exponentialRampToValueAtTime(isKick ? 140 : 240, t + dur);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.01, t);
    gain.gain.linearRampToValueAtTime(0.35, t + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.bus);
    src.start(t);
  },

  playHit(heavy = false) {
    if (this.muted) return;
    if (this.available['hit'] && this.playSample('hit', heavy ? 0.95 : 0.8, 0.6)) return;
    this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const dur = heavy ? 0.28 : 0.16;

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(heavy ? 180 : 145, t);
    osc.frequency.exponentialRampToValueAtTime(34, t + dur);

    const gOsc = this.ctx.createGain();
    gOsc.gain.setValueAtTime(heavy ? 0.85 : 0.6, t);
    gOsc.gain.exponentialRampToValueAtTime(0.001, t + dur);

    osc.connect(gOsc);
    gOsc.connect(this.bus);
    osc.start(t);
    osc.stop(t + dur);

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer(0.09);
    const flt = this.ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(2200, t);
    flt.frequency.exponentialRampToValueAtTime(300, t + 0.09);

    const gNoise = this.ctx.createGain();
    gNoise.gain.setValueAtTime(heavy ? 0.55 : 0.35, t);
    gNoise.gain.exponentialRampToValueAtTime(0.001, t + 0.09);

    src.connect(flt);
    flt.connect(gNoise);
    gNoise.connect(this.bus);
    src.start(t);
  },

  playBlock() {
    if (this.muted) return;
    if (this.available['block'] && this.playSample('block', 0.8, 0.4)) return;
    this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(320, t);
    osc.frequency.exponentialRampToValueAtTime(110, t + 0.12);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.45, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);

    osc.connect(gain);
    gain.connect(this.bus);
    osc.start(t);
    osc.stop(t + 0.12);
  },

  playClick() {
    if (this.muted) return;
    if (this.available['click'] !== false && this.playSample('click', 0.92, 0.9)) return;
    this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(2400, t);
    osc.frequency.exponentialRampToValueAtTime(600, t + 0.035);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.32, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.035);

    osc.connect(gain);
    gain.connect(this.bus);
    osc.start(t);
    osc.stop(t + 0.035);
  },

  playExplosion(isBtdStart = false) {
    if (this.muted) return;

    if (isBtdStart) {
      if (this.available['btd'] !== false) {
        this.playSample('btd', 0.85, 5.0);
        return;
      }
    }

    this.playClick();
    if (this.available['explosion'] !== false) {
      setTimeout(() => {
        this.playSample('explosion', 0.22, 2.2);
      }, 350);
      return;
    }

    this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime + 0.35;
    const dur = isBtdStart ? 5.0 : 0.7;

    const sub = this.ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(isBtdStart ? 65 : 135, t);
    sub.frequency.exponentialRampToValueAtTime(isBtdStart ? 240 : 22, t + dur);

    const gSub = this.ctx.createGain();
    gSub.gain.setValueAtTime(0.22, t);
    gSub.gain.exponentialRampToValueAtTime(0.001, t + dur);

    sub.connect(gSub);
    gSub.connect(this.bus);
    sub.start(t);
    sub.stop(t + dur);

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer(dur);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1400, t);
    filter.frequency.exponentialRampToValueAtTime(85, t + dur);

    const gNoise = this.ctx.createGain();
    gNoise.gain.setValueAtTime(0.2, t);
    gNoise.gain.exponentialRampToValueAtTime(0.001, t + dur);

    src.connect(filter);
    filter.connect(gNoise);
    gNoise.connect(this.bus);
    src.start(t);
  },

  playStandSummon(isKira = false) {
    if (this.muted) return;
    if (isKira && this.available['killer_queen']) {
      this.playSample('killer_queen', 0.9, 2.2);
      return;
    }
    if (!isKira && this.available['stone_free']) {
      this.playSample('stone_free', 0.9, 2.2);
      return;
    }

    this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const dur = 0.55;

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc2.type = 'sine';

    const startF = isKira ? 150 : 190;
    const endF = isKira ? 36 : 44;

    osc1.frequency.setValueAtTime(startF, t);
    osc1.frequency.exponentialRampToValueAtTime(endF, t + dur);
    osc2.frequency.setValueAtTime(startF * 0.5, t);
    osc2.frequency.exponentialRampToValueAtTime(endF * 0.5, t + dur);

    const flt = this.ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(900, t);
    flt.frequency.exponentialRampToValueAtTime(140, t + dur);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.01, t);
    gain.gain.linearRampToValueAtTime(0.55, t + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

    osc1.connect(flt);
    osc2.connect(flt);
    flt.connect(gain);
    gain.connect(this.bus);

    osc1.start(t);
    osc2.start(t);
    osc1.stop(t + dur);
    osc2.stop(t + dur);
  },

  playString() {
    if (this.muted) return;
    if (this.available['string'] && this.playSample('string', 0.85, 0.8)) return;
    this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(620, t);
    osc.frequency.exponentialRampToValueAtTime(1180, t + 0.14);

    const flt = this.ctx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.Q.value = 5;
    flt.frequency.setValueAtTime(900, t);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.3, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);

    osc.connect(flt);
    flt.connect(gain);
    gain.connect(this.bus);
    osc.start(t);
    osc.stop(t + 0.15);
  },

  playShaBeep() {
    if (this.muted) return;
    if (this.available['sha'] && this.playSample('sha', 0.85, 2.0)) return;
    this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;

    [0, 0.11].forEach((offset) => {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1750, t + offset);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.22, t + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, t + offset + 0.07);

      osc.connect(gain);
      gain.connect(this.bus);
      osc.start(t + offset);
      osc.stop(t + offset + 0.07);
    });
  },

  playOraRush() {
    if (this.muted) return;
    if (this.available['ora'] && this.playSample('ora', 0.95, 2.4)) return;
    for (let i = 0; i < 6; i++) {
      setTimeout(() => {
        this.playHit(i === 5);
      }, i * 160);
    }
  },

  playGiornoLifeCreate() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t + idx * 0.045);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.14, t + idx * 0.045);
      g.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.045 + 0.28);
      osc.connect(g);
      g.connect(this.bus);
      osc.start(t + idx * 0.045);
      osc.stop(t + idx * 0.045 + 0.30);
    });
  },

  playGiornoTreeGrow() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(90, t);
    osc.frequency.exponentialRampToValueAtTime(240, t + 0.24);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.32, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
    osc.connect(g);
    g.connect(this.bus);
    osc.start(t);
    osc.stop(t + 0.30);
  },

  playGiornoTreeBreak() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer(0.24);
    const flt = this.ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(900, t);
    flt.frequency.exponentialRampToValueAtTime(160, t + 0.24);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.45, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
    src.connect(flt);
    flt.connect(g);
    g.connect(this.bus);
    src.start(t);
  },

  playGiornoSnakeBite() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(520, t);
    osc.frequency.exponentialRampToValueAtTime(140, t + 0.16);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.34, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    osc.connect(g);
    g.connect(this.bus);
    osc.start(t);
    osc.stop(t + 0.19);
  },

  playGiornoReflect() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(880, t);
    osc.frequency.exponentialRampToValueAtTime(320, t + 0.18);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.26, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.20);
    osc.connect(g);
    g.connect(this.bus);
    osc.start(t);
    osc.stop(t + 0.21);
  },

  playGiornoSlow() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(760, t);
    osc.frequency.exponentialRampToValueAtTime(95, t + 0.55);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.38, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.58);
    osc.connect(g);
    g.connect(this.bus);
    osc.start(t);
    osc.stop(t + 0.60);
  },

  playGerAwaken() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    [220, 329.63, 440, 659.25, 880].forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t + idx * 0.12);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.26, t + idx * 0.12);
      g.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.12 + 0.85);
      osc.connect(g);
      g.connect(this.bus);
      osc.start(t + idx * 0.12);
      osc.stop(t + idx * 0.12 + 0.88);
    });
  },

  playGerLoop() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    for (let i = 0; i < 8; i++) {
      const off = i * 0.44;
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(520 - i * 25, t + off);
      osc.frequency.exponentialRampToValueAtTime(110, t + off + 0.25);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.28, t + off);
      g.gain.exponentialRampToValueAtTime(0.001, t + off + 0.30);
      osc.connect(g);
      g.connect(this.bus);
      osc.start(t + off);
      osc.stop(t + off + 0.32);
    }
  },

  hookEffects() {
    if (this._hooked) return;
    if (!window.EFFECTS) {
      setTimeout(() => this.hookEffects(), 120);
      return;
    }
    this._hooked = true;

    const origSlash = EFFECTS.addSlash.bind(EFFECTS);
    EFFECTS.addSlash = (x, y, facing, color, isKick = false) => {
      this.playSlash(isKick);
      return origSlash(x, y, facing, color, isKick);
    };

    const origHit = EFFECTS.addHitSpark.bind(EFFECTS);
    EFFECTS.addHitSpark = (x, y, color) => {
      this.playHit(false);
      return origHit(x, y, color);
    };

    const origExp = EFFECTS.addExplosion.bind(EFFECTS);
    EFFECTS.addExplosion = (x, y, color, radius = 95) => {
      const isBtdStart = (radius === 170 && color === '#ff70a6');
      this.playExplosion(isBtdStart);
      return origExp(x, y, color, radius);
    };

    const origMenacing = EFFECTS.addMenacing.bind(EFFECTS);
    EFFECTS.addMenacing = (x, y, color) => {
      const isKira = color === '#ff70a6' || color === '#ffbe0b';
      const inBtd = window.G && (
        (window.G.p1 && window.G.p1.stand.btdPhase === 1) ||
        (window.G.enemy && window.G.enemy.stand.btdPhase === 1)
      );
      if (!inBtd) {
        this.playStandSummon(isKira);
      }
      return origMenacing(x, y, color);
    };

    if (EFFECTS.addOraFist) {
      const origOra = EFFECTS.addOraFist.bind(EFFECTS);
      EFFECTS.addOraFist = (x, y, facing, color) => {
        if (!this._oraLock) {
          this._oraLock = true;
          this.playOraRush();
          setTimeout(() => { this._oraLock = false; }, 2400);
        }
        return origOra(x, y, facing, color);
      };
    }
  }
};

window.addEventListener('pointerdown', () => SOUND.init(), { once: true });
window.addEventListener('keydown', () => SOUND.init(), { once: true });
SOUND.preloadAll();
SOUND.hookEffects();
SOUND.startMusicWatcher();
