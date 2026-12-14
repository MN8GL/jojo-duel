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
    fadeTimer: null
  },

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
    mih: 'sounds/made_in_heaven_test_animationyoutubetomp3.mp3'
  },

  shaGearAudio: null,
  shaGearPlaying: false,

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
      audio.addEventListener('loadeddata', () => {
        this.available[key] = true;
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
      if (targetName === 'battle') {
        activeTrack.currentTime = 0;
      }
      activeTrack.play().catch(() => {});
    }

    const targetVol = this.muted ? 0 : (targetName === 'battle' ? 0.34 : 0.38);

    this.bgm.fadeTimer = setInterval(() => {
      let done = true;

      if (inactiveTrack && !inactiveTrack.paused) {
        if (inactiveTrack.volume > 0.03) {
          inactiveTrack.volume = Math.max(0, inactiveTrack.volume - 0.04);
          done = false;
        } else {
          inactiveTrack.volume = 0;
          inactiveTrack.pause();
        }
      }

      if (activeTrack && !this.muted && activeTrack._ready) {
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
    const mode = (window.G && window.G.mode === 'play') ? 'battle' : 'lobby';
    this.switchMusic(mode);
  },

  startMusicWatcher() {
    setInterval(() => {
      const G = window.G;
      const inBattle = Boolean(G && G.mode === 'play');
      const hasShaOnField = inBattle && Boolean(
        (G.p1 && G.p1.hp > 0 && G.p1.stand && G.p1.stand.sha && G.p1.stand.sha.active) ||
        (G.enemy && G.enemy.hp > 0 && G.enemy.stand && G.enemy.stand.sha && G.enemy.stand.sha.active)
      );
      this.updateShaGearLoop(hasShaOnField);

      if (!this.unlocked) return;
      const desired = inBattle ? 'battle' : 'lobby';
      if (this.bgm.current !== desired) {
        this.switchMusic(desired);
      }
      const curTrack = this.bgm[desired];
      if (curTrack && !this.muted && curTrack.paused && curTrack._ready) {
        curTrack.volume = desired === 'battle' ? 0.34 : 0.38;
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

  toggleMute() {
    this.muted = !this.muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.85, this.ctx.currentTime, 0.02);
    }
    if (this.muted) {
      this.updateShaGearLoop(false);
    }
    ['lobby', 'battle'].forEach((name) => {
      const tr = this.bgm[name];
      if (!tr) return;
      if (this.muted) {
        tr.pause();
      } else if (this.bgm.current === name && this.unlocked && tr._ready) {
        tr.volume = name === 'battle' ? 0.34 : 0.38;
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
