window.EFFECTS = {
  shakeTimer: 0,
  shakePower: 0,
  waves: [],
  slashes: [],
  sparks: [],
  blood: [],
  oraFists: [],
  menacing: [],
  debris: [],
  dust: [],
  _pools: {
    waves: [],
    slashes: [],
    sparks: [],
    blood: [],
    oraFists: [],
    dust: []
  },
  _tsVigGrad: null,
  _tsVigKey: '',

  _acquire(kind) {
    const p = this._pools[kind];
    return (p && p.length > 0) ? p.pop() : {};
  },

  _release(kind, obj) {
    const p = this._pools[kind];
    if (p && p.length < 48) p.push(obj);
  },

  shake(power, dur) {
    this.shakePower = Math.max(this.shakePower, power);
    this.shakeTimer = Math.max(this.shakeTimer, dur);
  },

  addSlash(x, y, facing, color, isKick = false) {
    const gDir = (window.G && window.G.gravityDir) ? window.G.gravityDir : 0;
    const sl = this._acquire('slashes');
    sl.x = x; sl.y = y; sl.facing = facing; sl.color = color; sl.isKick = isKick; sl.gDir = gDir;
    sl.life = 0.22; sl.maxLife = 0.22;
    this.slashes.push(sl);
    if (!isKick && (color === '#38bdf8' || color === '#ff70a6' || color === '#4ade80' || color === '#fde047' || color === '#e2e8f0')) {
      this.addOraFist(x - (gDir === 0 ? facing * 15 : 0), y - (gDir !== 0 ? facing * (-gDir) * 15 : 0), facing, color);
    }
  },

  addOraFist(x, y, facing, color = '#38bdf8') {
    const isKira = color === '#ff70a6';
    const gDir = (window.G && window.G.gravityDir) ? window.G.gravityDir : 0;
    for (let i = 0; i < 3; i++) {
      let vx, vy, ox, oy;
      if (gDir === 0) {
        ox = x + (Math.random() - 0.5) * 28;
        oy = y + (Math.random() - 0.5) * 44;
        vx = facing * (460 + Math.random() * 240);
        vy = (Math.random() - 0.5) * 90;
      } else {
        const wallDir = facing * (-gDir);
        ox = x + (Math.random() - 0.5) * 44;
        oy = y + (Math.random() - 0.5) * 28;
        vx = (Math.random() - 0.5) * 90;
        vy = wallDir * (460 + Math.random() * 240);
      }

      this.oraFists.push({
        x: ox,
        y: oy,
        vx,
        vy,
        facing,
        gDir,
        isKira,
        color,
        size: 10 + Math.random() * 4,
        life: 0.22 + Math.random() * 0.1,
        maxLife: 0.32,
        text: Math.random() < 0.35 ? (isKira ? 'SHIBOBO!' : (color === '#38bdf8' ? 'ORA!' : ((color === '#fde047' || color === '#facc15') ? 'MUDA!' : 'USHAA!'))) : ''
      });
    }
  },

  addBlood(x, y, count = 14, power = 1) {
    for (let i = 0; i < count; i++) {
      const ang = -Math.PI * 0.15 - Math.random() * Math.PI * 0.7 + (Math.random() - 0.5) * 1.4;
      const spd = (90 + Math.random() * 230) * power;
      this.blood.push({
        x: x + (Math.random() - 0.5) * 10,
        y: y + (Math.random() - 0.5) * 12,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 50,
        r: 2.2 + Math.random() * 3.4,
        color: Math.random() < 0.65 ? '#c1121f' : '#780000',
        life: 0.45 + Math.random() * 0.35,
        gravity: 680
      });
    }
  },

  addExplosion(x, y, color, radius = 95) {
    this.shake(13, 0.36);
    this.waves.push({
      x, y, color, r: 10, maxR: radius,
      life: 0.35, maxLife: 0.35
    });
    this.addBlood(x, y, 22, 1.35);
    for (let i = 0; i < 24; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 130 + Math.random() * 270;
      this.sparks.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 60,
        color: i % 2 === 0 ? color : '#ffbe0b',
        size: 3 + Math.random() * 4.2,
        life: 0.4 + Math.random() * 0.35,
        gravity: 480
      });
    }
  },

  addHitSpark(x, y, color) {
    this.shake(5.5, 0.14);
    const w = this._acquire('waves');
    w.x = x; w.y = y; w.color = color; w.r = 5; w.maxR = 50; w.life = 0.18; w.maxLife = 0.18;
    this.waves.push(w);
    const inTs = Boolean(window.G && G.timeStop && G.timeStop.active);
    // В Остановке Времени ограничиваем число одновременно спавнящихся частиц ради стабильного FPS
    this.addBlood(x, y, inTs ? 4 : 10, 0.9);
    const sparkCount = inTs ? 5 : 9;
    for (let i = 0; i < sparkCount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 95 + Math.random() * 185;
      const sp = this._acquire('sparks');
      sp.x = x; sp.y = y;
      sp.vx = Math.cos(ang) * spd;
      sp.vy = Math.sin(ang) * spd;
      sp.color = color;
      sp.size = 2.5 + Math.random() * 2.5;
      sp.life = 0.25 + Math.random() * 0.2;
      sp.gravity = 220;
      this.sparks.push(sp);
    }
  },

  addGroundImpactDust(x, groundY, intensity = 1) {
    const count = Math.max(3, Math.round(5 * intensity));
    for (let i = 0; i < count; i++) {
      const side = (i % 2 === 0 ? -1 : 1);
      const d = this._acquire('dust');
      d.x = x + side * (22 + Math.random() * 68);
      d.y = groundY - 4 - Math.random() * 10;
      d.vx = side * (45 + Math.random() * 95) * intensity;
      d.vy = -18 - Math.random() * 42;
      d.r = 7 + Math.random() * 8 * intensity;
      d.grow = 20 + Math.random() * 14;
      d.color = i % 2 === 0 ? 'rgba(203, 213, 225, 0.45)' : 'rgba(148, 163, 184, 0.36)';
      d.life = 0.36 + Math.random() * 0.24;
      d.maxLife = 0.60;
      this.dust.push(d);
    }
    for (let i = 0; i < 4; i++) {
      const sp = this._acquire('sparks');
      sp.x = x + (Math.random() - 0.5) * 110;
      sp.y = groundY - 4;
      sp.vx = (Math.random() - 0.5) * 240;
      sp.vy = -80 - Math.random() * 140;
      sp.color = i % 2 === 0 ? '#fde047' : '#cbd5e1';
      sp.size = 2.4 + Math.random() * 2.2;
      sp.life = 0.22 + Math.random() * 0.16;
      sp.gravity = 480;
      this.sparks.push(sp);
    }
  },

  addMenacing(x, y, color = '#c77dff') {
    this.menacing.push({
      x: x + (Math.random() - 0.5) * 40,
      y: y - 40 - Math.random() * 50,
      color,
      life: 1.1,
      maxLife: 1.1
    });
  },

  addStringLatch(x, y) {
    this.waves.push({
      x, y, color: '#38bdf8', r: 4, maxR: 34,
      life: 0.22, maxLife: 0.22
    });
    for (let i = 0; i < 8; i++) {
      const ang = (Math.PI * 2 * i) / 8 + (Math.random() - 0.5) * 0.4;
      const spd = 65 + Math.random() * 110;
      this.sparks.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        color: i % 2 === 0 ? '#e0f2fe' : '#38bdf8',
        size: 2.2 + Math.random() * 2,
        life: 0.22 + Math.random() * 0.14,
        gravity: 90
      });
    }
  },

  addCrateShatter(x, y, impactVx = 0, impactVy = 0) {
    this.shake(10, 0.28);
    this.waves.push({
      x, y, color: '#e9c46a', r: 8, maxR: 68,
      life: 0.28, maxLife: 0.28
    });

    const dirX = Math.abs(impactVx) > 20 ? Math.sign(impactVx) : (Math.random() < 0.5 ? 1 : -1);

    // 6 крупных деревянных досок с текстурой и гвоздями
    const woodColors = ['#c88b4b', '#b27438', '#d89e5c', '#9c612b', '#a86b32'];
    for (let i = 0; i < 6; i++) {
      const spread = (Math.random() - 0.5) * 2.2;
      const baseAng = -Math.PI * 0.5 + spread + dirX * 0.25;
      const spd = 150 + Math.random() * 220;
      this.debris.push({
        kind: 'plank',
        x: x + (Math.random() - 0.5) * 22,
        y: y + (Math.random() - 0.5) * 20,
        vx: Math.cos(baseAng) * spd + impactVx * 0.16,
        vy: Math.sin(baseAng) * spd - 90,
        w: 16 + Math.random() * 12,
        h: 5.5 + Math.random() * 3.5,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 14,
        color: woodColors[i % woodColors.length],
        stroke: '#4a2b13',
        gravity: 940,
        bounces: 1,
        life: 0.78 + Math.random() * 0.36,
        maxLife: 1.14
      });
    }

    // 10 острых деревянных щепок
    for (let i = 0; i < 10; i++) {
      const ang = -Math.PI * 0.1 - Math.random() * Math.PI * 0.8 + (Math.random() - 0.5) * 0.8;
      const spd = 180 + Math.random() * 260;
      this.debris.push({
        kind: 'splinter',
        x: x + (Math.random() - 0.5) * 18,
        y: y + (Math.random() - 0.5) * 16,
        vx: Math.cos(ang) * spd + impactVx * 0.14,
        vy: Math.sin(ang) * spd - 65,
        w: 8 + Math.random() * 7,
        h: 2.2 + Math.random() * 1.8,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 22,
        color: i % 2 === 0 ? '#ddb892' : '#9c612b',
        stroke: '#3f230d',
        gravity: 860,
        bounces: 0,
        life: 0.55 + Math.random() * 0.3,
        maxLife: 0.85
      });
    }

    // 7 облачков древесной пыли
    for (let i = 0; i < 7; i++) {
      this.dust.push({
        x: x + (Math.random() - 0.5) * 26,
        y: y + (Math.random() - 0.5) * 22,
        vx: (Math.random() - 0.5) * 75 + impactVx * 0.08,
        vy: -25 - Math.random() * 55,
        r: 9 + Math.random() * 10,
        grow: 24 + Math.random() * 18,
        color: i % 2 === 0 ? 'rgba(218, 194, 158, 0.52)' : 'rgba(180, 152, 118, 0.42)',
        life: 0.45 + Math.random() * 0.28,
        maxLife: 0.73
      });
    }
  },

  addBrickShatter(x, y, impactVx = 0, impactVy = 0) {
    this.shake(5.5, 0.14);
    this.waves.push({
      x, y, color: '#e07a5f', r: 5, maxR: 42,
      life: 0.18, maxLife: 0.18
    });

    const impactDirX = Math.abs(impactVx) > 20 ? -Math.sign(impactVx) : (Math.random() < 0.5 ? 1 : -1);
    const brickColors = ['#b84a33', '#9e3622', '#c85a3a', '#7f2718'];

    // 6 осколков кирпича, разлетающихся с учётом направления удара
    for (let i = 0; i < 6; i++) {
      const cone = (Math.random() - 0.5) * 1.6;
      const spd = 140 + Math.random() * 210;
      const vx = impactDirX * (60 + Math.random() * 170) + Math.cos(cone) * spd * 0.45;
      const vy = -90 - Math.random() * 160 + impactVy * 0.15;
      this.debris.push({
        kind: 'brick_chunk',
        x: x + (Math.random() - 0.5) * 12,
        y: y + (Math.random() - 0.5) * 10,
        vx,
        vy,
        w: 6 + Math.random() * 5,
        h: 4.5 + Math.random() * 4,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 24,
        color: brickColors[i % brickColors.length],
        stroke: '#3b120b',
        gravity: 980,
        bounces: 1,
        life: 0.52 + Math.random() * 0.26,
        maxLife: 0.78
      });
    }

    // 12 мелких частиц кирпичной крошки
    for (let i = 0; i < 12; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 90 + Math.random() * 210;
      this.debris.push({
        kind: 'crumb',
        x: x + (Math.random() - 0.5) * 10,
        y: y + (Math.random() - 0.5) * 10,
        vx: Math.cos(ang) * spd + impactDirX * 55,
        vy: Math.sin(ang) * spd - 60,
        w: 2.2 + Math.random() * 2.2,
        h: 2.0 + Math.random() * 2.0,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 18,
        color: i % 2 === 0 ? '#d66549' : '#6b2215',
        stroke: '',
        gravity: 860,
        bounces: 0,
        life: 0.34 + Math.random() * 0.22,
        maxLife: 0.56
      });
    }

    // 5 кратковременных облачков кирпичной пыли
    for (let i = 0; i < 5; i++) {
      this.dust.push({
        x: x + (Math.random() - 0.5) * 16,
        y: y + (Math.random() - 0.5) * 14,
        vx: impactDirX * (25 + Math.random() * 45) + (Math.random() - 0.5) * 40,
        vy: -18 - Math.random() * 38,
        r: 6 + Math.random() * 7,
        grow: 20 + Math.random() * 14,
        color: i % 2 === 0 ? 'rgba(205, 118, 92, 0.46)' : 'rgba(186, 174, 168, 0.38)',
        life: 0.28 + Math.random() * 0.16,
        maxLife: 0.44
      });
    }
  },

  addCarCrash(x, y, dir = 1) {
    this.shake(14, 0.38);
    if (window.SOUND && SOUND.playMetalCrash) SOUND.playMetalCrash(true);

    this.waves.push({
      x, y, color: '#f97316', r: 10, maxR: 105,
      life: 0.36, maxLife: 0.36
    });

    // Разлёт элементов автомобиля: капот, двери, бампер и колёса
    const panelColors = ['#dc2626', '#991b1b', '#e2e8f0', '#475569', '#ef4444'];
    for (let i = 0; i < 7; i++) {
      const ang = (Math.random() - 0.5) * 2.4;
      const spd = 180 + Math.random() * 260;
      const vx = -dir * (110 + Math.random() * 210) + Math.cos(ang) * spd * 0.4;
      const vy = Math.sin(ang) * spd;
      this.debris.push({
        kind: i < 2 ? 'car_wheel' : 'car_panel',
        x: x + (Math.random() - 0.5) * 24,
        y: y + (Math.random() - 0.5) * 34,
        vx,
        vy,
        w: i < 2 ? 15 : (16 + Math.random() * 14),
        h: i < 2 ? 15 : (7 + Math.random() * 6),
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 16,
        color: panelColors[i % panelColors.length],
        stroke: '#0f172a',
        gravity: 340,
        bounces: 0,
        life: 0.72 + Math.random() * 0.32,
        maxLife: 1.04
      });
    }

    // Огненно-металлические искры удара
    for (let i = 0; i < 16; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 160 + Math.random() * 320;
      this.sparks.push({
        x, y,
        vx: -dir * 90 + Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        color: i % 2 === 0 ? '#fde047' : '#f97316',
        size: 3 + Math.random() * 3.5,
        life: 0.35 + Math.random() * 0.25,
        gravity: 220
      });
    }

    // Плотный дым и пыль от столкновения машины
    for (let i = 0; i < 9; i++) {
      this.dust.push({
        x: x + (Math.random() - 0.5) * 30,
        y: y + (Math.random() - 0.5) * 40,
        vx: -dir * (30 + Math.random() * 80) + (Math.random() - 0.5) * 45,
        vy: (Math.random() - 0.5) * 90,
        r: 12 + Math.random() * 12,
        grow: 32 + Math.random() * 20,
        color: i % 2 === 0 ? 'rgba(100, 116, 139, 0.52)' : 'rgba(203, 213, 225, 0.42)',
        life: 0.52 + Math.random() * 0.32,
        maxLife: 0.84
      });
    }
  },

  addScrapCrash(x, y, dir = 1) {
    this.shake(8.5, 0.24);
    if (window.SOUND && SOUND.playMetalCrash) SOUND.playMetalCrash(false);

    this.waves.push({
      x, y, color: '#94a3b8', r: 8, maxR: 72,
      life: 0.28, maxLife: 0.28
    });

    // Разлёт отдельных металлических деталей: балки, шестерни, трубы и обломки
    const metalColors = ['#94a3b8', '#64748b', '#cbd5e1', '#78350f', '#475569'];
    for (let i = 0; i < 11; i++) {
      const ang = (Math.random() - 0.5) * 2.6;
      const spd = 140 + Math.random() * 230;
      const vx = -dir * (85 + Math.random() * 180) + Math.cos(ang) * spd * 0.45;
      const vy = Math.sin(ang) * spd;
      const kind = i % 3 === 0 ? 'metal_gear' : 'metal_bar';
      this.debris.push({
        kind,
        x: x + (Math.random() - 0.5) * 26,
        y: y + (Math.random() - 0.5) * 28,
        vx,
        vy,
        w: kind === 'metal_gear' ? (10 + Math.random() * 5) : (12 + Math.random() * 14),
        h: kind === 'metal_gear' ? (10 + Math.random() * 5) : (3.5 + Math.random() * 3.5),
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 22,
        color: metalColors[i % metalColors.length],
        stroke: '#0f172a',
        gravity: 300,
        bounces: 0,
        life: 0.62 + Math.random() * 0.3,
        maxLife: 0.92
      });
    }

    // Яркие искры от скрежета металла
    for (let i = 0; i < 14; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 130 + Math.random() * 260;
      this.sparks.push({
        x, y,
        vx: -dir * 70 + Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        color: i % 2 === 0 ? '#fef08a' : '#38bdf8',
        size: 2.4 + Math.random() * 2.6,
        life: 0.28 + Math.random() * 0.22,
        gravity: 180
      });
    }

    for (let i = 0; i < 6; i++) {
      this.dust.push({
        x: x + (Math.random() - 0.5) * 22,
        y: y + (Math.random() - 0.5) * 26,
        vx: -dir * (25 + Math.random() * 55) + (Math.random() - 0.5) * 35,
        vy: (Math.random() - 0.5) * 65,
        r: 8 + Math.random() * 9,
        grow: 22 + Math.random() * 14,
        color: 'rgba(148, 163, 184, 0.42)',
        life: 0.38 + Math.random() * 0.22,
        maxLife: 0.60
      });
    }
  },

  update(dt, worldFrozen = false) {
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      if (this.shakeTimer === 0) this.shakePower = 0;
    }
    for (let i = this.waves.length - 1; i >= 0; i--) {
      const w = this.waves[i];
      w.life -= dt;
      w.r = w.maxR * (1 - w.life / w.maxLife);
      if (w.life <= 0) {
        this._release('waves', w);
        this.waves.splice(i, 1);
      }
    }
    for (let i = this.slashes.length - 1; i >= 0; i--) {
      const sl = this.slashes[i];
      sl.life -= dt;
      if (sl.life <= 0) {
        this._release('slashes', sl);
        this.slashes.splice(i, 1);
      }
    }
    for (let i = this.oraFists.length - 1; i >= 0; i--) {
      const f = this.oraFists[i];
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.life -= dt;
      if (f.life <= 0) this.oraFists.splice(i, 1);
    }
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += s.gravity * dt;
      s.life -= dt;
      if (s.life <= 0) {
        this._release('sparks', s);
        this.sparks.splice(i, 1);
      }
    }
    for (let i = this.menacing.length - 1; i >= 0; i--) {
      const m = this.menacing[i];
      m.y -= 28 * dt;
      m.life -= dt;
      if (m.life <= 0) this.menacing.splice(i, 1);
    }

    // Во время Остановки Времени не пересчитываем физику замороженных частиц мира (экономия CPU + визуальная заморозка!)
    if (worldFrozen) return;

    for (let i = this.blood.length - 1; i >= 0; i--) {
      const b = this.blood[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vy += b.gravity * dt;
      b.life -= dt;
      if (b.life <= 0) this.blood.splice(i, 1);
    }
    const groundY = (window.G && window.G.groundY) ? window.G.groundY : 650;
    for (let i = this.debris.length - 1; i >= 0; i--) {
      const d = this.debris[i];
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.vy += d.gravity * dt;
      d.rot += d.vr * dt;
      if (d.bounces > 0 && d.y >= groundY - d.h * 0.5 && d.vy > 0) {
        d.y = groundY - d.h * 0.5;
        d.vy = -d.vy * 0.38;
        d.vx *= 0.68;
        d.vr *= 0.6;
        d.bounces -= 1;
      }
      d.life -= dt;
      if (d.life <= 0) this.debris.splice(i, 1);
    }
    for (let i = this.dust.length - 1; i >= 0; i--) {
      const p = this.dust[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.pow(0.25, dt);
      p.r += p.grow * dt;
      p.life -= dt;
      if (p.life <= 0) {
        this._release('dust', p);
        this.dust.splice(i, 1);
      }
    }
  },

  applyCamera(ctx) {
    if (this.shakeTimer > 0) {
      const dx = (Math.random() - 0.5) * 2 * this.shakePower;
      const dy = (Math.random() - 0.5) * 2 * this.shakePower;
      ctx.translate(dx, dy);
    }
  },

  draw(ctx) {
    ctx.save();

    for (const w of this.waves) {
      const alpha = Math.max(0, w.life / w.maxLife);
      ctx.strokeStyle = w.color;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 4 * alpha;
      ctx.beginPath();
      ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
      ctx.stroke();
    }

    for (const b of this.blood) {
      const alpha = Math.max(0, Math.min(1, b.life * 2.2));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = b.color;
      const ang = Math.atan2(b.vy, b.vx);
      ctx.translate(b.x, b.y);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.ellipse(0, 0, b.r * 1.7, b.r * 0.75, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (const f of this.oraFists) {
      const alpha = Math.max(0, f.life / f.maxLife);
      ctx.save();
      ctx.translate(f.x, f.y);
      if (f.gDir !== 0) {
        ctx.rotate(-f.gDir * (Math.PI / 2));
      }
      ctx.scale(f.facing, 1);

      ctx.globalAlpha = alpha * 0.35;
      ctx.fillStyle = f.color;
      ctx.beginPath();
      ctx.roundRect(-38, -f.size * 0.85, f.size * 1.7 + 34, f.size * 1.7, 7);
      ctx.fill();

      ctx.globalAlpha = alpha * 0.9;
      ctx.fillStyle = f.color;
      ctx.beginPath();
      ctx.roundRect(-30, -f.size * 0.5, 32, f.size, 4);
      ctx.fill();

      ctx.fillStyle = f.isKira ? '#ffe5ec' : '#e0fbfc';
      ctx.strokeStyle = f.isKira ? '#590d22' : '#023e8a';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(-4, -f.size * 0.72, f.size * 1.35, f.size * 1.44, 5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffbe0b';
      ctx.fillRect(f.size * 0.55, -f.size * 0.5, 3, f.size);

      if (f.text) {
        ctx.scale(f.facing, 1);
        ctx.font = '900 13px sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2.5;
        ctx.strokeText(f.text, -22, -f.size - 4);
        ctx.fillText(f.text, -22, -f.size - 4);
      }
      ctx.restore();
    }

    for (const sl of this.slashes) {
      const alpha = Math.max(0, sl.life / sl.maxLife);
      ctx.save();
      ctx.translate(sl.x, sl.y);
      if (sl.gDir !== 0) {
        ctx.rotate(-sl.gDir * (Math.PI / 2));
      }
      ctx.scale(sl.facing, 1);
      ctx.strokeStyle = sl.color;
      const rad = sl.isKick ? 46 : 36;
      const a1 = sl.isKick ? -1.1 : -0.75;
      const a2 = sl.isKick ? 0.7 : 0.75;

      ctx.globalAlpha = alpha * 0.35;
      ctx.lineWidth = sl.isKick ? 13 : 10;
      ctx.beginPath();
      ctx.arc(0, 0, rad, a1, a2);
      ctx.stroke();

      ctx.globalAlpha = alpha;
      ctx.lineWidth = sl.isKick ? 5 : 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, rad, a1, a2);
      ctx.stroke();
      ctx.restore();
    }

    for (const s of this.sparks) {
      ctx.fillStyle = s.color;
      ctx.globalAlpha = Math.max(0, Math.min(1, s.life * 2));
      ctx.fillRect(s.x - s.size / 2, s.y - s.size / 2, s.size, s.size);
    }

    for (const m of this.menacing) {
      const alpha = Math.max(0, m.life / m.maxLife);
      ctx.font = 'bold 18px sans-serif';
      ctx.fillStyle = m.color;
      ctx.globalAlpha = alpha;
      ctx.fillText('ゴゴゴ', m.x, m.y);
    }

    for (const p of this.dust) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (const d of this.debris) {
      const alpha = Math.max(0, Math.min(1, (d.life / d.maxLife) * 1.6));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(d.x, d.y);
      ctx.rotate(d.rot);
      ctx.fillStyle = d.color;
      if (d.kind === 'plank') {
        ctx.fillRect(-d.w * 0.5, -d.h * 0.5, d.w, d.h);
        ctx.strokeStyle = d.stroke;
        ctx.lineWidth = 1.1;
        ctx.strokeRect(-d.w * 0.5, -d.h * 0.5, d.w, d.h);
        // Древесное волокно и шляпка гвоздя
        ctx.strokeStyle = 'rgba(74, 43, 19, 0.45)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(-d.w * 0.38, 0);
        ctx.lineTo(d.w * 0.38, 0.6);
        ctx.stroke();
        ctx.fillStyle = '#334155';
        ctx.beginPath();
        ctx.arc(d.w * 0.34, 0, 1.1, 0, Math.PI * 2);
        ctx.fill();
      } else if (d.kind === 'splinter') {
        ctx.beginPath();
        ctx.moveTo(-d.w * 0.5, 0);
        ctx.lineTo(d.w * 0.25, -d.h * 0.5);
        ctx.lineTo(d.w * 0.5, 0);
        ctx.lineTo(d.w * 0.25, d.h * 0.5);
        ctx.closePath();
        ctx.fill();
      } else if (d.kind === 'brick_chunk') {
        ctx.beginPath();
        ctx.moveTo(-d.w * 0.5, -d.h * 0.35);
        ctx.lineTo(d.w * 0.2, -d.h * 0.5);
        ctx.lineTo(d.w * 0.5, d.h * 0.1);
        ctx.lineTo(d.w * 0.15, d.h * 0.5);
        ctx.lineTo(-d.w * 0.45, d.h * 0.35);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = d.stroke;
        ctx.lineWidth = 1.0;
        ctx.stroke();
      } else if (d.kind === 'car_wheel') {
        const r = d.w * 0.5;
        ctx.fillStyle = '#0f172a';
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#cbd5e1';
        ctx.beginPath(); ctx.arc(0, 0, r * 0.5, 0, Math.PI * 2); ctx.fill();
      } else if (d.kind === 'car_panel' || d.kind === 'metal_bar') {
        ctx.fillRect(-d.w * 0.5, -d.h * 0.5, d.w, d.h);
        ctx.strokeStyle = d.stroke;
        ctx.lineWidth = 1.1;
        ctx.strokeRect(-d.w * 0.5, -d.h * 0.5, d.w, d.h);
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        ctx.fillRect(-d.w * 0.42, -d.h * 0.35, d.w * 0.84, Math.max(1.2, d.h * 0.22));
      } else if (d.kind === 'metal_gear') {
        const r = d.w * 0.5;
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = d.stroke; ctx.lineWidth = 1.1; ctx.stroke();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath(); ctx.arc(0, 0, r * 0.35, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillRect(-d.w * 0.5, -d.h * 0.5, d.w, d.h);
      }
      ctx.restore();
    }
    ctx.restore();
  },

  drawItemStringPull(ctx, fighter) {
    if (!fighter || !fighter.pickup) return;
    const pk = fighter.pickup;
    const p = Math.min(1, pk.elapsed / Math.max(0.05, pk.duration));
    const t = Date.now() * 0.022;

    if (pk.mode === 'string') {
      const f = fighter.facing || 1;
      const shoulderX = fighter.x + f * 6;
      const shoulderY = fighter.y - 101;
      const dxTarget = pk.curX - shoulderX;
      const dyTarget = pk.curY - shoulderY;
      const aimLen = Math.hypot(dxTarget, dyTarget) || 1;
      const armReach = 34;
      const handX = shoulderX + (dxTarget / aimLen) * armReach;
      const handY = shoulderY + (dyTarget / aimLen) * armReach;

      ctx.save();
      const fadeOut = p > 0.90 ? Math.max(0, 1 - (p - 0.90) / 0.10) : 1;
      ctx.globalAlpha = fadeOut;

      // Фаза 1: вылет нити к предмету (0.00 -> 0.22)
      const extendT = p < 0.22 ? Math.min(1, p / 0.22) : 1;
      const tipX = handX + (pk.curX - handX) * extendT;
      const tipY = handY + (pk.curY - handY) * extendT;

      const dist = Math.hypot(tipX - handX, tipY - handY);
      const nx = dist > 1 ? -(tipY - handY) / dist : 0;
      const ny = dist > 1 ? (tipX - handX) / dist : 1;

      // Волнообразное натяжение: сильная волна при броске нити, тугая струна при тяге
      const tensionWave = p < 0.22
        ? Math.sin(t * 2.2) * Math.min(18, dist * 0.08)
        : (p < 0.38 ? Math.sin(t * 3.5) * 4.5 : Math.sin(t * 2.4) * 2.2);

      const midX = (handX + tipX) * 0.5 + nx * tensionWave;
      const midY = (handY + tipY) * 0.5 + ny * tensionWave;

      // Внешнее свечение нити Stone Free
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
      ctx.lineWidth = 6.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(handX, handY);
      ctx.quadraticCurveTo(midX, midY, tipX, tipY);
      ctx.stroke();

      // Основная двойная сплетённая нить
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(handX, handY);
      ctx.quadraticCurveTo(midX, midY, tipX, tipY);
      ctx.stroke();

      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(handX, handY);
      ctx.quadraticCurveTo(
        midX - nx * (tensionWave * 0.6 + 2.5),
        midY - ny * (tensionWave * 0.6 + 2.5),
        tipX,
        tipY
      );
      ctx.stroke();

      // Свечение у запястья / пальцев Джолин
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.arc(handX, handY, 3.6 + Math.sin(t * 2) * 0.8, 0, Math.PI * 2);
      ctx.fill();

      // Бегущие по нити световые импульсы натяжения (от предмета к Джолин)
      if (p >= 0.22 && dist > 30) {
        for (let i = 0; i < 3; i++) {
          const u = 1 - ((t * 0.28 + i / 3) % 1);
          const bx = (1 - u) * (1 - u) * handX + 2 * (1 - u) * u * midX + u * u * tipX;
          const by = (1 - u) * (1 - u) * handY + 2 * (1 - u) * u * midY + u * u * tipY;
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(bx, by, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (p < 0.22) {
        // Яркий наконечник летящей нити
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(tipX, tipY, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Фаза 2-4: обвитие предмета нитями Stone Free
      if (p >= 0.22) {
        const wrapAlpha = Math.min(1, (p - 0.22) / 0.14) * fadeOut;
        const rx = pk.type === 'crate' ? 22 : 14;
        const ry = pk.type === 'crate' ? 19 : 9;
        ctx.save();
        ctx.translate(pk.curX, pk.curY);
        ctx.rotate(pk.rot || 0);
        ctx.globalAlpha = wrapAlpha;

        for (let k = -1; k <= 1; k++) {
          ctx.strokeStyle = k === 0 ? '#e0f2fe' : '#38bdf8';
          ctx.lineWidth = k === 0 ? 2.2 : 1.7;
          ctx.beginPath();
          ctx.ellipse(0, k * (pk.type === 'crate' ? 6 : 2.5), rx, ry * 0.42, k * 0.28, 0, Math.PI * 2);
          ctx.stroke();
        }
        // Перекрёстный захват
        ctx.strokeStyle = '#7dd3fc';
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(-rx * 0.78, -ry * 0.75);
        ctx.lineTo(rx * 0.78, ry * 0.75);
        ctx.moveTo(rx * 0.78, -ry * 0.75);
        ctx.lineTo(-rx * 0.78, ry * 0.75);
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore();
    }

    // Аккуратный индикатор прогресса подбора для тяжёлого ящика (2с Джолин / 1с остальные)
    if (pk.type === 'crate' && p < 0.98) {
      const barW = 42;
      const barH = 5;
      const bx = pk.curX - barW * 0.5;
      const by = pk.curY - 30;
      ctx.save();
      ctx.fillStyle = 'rgba(10, 6, 20, 0.78)';
      ctx.strokeStyle = pk.mode === 'string' ? '#38bdf8' : '#fee440';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(bx, by, barW, barH, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = pk.mode === 'string' ? '#00f5d4' : '#fee440';
      ctx.beginPath();
      ctx.roundRect(bx + 1, by + 1, Math.max(0, (barW - 2) * p), barH - 2, 2);
      ctx.fill();
      ctx.restore();
    }
  },

  drawChokeStrings(ctx, attacker, target) {
    if (!target || target.choke <= 0) return;
    const gDir = (window.G && window.G.gravityDir) ? window.G.gravityDir : 0;
    const t = Date.now() * 0.032;
    const resist = 1 + (target.chokeBonusTotal || 0) * 1.4;
    const thrash = Math.sin(t * 1.35) * 4.5 * resist;

    ctx.save();
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 10;

    if (gDir !== 0) {
      const neckX = target.x - gDir * 96;
      const neckY = target.y + thrash;
      const chestX = target.x - gDir * 74;
      const startX = attacker.x - gDir * 84;
      const startY = attacker.y + attacker.facing * (-gDir) * 26;

      // Туго натянутые нити от Джолин к шее и рукам врага
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.92)';
      ctx.lineWidth = 2.1;
      [-4, 0, 4].forEach((off, idx) => {
        ctx.beginPath();
        ctx.moveTo(startX + off, startY);
        ctx.quadraticCurveTo(
          (startX + neckX) * 0.5 + Math.sin(t + idx) * 6,
          (startY + neckY) * 0.5,
          idx === 1 ? neckX : chestX,
          neckY + off * 2
        );
        ctx.stroke();
      });

      // Петля на шее
      for (let i = -2; i <= 2; i++) {
        ctx.strokeStyle = i % 2 === 0 ? '#e0f2fe' : '#38bdf8';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.ellipse(neckX + i * 2.5, neckY, 4.2, 13 + Math.sin(t + i) * 1.8, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Жгут, связывающий плечи и руки врага
      for (let i = -3; i <= 3; i++) {
        ctx.strokeStyle = i % 2 === 0 ? '#7dd3fc' : '#0284c7';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(chestX + i * 3, neckY, 5.5, 19 + Math.cos(t + i) * 2, 0.15, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else {
      const tx = target.x + thrash;
      const ty = target.y + 7 + Math.abs(Math.sin(t * 0.9)) * 4.5;
      const neckY = ty - 98;
      const chestY = ty - 76;
      const waistY = ty - 58;
      const startX = attacker.x + attacker.facing * 26;
      const startY = attacker.y - 84;

      // 3 туго натянутые нити от рук Джолин к шее и связанным рукам врага
      const anchors = [
        { x: tx, y: neckY, col: '#e0f2fe', w: 2.3 },
        { x: tx - 8, y: chestY, col: '#38bdf8', w: 2.0 },
        { x: tx + 8, y: chestY + 8, col: '#7dd3fc', w: 1.8 }
      ];
      anchors.forEach((pt, idx) => {
        const midX = (startX + pt.x) * 0.5;
        const midY = (startY + pt.y) * 0.5 + Math.sin(t * 1.6 + idx * 2) * 5;
        ctx.strokeStyle = pt.col;
        ctx.lineWidth = pt.w;
        ctx.beginPath();
        ctx.moveTo(startX, startY + (idx - 1) * 3);
        ctx.quadraticCurveTo(midX, midY, pt.x, pt.y);
        ctx.stroke();

        // Бегущий импульс натяжения по нити
        const pulseU = (t * 0.45 + idx * 0.33) % 1;
        const px = (1 - pulseU) * (1 - pulseU) * startX + 2 * (1 - pulseU) * pulseU * midX + pulseU * pulseU * pt.x;
        const py = (1 - pulseU) * (1 - pulseU) * startY + 2 * (1 - pulseU) * pulseU * midY + pulseU * pulseU * pt.y;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(px, py, 2.6, 0, Math.PI * 2);
        ctx.fill();
      });

      // 1. Многослойный удавочный ошейник на шее врага
      for (let i = -2; i <= 2; i++) {
        const rx = 12.5 + Math.sin(t * 1.5 + i) * 1.6;
        ctx.strokeStyle = i % 2 === 0 ? '#e0f2fe' : '#38bdf8';
        ctx.lineWidth = i === 0 ? 2.4 : 1.7;
        ctx.beginPath();
        ctx.ellipse(tx, neckY + i * 2.4, rx, 3.8, Math.sin(t + i) * 0.12, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 2. Тугой спиральный жгут, приматывающий руки и локти врага к груди
      for (let i = -3; i <= 3; i++) {
        const yRing = chestY + i * 3.4;
        const rx = 18.5 + Math.cos(t * 1.8 + i) * 2.2;
        ctx.strokeStyle = i % 2 === 0 ? '#7dd3fc' : '#0284c7';
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.ellipse(tx, yRing, rx, 5.2, (i % 2 === 0 ? 0.14 : -0.14), 0, Math.PI * 2);
        ctx.stroke();
      }

      // Крест-накрест перетяжка поверх предплечий и кистей
      ctx.strokeStyle = '#bae6fd';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(tx - 16, chestY - 10);
      ctx.lineTo(tx + 16, chestY + 12);
      ctx.moveTo(tx + 16, chestY - 10);
      ctx.lineTo(tx - 16, chestY + 12);
      ctx.stroke();

      // 3. Кисти врага, связанные у горла и дёргающиеся в попытке разорвать нити
      const pull = Math.sin(t * 1.9) * 3.5 * resist;
      const leftHandX = tx - 12 + pull;
      const rightHandX = tx + 12 - pull;
      const handsY = neckY + 14;

      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(leftHandX, handsY);
      ctx.lineTo(tx, neckY + 2);
      ctx.lineTo(rightHandX, handsY);
      ctx.stroke();

      // Кольца-кандалы на запястьях врага
      [leftHandX, rightHandX].forEach((hx) => {
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.arc(hx, handsY, 5.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(hx, handsY + 3, 4.5, 0, Math.PI * 2);
        ctx.stroke();
      });

      // Свободные развевающиеся кончики нитей с боков связанного тела
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.85)';
      ctx.lineWidth = 1.4;
      [-1, 1].forEach((side, sIdx) => {
        const wave = Math.sin(t * 2.2 + sIdx) * 7;
        ctx.beginPath();
        ctx.moveTo(tx + side * 17, waistY);
        ctx.quadraticCurveTo(tx + side * (26 + wave), waistY - 6, tx + side * (32 + wave), waistY + 8);
        ctx.stroke();
      });

      // Индикатор удушья над головой врага
      ctx.shadowBlur = 0;
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#7dd3fc';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3;
      ctx.strokeText(`🌀 УДУШЬЕ: ${target.choke.toFixed(1)}с`, tx, neckY - 34);
      ctx.fillText(`🌀 УДУШЬЕ: ${target.choke.toFixed(1)}с`, tx, neckY - 34);
    }

    ctx.restore();
  },

  drawJolyneCocoon(ctx, e, groundY) {
    if (!e || e.suspended <= 0) return;
    const gDir = (window.G && window.G.gravityDir) ? window.G.gravityDir : 0;
    const W = window.innerWidth || 1200;
    const t = Date.now() * 0.022;

    const maxSusp = e.suspendedMax || 3.1;
    const elapsed = Math.max(0, maxSusp - e.suspended);

    const rawLift = Math.min(1, elapsed / 0.45);
    const liftEase = 1 - Math.pow(1 - rawLift, 3);

    const wrapProg = Math.max(0, Math.min(1, (elapsed - 0.12) / 0.72));
    const isWrapping = elapsed < 0.92;
    const pulse = Math.sin(t * 2.0) * 1.6;

    const owner = (window.G && window.G.p1 && window.G.p1.oraTimer > 0)
      ? window.G.p1
      : ((window.G && window.G.enemy && window.G.enemy.oraTimer > 0) ? window.G.enemy : null);

    ctx.save();
    let centerX = e.x;
    let centerY = groundY - 120;

    if (gDir !== 0) {
      const startCenterX = e.x - gDir * 65;
      const endCenterX = e.x - gDir * 120;
      centerX = startCenterX + (endCenterX - startCenterX) * liftEase;
      centerY = e.y;

      ctx.strokeStyle = 'rgba(125, 211, 252, 0.92)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(gDir === -1 ? W : 0, centerY);
      ctx.lineTo(centerX + gDir * 64, centerY);
      ctx.stroke();

      ctx.translate(centerX, centerY);
      ctx.rotate(-gDir * (Math.PI / 2));
    } else {
      const startCenterY = e.y - 65;
      const endCenterY = groundY - 120;
      centerY = startCenterY + (endCenterY - startCenterY) * liftEase;

      ctx.strokeStyle = 'rgba(125, 211, 252, 0.95)';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(e.x, 0);
      ctx.lineTo(e.x, centerY - 62);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(56, 189, 248, 0.6)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(e.x - 4, 0);
      ctx.quadraticCurveTo(e.x + Math.sin(t) * 6, centerY * 0.4, e.x - 2, centerY - 60);
      ctx.moveTo(e.x + 4, 0);
      ctx.quadraticCurveTo(e.x - Math.sin(t) * 6, centerY * 0.6, e.x + 2, centerY - 60);
      ctx.stroke();

      if (owner) {
        const handX = owner.x + owner.facing * 36;
        const handY = owner.y - 82;
        const activeWrapY = centerY - 62 + 110 * wrapProg;

        ctx.strokeStyle = isWrapping ? '#7dd3fc' : 'rgba(56, 189, 248, 0.72)';
        ctx.lineWidth = isWrapping ? 2.2 : 1.6;

        for (let k = 0; k < 3; k++) {
          const swing = Math.sin(t * 4.5 + k * 2.1) * (isWrapping ? 28 : 12);
          const targetY = isWrapping ? (activeWrapY - k * 14) : (centerY - 25 + k * 24);
          const targetX = e.x + swing;

          ctx.beginPath();
          ctx.moveTo(handX, handY + (k - 1) * 5);
          ctx.quadraticCurveTo(
            (handX + targetX) * 0.5,
            (handY + targetY) * 0.5 + Math.cos(t * 3.8 + k) * 22,
            targetX,
            targetY
          );
          ctx.stroke();

          if (isWrapping) {
            ctx.fillStyle = '#e0f2fe';
            ctx.beginPath();
            ctx.arc(targetX, targetY, 3.2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      ctx.translate(centerX, centerY);
    }

    if (wrapProg > 0.02) {
      const auraGrad = ctx.createRadialGradient(0, 0, 10, 0, 0, 86);
      auraGrad.addColorStop(0, 'rgba(56, 189, 248, 0.34)');
      auraGrad.addColorStop(0.65, 'rgba(2, 132, 199, 0.15)');
      auraGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(0, 0, 86, 0, Math.PI * 2);
      ctx.fill();
    }

    if (wrapProg > 0.04) {
      const topLim = -64;
      const botLim = -64 + 112 * wrapProg;
      const midY = (topLim + botLim) * 0.5;
      const halfH = Math.max(4, (botLim - topLim) * 0.5);

      const shellGrad = ctx.createLinearGradient(-30, topLim, 30, botLim);
      shellGrad.addColorStop(0, 'rgba(14, 116, 144, 0.78)');
      shellGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.58)');
      shellGrad.addColorStop(1, 'rgba(125, 211, 252, 0.35)');
      ctx.fillStyle = shellGrad;
      ctx.beginPath();
      ctx.ellipse(0, midY, 30 + pulse, halfH, 0, 0, Math.PI * 2);
      ctx.fill();

      for (let y = topLim; y <= botLim; y += 5.0) {
        const norm = (y + 8) / 64;
        const rx = Math.max(9, (31 + pulse) * Math.sqrt(Math.max(0, 1 - norm * norm)));
        const phase = t * 2.8 + y * 0.16;
        const wobble = Math.sin(phase) * 2.2;

        ctx.strokeStyle = Math.abs(y % 10) < 5 ? 'rgba(224, 242, 254, 0.96)' : 'rgba(56, 189, 248, 0.9)';
        ctx.lineWidth = Math.abs(y % 10) < 5 ? 2.1 : 1.5;
        ctx.beginPath();
        ctx.ellipse(wobble, y, rx, 4.2, Math.sin(phase) * 0.16, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.strokeStyle = 'rgba(186, 230, 253, 0.94)';
      ctx.lineWidth = 2.0;
      for (let sIdx = 0; sIdx < 3; sIdx++) {
        ctx.beginPath();
        for (let step = 0; step <= 18; step++) {
          const frac = step / 18;
          const sy = topLim + (botLim - topLim) * frac;
          const norm = (sy + 8) / 64;
          const rx = Math.max(8, 32 * Math.sqrt(Math.max(0, 1 - norm * norm)));
          const ang = frac * Math.PI * 3.5 + t * 3.0 + (sIdx * Math.PI * 2) / 3;
          const sx = Math.cos(ang) * rx;
          if (step === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
      }

      if (isWrapping) {
        const curNorm = (botLim + 8) / 64;
        const curRx = Math.max(10, 32 * Math.sqrt(Math.max(0, 1 - curNorm * curNorm)));
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.6;
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.ellipse(0, botLim, curRx + 2, 4.8, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.shadowBlur = 0;
      }

      ctx.strokeStyle = 'rgba(125, 211, 252, 0.88)';
      ctx.lineWidth = 1.5;
      const tipCount = Math.floor(wrapProg * 6);
      for (let i = 0; i < tipCount; i++) {
        const side = i % 2 === 0 ? 1 : -1;
        const wy = -46 + i * 15;
        const wave = Math.sin(t * 3.2 + i * 1.4) * 10;
        ctx.beginPath();
        ctx.moveTo(side * 26, wy);
        ctx.quadraticCurveTo(side * (38 + wave * 0.5), wy - 6, side * (46 + wave), wy + 6);
        ctx.stroke();
      }
    }

    if (owner && owner.oraTimer > 0 && elapsed >= 0.8) {
      const hitY = Math.sin(t * 8.0) * 30;
      const hitX = -owner.facing * 22;
      ctx.fillStyle = 'rgba(224, 242, 254, 0.95)';
      ctx.beginPath();
      ctx.arc(hitX, hitY, 7.5 + Math.sin(t * 12) * 3, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  },

  drawPucciWorldObjects(ctx, G, W, groundY) {
    const q = G.pucciQuest;
    if (!q) return;
    const t = Date.now() * 0.006;

    if (q.bone && !q.boneTaken) {
      const bx = q.bone.x;
      const by = groundY - 12 + Math.sin(t) * 3;
      ctx.save();

      const beam = ctx.createLinearGradient(bx, groundY - 120, bx, groundY);
      beam.addColorStop(0, 'rgba(253, 224, 71, 0)');
      beam.addColorStop(1, 'rgba(253, 224, 71, 0.38)');
      ctx.fillStyle = beam;
      ctx.fillRect(bx - 18, groundY - 120, 36, 120);

      ctx.translate(bx, by);
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(-14, -4, 28, 8, 3);
      ctx.arc(-14, -4, 5, 0, Math.PI * 2);
      ctx.arc(-14, 4, 5, 0, Math.PI * 2);
      ctx.arc(14, -4, 5, 0, Math.PI * 2);
      ctx.arc(14, 4, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fde047';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3;
      ctx.strokeText('▼ КОСТЬ ДИО [E]', 0, -24);
      ctx.fillText('▼ КОСТЬ ДИО [E]', 0, -24);
      ctx.restore();
    }

    if (q.ritualZone) {
      const rx = q.ritualZone.x;
      ctx.save();
      const grad = ctx.createLinearGradient(rx, groundY - 160, rx, groundY);
      grad.addColorStop(0, 'rgba(74, 222, 128, 0)');
      grad.addColorStop(1, 'rgba(74, 222, 128, 0.45)');
      ctx.fillStyle = grad;
      ctx.fillRect(rx - 28, groundY - 160, 56, 160);

      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(rx, groundY - 2, 32 + Math.sin(t * 2) * 4, 7, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#86efac';
      ctx.strokeStyle = '#052e16';
      ctx.lineWidth = 3;
      const label = q.ritualTimer > 0 ? `РИТУАЛ: ${q.ritualTimer.toFixed(1)}с` : '▼ ПОЛОЖИТЬ КОСТЬ [E]';
      ctx.strokeText(label, rx, groundY - 42);
      ctx.fillText(label, rx, groundY - 42);
      ctx.restore();
    }

    if (q.greenBaby) {
      const gx = q.greenBaby.x;
      const gy = groundY - 20 + Math.sin(t * 1.5) * 3;
      ctx.save();
      ctx.translate(gx, gy);
      ctx.fillStyle = 'rgba(74, 222, 128, 0.35)';
      ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = '#4ade80';
      ctx.strokeStyle = '#052e16';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.ellipse(0, 4, 10, 13, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -12, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#bbf7d0';
      ctx.strokeStyle = '#052e16';
      ctx.lineWidth = 3;
      ctx.strokeText('★ ЗЕЛЁНЫЙ РЕБЁНОК', 0, -30);
      ctx.fillText('★ ЗЕЛЁНЫЙ РЕБЁНОК', 0, -30);
      ctx.restore();
    }

    if (q.skyBeam) {
      const sx = q.skyBeam.x;
      const ty = q.skyBeam.targetY;
      ctx.save();
      const bGrad = ctx.createLinearGradient(sx, 0, sx, groundY);
      bGrad.addColorStop(0, 'rgba(253, 224, 71, 0.55)');
      bGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.32)');
      bGrad.addColorStop(1, 'rgba(56, 189, 248, 0.05)');
      ctx.fillStyle = bGrad;
      ctx.fillRect(sx - 26, 0, 52, groundY);

      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(sx, ty, 24 + Math.sin(t * 3) * 4, 0, Math.PI * 2);
      ctx.stroke();

      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fef08a';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3;
      ctx.strokeText('☀ ЛЕТИ СЮДА!', sx, ty - 32);
      ctx.fillText('☀ ЛЕТИ СЮДА!', sx, ty - 32);
      ctx.restore();
    }

    if (q.gravObjects && q.gravObjects.length > 0) {
      const H = window.innerHeight || 720;
      const layout = G.getGravityLayout ? G.getGravityLayout(W, H) : {
        leftWallX: Math.max(56, Math.round(W * 0.18)),
        rightWallX: Math.min(W - 56, Math.round(W * 0.82))
      };
      const spanX = Math.max(200, layout.rightWallX - layout.leftWallX);

      for (const obj of q.gravObjects) {
        ctx.save();
        const wallX = obj.dir === -1 ? layout.leftWallX : layout.rightWallX;
        const distRatio = Math.max(0.18, 1 - Math.abs(obj.x - wallX) / spanX);

        // Тень на целевой поверхности (растёт по мере приближения объекта)
        ctx.fillStyle = `rgba(0, 0, 0, ${0.22 + distRatio * 0.48})`;
        ctx.beginPath();
        ctx.ellipse(wallX - obj.dir * 3, obj.y, 7 + distRatio * 4, (obj.h || 60) * 0.46 * (0.55 + distRatio * 0.45), 0, 0, Math.PI * 2);
        ctx.fill();

        // Полосы скорости позади быстро падающей машины
        if (obj.type === 'car') {
          ctx.strokeStyle = 'rgba(254, 240, 138, 0.35)';
          ctx.lineWidth = 2.2;
          for (let s = -1; s <= 1; s++) {
            ctx.beginPath();
            ctx.moveTo(obj.x - obj.dir * 32, obj.y + s * 28);
            ctx.lineTo(obj.x - obj.dir * 86, obj.y + s * 28);
            ctx.stroke();
          }
        }

        ctx.translate(obj.x, obj.y);
        // Ориентируем модель параллельно новой поверхности пола + собственное вращение объекта
        ctx.rotate(-obj.dir * (Math.PI / 2) + (obj.rot || 0));

        if (obj.type === 'car') {
          // Крупная детализированная 3D-модель автомобиля (112x50)
          const cw = 112;
          const ch = 46;
          const hw = cw * 0.5;
          const hh = ch * 0.5;

          // 3D-крыша и верхний срез капота
          const topGrad = ctx.createLinearGradient(-hw, -hh - 10, hw, -hh);
          topGrad.addColorStop(0, '#f87171');
          topGrad.addColorStop(0.5, '#ef4444');
          topGrad.addColorStop(1, '#b91c1c');
          ctx.fillStyle = topGrad;
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(-hw + 6, -4);
          ctx.lineTo(-hw + 14, -12);
          ctx.lineTo(-24, -13);
          ctx.lineTo(-10, -hh - 8);
          ctx.lineTo(24, -hh - 8);
          ctx.lineTo(38, -12);
          ctx.lineTo(hw - 4, -10);
          ctx.lineTo(hw, -2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Основной боковой корпус автомобиля с металлическим бликом
          const bodyGrad = ctx.createLinearGradient(0, -hh, 0, hh);
          bodyGrad.addColorStop(0, '#ef4444');
          bodyGrad.addColorStop(0.45, '#dc2626');
          bodyGrad.addColorStop(1, '#7f1d1d');
          ctx.fillStyle = bodyGrad;
          ctx.beginPath();
          ctx.moveTo(-hw, 10);
          ctx.lineTo(-hw + 3, -5);
          ctx.lineTo(-26, -7);
          ctx.lineTo(-12, -hh);
          ctx.lineTo(22, -hh);
          ctx.lineTo(36, -6);
          ctx.lineTo(hw - 3, -4);
          ctx.lineTo(hw, 10);
          ctx.lineTo(hw - 4, 15);
          ctx.lineTo(-hw + 4, 15);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Остекление (лобовое, боковые и заднее стекло с бликом)
          const glassGrad = ctx.createLinearGradient(0, -hh + 2, 0, -6);
          glassGrad.addColorStop(0, '#e0f2fe');
          glassGrad.addColorStop(0.5, '#7dd3fc');
          glassGrad.addColorStop(1, '#0284c7');
          ctx.fillStyle = glassGrad;
          ctx.beginPath();
          ctx.moveTo(-20, -7);
          ctx.lineTo(-10, -hh + 3);
          ctx.lineTo(18, -hh + 3);
          ctx.lineTo(30, -7);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Стойка между стёклами и линия двери + ручка
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(4, -hh + 3); ctx.lineTo(4, 12);
          ctx.moveTo(-22, -6); ctx.lineTo(-22, 12);
          ctx.stroke();
          ctx.fillStyle = '#e2e8f0';
          ctx.fillRect(-10, -2, 7, 2.5);
          ctx.fillRect(10, -2, 7, 2.5);

          // Металлический блик вдоль борта и бамперы
          ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
          ctx.fillRect(-hw + 8, -2, cw - 16, 3);
          ctx.fillStyle = '#334155';
          ctx.fillRect(-hw - 2, 7, 10, 7);
          ctx.fillRect(hw - 8, 7, 10, 7);

          // Фары и задние фонари
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(hw - 6, -2, 6, 6);
          ctx.fillStyle = '#fca5a5';
          ctx.fillRect(-hw, -2, 5, 6);

          // Колёсные арки и детализированные колёса
          [-32, 32].forEach((wx) => {
            ctx.fillStyle = '#090d16';
            ctx.beginPath(); ctx.arc(wx, 15, 13.5, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 2; ctx.stroke();
            ctx.fillStyle = '#cbd5e1';
            ctx.beginPath(); ctx.arc(wx, 15, 7.2, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.4;
            const spin = t * 1.4;
            ctx.beginPath();
            ctx.moveTo(wx + Math.cos(spin) * 6, 15 + Math.sin(spin) * 6);
            ctx.lineTo(wx - Math.cos(spin) * 6, 15 - Math.sin(spin) * 6);
            ctx.moveTo(wx - Math.sin(spin) * 6, 15 + Math.cos(spin) * 6);
            ctx.lineTo(wx + Math.sin(spin) * 6, 15 - Math.cos(spin) * 6);
            ctx.stroke();
          });
        } else if (obj.type === 'scrap_pile') {
          // Куча железяк: отдельные металлические балки, трубы, гофрированный лист, шестерня и арматура
          // с лёгким независимым колебанием и смещением элементов относительно друг друга
          const sd = obj.seed || 1;
          const j1 = Math.sin(t * 2.2 + sd) * 2.8;
          const j2 = Math.cos(t * 2.7 + sd * 1.3) * 3.2;
          const j3 = Math.sin(t * 1.8 + sd * 0.7) * 0.18;

          // 1. Задняя погнутая стальная труба
          ctx.save();
          ctx.translate(-4 + j1, -6 - j2 * 0.5);
          ctx.rotate(-0.42 + j3);
          const pipeGrad = ctx.createLinearGradient(0, -5, 0, 5);
          pipeGrad.addColorStop(0, '#cbd5e1');
          pipeGrad.addColorStop(0.5, '#64748b');
          pipeGrad.addColorStop(1, '#334155');
          ctx.fillStyle = pipeGrad;
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.roundRect(-34, -5, 68, 10, 3); ctx.fill(); ctx.stroke();
          ctx.restore();

          // 2. Ржавый гофрированный металлический лист
          ctx.save();
          ctx.translate(6 - j2 * 0.6, 5 + j1 * 0.5);
          ctx.rotate(0.28 - j3 * 0.8);
          const plateGrad = ctx.createLinearGradient(-22, -14, 22, 14);
          plateGrad.addColorStop(0, '#94a3b8');
          plateGrad.addColorStop(0.55, '#64748b');
          plateGrad.addColorStop(1, '#7c2d12');
          ctx.fillStyle = plateGrad;
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(-24, -12); ctx.lineTo(20, -15); ctx.lineTo(25, 11); ctx.lineTo(-19, 14);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
          ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
          ctx.lineWidth = 1.2;
          for (let rx = -14; rx <= 14; rx += 7) {
            ctx.beginPath(); ctx.moveTo(rx, -12); ctx.lineTo(rx + 2, 12); ctx.stroke();
          }
          ctx.restore();

          // 3. Двутавровая стальная балка с заклёпками
          ctx.save();
          ctx.translate(-2 + j2 * 0.5, 2 - j1 * 0.4);
          ctx.rotate(0.68 + j3 * 0.6);
          ctx.fillStyle = '#475569';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 1.6;
          ctx.fillRect(-30, -8, 60, 16);
          ctx.strokeRect(-30, -8, 60, 16);
          ctx.fillStyle = '#94a3b8';
          ctx.fillRect(-30, -8, 60, 4);
          ctx.fillRect(-30, 4, 60, 4);
          [-20, -6, 8, 22].forEach((bx) => {
            ctx.fillStyle = '#e2e8f0';
            ctx.beginPath(); ctx.arc(bx, 0, 1.8, 0, Math.PI * 2); ctx.fill();
          });
          ctx.restore();

          // 4. Крупная зубчатая шестерня (вращается независимо)
          ctx.save();
          ctx.translate(-14 - j1 * 0.7, -10 + j2 * 0.5);
          ctx.rotate(t * 0.9 + sd);
          ctx.fillStyle = '#cbd5e1';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 1.5;
          for (let g = 0; g < 8; g++) {
            const ga = (g * Math.PI) / 4;
            ctx.save();
            ctx.rotate(ga);
            ctx.fillRect(-2.6, -13.5, 5.2, 4);
            ctx.restore();
          }
          ctx.beginPath(); ctx.arc(0, 0, 10.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#1e293b';
          ctx.beginPath(); ctx.arc(0, 0, 4.2, 0, Math.PI * 2); ctx.fill();
          ctx.restore();

          // 5. Прутья арматуры и мелкие болты с металлическими бликами
          ctx.save();
          ctx.translate(12 + j1 * 0.6, -12 - j2 * 0.4);
          ctx.rotate(-0.85 - j3 * 1.1);
          ctx.strokeStyle = '#e2e8f0';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(-22, -2); ctx.lineTo(22, -2);
          ctx.moveTo(-18, 4); ctx.lineTo(18, 4);
          ctx.stroke();
          ctx.restore();
        } else if (obj.type === 'crate' && window.RENDER && RENDER.drawItemModel) {
          RENDER.drawItemModel(ctx, 'crate', 0, 0, { scale: 1.15 });
        } else {
          ctx.fillStyle = '#64748b';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.roundRect(-14, -18, 28, 36, 4); ctx.fill(); ctx.stroke();
        }
        ctx.restore();
      }
    }
  },

  addJosephShatter(x, y) {
    this.shake(7, 0.22);
    this.waves.push({
      x, y, color: '#94a3b8', r: 6, maxR: 62,
      life: 0.28, maxLife: 0.28
    });
    const cols = ['#78716c', '#57534e', '#a8a29e', '#52525b', '#d6d3d1'];
    for (let i = 0; i < 12; i++) {
      const ang = -Math.PI * 0.1 - Math.random() * Math.PI * 0.8;
      const spd = 110 + Math.random() * 200;
      this.debris.push({
        kind: 'brick_chunk',
        x: x + (Math.random() - 0.5) * 28,
        y: y + (Math.random() - 0.5) * 16,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 55,
        w: 7 + Math.random() * 6,
        h: 5 + Math.random() * 4,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 18,
        color: cols[i % cols.length],
        stroke: '#292524',
        gravity: 820,
        bounces: 1,
        life: 0.65 + Math.random() * 0.3,
        maxLife: 0.95
      });
    }
    for (let i = 0; i < 8; i++) {
      this.dust.push({
        x: x + (Math.random() - 0.5) * 32,
        y: y + (Math.random() - 0.5) * 18,
        vx: (Math.random() - 0.5) * 70,
        vy: -25 - Math.random() * 55,
        r: 10 + Math.random() * 10,
        grow: 26 + Math.random() * 16,
        color: 'rgba(148, 163, 184, 0.45)',
        life: 0.48 + Math.random() * 0.24,
        maxLife: 0.72
      });
    }
  },

  drawTimeStopEffects(ctx, W, H, G) {
    const ts = G && G.timeStop;
    if (!ts) return;

    const ox = ts.originX || W * 0.5;
    const oy = ts.originY || H * 0.55;
    const maxR = Math.hypot(W, H) * 1.05;

    // 1. Входящая световая волна при активации Остановки Времени
    if ((ts.waveIn || 0) > 0) {
      const p = 1 - ts.waveIn; // 0 -> 1
      const r = Math.max(12, p * maxR);
      const alpha = Math.max(0, ts.waveIn);
      ctx.save();
      ctx.globalAlpha = alpha * 0.85;
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 18 * alpha + 4;
      ctx.beginPath();
      ctx.arc(ox, oy, r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 8 * alpha + 2;
      ctx.beginPath();
      ctx.arc(ox, oy, Math.max(6, r - 22), 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 6 * alpha + 1;
      ctx.beginPath();
      ctx.arc(ox, oy, Math.max(4, r - 42), 0, Math.PI * 2);
      ctx.stroke();

      // Краткая лёгкая вспышка света в центре (без тяжёлого радиального градиента на весь экран)
      ctx.fillStyle = `rgba(254, 240, 138, ${0.24 * alpha})`;
      ctx.beginPath();
      ctx.arc(ox, oy, Math.max(30, r * 0.35), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 2. Кэшированная виньетка во время активной Остановки Времени (0 аллокаций в кадр!)
    if (ts.active) {
      const vigKey = `${W}x${H}`;
      if (!this._tsVigGrad || this._tsVigKey !== vigKey) {
        this._tsVigKey = vigKey;
        const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.28, W * 0.5, H * 0.5, Math.max(W, H) * 0.72);
        vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
        vig.addColorStop(1, 'rgba(15, 23, 42, 0.36)');
        this._tsVigGrad = vig;
      }
      ctx.fillStyle = this._tsVigGrad;
      ctx.fillRect(0, 0, W, H);
    }

    // 3. Обратная световая волна при возобновлении течения времени
    if ((ts.waveOut || 0) > 0) {
      const p = ts.waveOut; // 1 -> 0 (сжимается обратно к Дио)
      const r = Math.max(10, p * maxR);
      const alpha = Math.min(1, p * 1.15);
      ctx.save();
      ctx.globalAlpha = alpha * 0.85;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 14 * alpha + 3;
      ctx.beginPath();
      ctx.arc(ox, oy, r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 7 * alpha + 2;
      ctx.beginPath();
      ctx.arc(ox, oy, Math.max(4, r + 18), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 4. Эффект отмотки времени вспять (при Поглощении крови Джозефа)
    if ((ts.rewindTimer || 0) > 0) {
      const p = 1 - Math.min(1, ts.rewindTimer / 0.75);
      const cx = W * 0.5;
      const cy = H * 0.44;
      const clockR = Math.min(W, H) * 0.16;
      ctx.save();
      ctx.globalAlpha = Math.sin(p * Math.PI) * 0.85;
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, clockR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(254, 240, 138, 0.55)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * (clockR - 10), cy + Math.sin(a) * (clockR - 10));
        ctx.lineTo(cx + Math.cos(a) * clockR, cy + Math.sin(a) * clockR);
        ctx.stroke();
      }
      // Стрелки быстро крутятся ПРОТИВ часовой стрелки!
      const minAng = -p * Math.PI * 8;
      const hrAng = -p * Math.PI * 2.2;
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(minAng) * (clockR * 0.78), cy + Math.sin(minAng) * (clockR * 0.78));
      ctx.stroke();

      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(hrAng) * (clockR * 0.52), cy + Math.sin(hrAng) * (clockR * 0.52));
      ctx.stroke();
      ctx.restore();
    }
  },

  drawPucciDebuffs(ctx, fighter) {
    if (!fighter || fighter.hp <= 0) return;
    const t = Date.now() * 0.015;

    if ((fighter.wsSleepTimer || 0) > 0) {
      ctx.save();
      ctx.translate(fighter.x, fighter.y);

      const sinkProgress = Math.min(1, (5.0 - fighter.wsSleepTimer) / 1.2);
      const gooTopY = -58 - sinkProgress * 34;

      const puddleGrad = ctx.createRadialGradient(0, 0, 6, 0, 0, 48);
      puddleGrad.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
      puddleGrad.addColorStop(0.65, 'rgba(226, 232, 240, 0.85)');
      puddleGrad.addColorStop(1, 'rgba(203, 213, 225, 0)');
      ctx.fillStyle = puddleGrad;
      ctx.beginPath();
      ctx.ellipse(0, 1, 46 + Math.sin(t) * 3, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      const gooGrad = ctx.createLinearGradient(0, gooTopY, 0, 2);
      gooGrad.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
      gooGrad.addColorStop(0.55, 'rgba(241, 245, 249, 0.88)');
      gooGrad.addColorStop(1, 'rgba(203, 213, 225, 0.95)');
      ctx.fillStyle = gooGrad;
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.6;

      ctx.beginPath();
      ctx.moveTo(-24, 0);
      ctx.quadraticCurveTo(-28, gooTopY * 0.5, -20, gooTopY);
      ctx.quadraticCurveTo(-10, gooTopY - 6 + Math.sin(t * 1.4) * 3, 0, gooTopY + 2);
      ctx.quadraticCurveTo(10, gooTopY - 7 + Math.cos(t * 1.4) * 3, 20, gooTopY);
      ctx.quadraticCurveTo(28, gooTopY * 0.5, 24, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      for (let i = -2; i <= 2; i++) {
        const dx = i * 9;
        const dripLen = 10 + Math.sin(t * 1.6 + i * 2) * 5;
        ctx.beginPath();
        ctx.roundRect(dx - 2.2, gooTopY - 2, 4.4, dripLen, 2.2);
        ctx.fill();
      }

      ctx.strokeStyle = 'rgba(148, 163, 184, 0.8)';
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 4; i++) {
        const bx = Math.sin(t * 0.7 + i * 1.9) * 16;
        const by = -12 - ((t * 14 + i * 18) % Math.max(20, Math.abs(gooTopY)));
        const br = 2.5 + (i % 2) * 1.5;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3;
      const txt = `💤 ЖМИ КНОПКИ: ${fighter.wsSleepClicks || 0}/20 (${fighter.wsSleepTimer.toFixed(1)}с)`;
      ctx.strokeText(txt, 0, -146);
      ctx.fillText(txt, 0, -146);
      ctx.restore();
    }

    if ((fighter.cmoonStack || 0) > 0 && (fighter.cmoonInvertTimer || 0) <= 0) {
      ctx.save();
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#4ade80';
      ctx.strokeStyle = '#052e16';
      ctx.lineWidth = 3;
      const stTxt = `🌀 ВЫВОРОТ: ${Math.round(fighter.cmoonStack)} / 110`;
      ctx.strokeText(stTxt, fighter.x, fighter.y - 144);
      ctx.fillText(stTxt, fighter.x, fighter.y - 144);
      ctx.restore();
    }

    if ((fighter.cmoonInvertTimer || 0) > 0) {
      ctx.save();
      ctx.translate(fighter.x, fighter.y);
      ctx.scale(fighter.facing, 1);

      const pulse = Math.sin(t * 2.4) * 1.5;

      ctx.strokeStyle = 'rgba(254, 202, 202, 0.85)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-11, -100); ctx.quadraticCurveTo(-2, -93 + pulse, 11, -99);
      ctx.moveTo(-10, -88); ctx.quadraticCurveTo(0, -82 - pulse, 10, -87);
      ctx.moveTo(-8, -76); ctx.quadraticCurveTo(0, -71 + pulse, 8, -75);
      ctx.moveTo(-7, -64); ctx.quadraticCurveTo(0, -60 - pulse, 7, -63);
      ctx.moveTo(-5, -50); ctx.quadraticCurveTo(-8 - pulse, -30, -5, -10);
      ctx.moveTo(5, -50); ctx.quadraticCurveTo(8 + pulse, -30, 5, -10);
      ctx.moveTo(6, -98); ctx.quadraticCurveTo(14 + pulse, -84, 18, -72);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(69, 10, 10, 0.8)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, -102); ctx.lineTo(0, -58);
      ctx.moveTo(-6, -95); ctx.lineTo(-3, -62);
      ctx.moveTo(6, -95); ctx.lineTo(3, -62);
      ctx.stroke();

      ctx.scale(fighter.facing, 1);
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fca5a5';
      ctx.strokeStyle = '#450a0a';
      ctx.lineWidth = 3;
      ctx.strokeText(`🩸 ВЫВОРОТ: ${fighter.cmoonInvertTimer.toFixed(1)}с`, 0, -146);
      ctx.fillText(`🩸 ВЫВОРОТ: ${fighter.cmoonInvertTimer.toFixed(1)}с`, 0, -146);

      ctx.restore();
    }
  }
};
