window.NET = {
  brokers: [
    'wss://mqtt.eclipseprojects.io:443/mqtt',
    'wss://broker.emqx.io:8084/mqtt',
    'wss://broker.hivemq.com:8884/mqtt',
    'wss://test.mosquitto.org:8081/mqtt'
  ],
  brokerIndex: 0,
  handlers: null,
  _lastG: null,
  _remoteKeys: null,
  _clientId: '',
  peer: null,
  conn: null,
  p2pReady: false,

  setStatus(msg, color) {
    const el = document.getElementById('net-status');
    if (el) {
      el.textContent = msg;
      if (color) el.style.color = color;
    }
  },

  ensureMqtt(cb) {
    if (typeof window.mqtt !== 'undefined') {
      cb();
      return;
    }
    this.setStatus('Загрузка сетевого модуля...', '#fee440');
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/mqtt@5.10.1/dist/mqtt.min.js';
    s.onload = () => cb();
    s.onerror = () => {
      this.setStatus('Ошибка загрузки MQTT. Проверьте интернет.', '#ff4d8d');
    };
    document.head.appendChild(s);
  },

  ensurePeerJs(cb) {
    if (typeof window.Peer !== 'undefined') {
      cb(true);
      return;
    }
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js';
    s.onload = () => cb(true);
    s.onerror = () => cb(false);
    document.head.appendChild(s);
  },

  generateCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 5; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    return code;
  },

  getBaseTopic(code) {
    return `jojo_bizarre_duel_v2_${code}`;
  },

  getPeerHostId(code) {
    return `jojo_bizarre_duel_p2p_${code}`;
  },

  setupP2P(G, isHost, code) {
    this.ensurePeerJs((ok) => {
      if (!ok || !G.net.roomCode || G.net.roomCode !== code) return;
      try {
        if (this.conn) {
          try { this.conn.close(); } catch (e) {}
          this.conn = null;
        }
        if (this.peer) {
          try { this.peer.destroy(); } catch (e) {}
          this.peer = null;
        }
        this.p2pReady = false;

        const peer = isHost
          ? new window.Peer(this.getPeerHostId(code))
          : new window.Peer();
        this.peer = peer;

        const bindConn = (c) => {
          this.conn = c;
          c.on('open', () => {
            this.p2pReady = true;
          });
          c.on('data', (raw) => {
            if (!raw || !raw.suffix) return;
            this.handleMessage(this._lastG || G, raw.suffix, raw.payload || {});
          });
          c.on('close', () => {
            this.p2pReady = false;
            this.conn = null;
          });
          c.on('error', () => {
            this.p2pReady = false;
          });
        };

        if (isHost) {
          peer.on('connection', (c) => {
            bindConn(c);
          });
        } else {
          peer.on('open', () => {
            const c = peer.connect(this.getPeerHostId(code), { reliable: false });
            bindConn(c);
          });
        }

        peer.on('error', () => {
          this.p2pReady = false;
        });
      } catch (e) {
        this.p2pReady = false;
      }
    });
  },

  disconnect(G, remoteKeys) {
    const gObj = G || this._lastG;
    const rKeys = remoteKeys || this._remoteKeys;

    if (rKeys) {
      for (const k in rKeys) rKeys[k] = false;
    }

    this.p2pReady = false;
    if (this.conn) {
      try { this.conn.close(); } catch (e) {}
      this.conn = null;
    }
    if (this.peer) {
      try { this.peer.destroy(); } catch (e) {}
      this.peer = null;
    }

    if (gObj && gObj.net) {
      if (gObj.net.joinRetryTimer) {
        clearInterval(gObj.net.joinRetryTimer);
        gObj.net.joinRetryTimer = null;
      }
      if (gObj.net.connectTimeoutTimer) {
        clearTimeout(gObj.net.connectTimeoutTimer);
        gObj.net.connectTimeoutTimer = null;
      }
      if (gObj.net.client) {
        try { gObj.net.client.end(true); } catch (e) {}
        gObj.net.client = null;
      }
      gObj.net.connected = false;
      gObj.net.isHost = false;
      gObj.net.roomCode = '';
      gObj.net.firstSyncDone = false;
    }
  },

  connectBroker(G, onReady) {
    this._lastG = G || this._lastG;
    const gObj = this._lastG;
    if (!gObj || !gObj.net) return;

    if (gObj.net.connectTimeoutTimer) {
      clearTimeout(gObj.net.connectTimeoutTimer);
    }

    if (this.brokerIndex >= this.brokers.length) {
      this.setStatus('Серверы недоступны. Проверьте интернет или VPN.', '#ff4d8d');
      this.brokerIndex = 0;
      return;
    }

    const url = this.brokers[this.brokerIndex];
    const shortName = url.replace('wss://', '').split(':')[0];
    this.setStatus(`Подключение (${this.brokerIndex + 1}/${this.brokers.length}): ${shortName}...`, '#56ccf2');

    if (gObj.net.client) {
      try { gObj.net.client.end(true); } catch (e) {}
    }

    const clientId = 'jojo_' + Math.random().toString(16).slice(2, 10);
    this._clientId = clientId;

    const client = window.mqtt.connect(url, {
      clientId,
      clean: true,
      connectTimeout: 4000,
      reconnectPeriod: 0
    });
    gObj.net.client = client;

    let settled = false;
    gObj.net.connectTimeoutTimer = setTimeout(() => {
      if (!settled) {
        settled = true;
        try { client.end(true); } catch (e) {}
        this.brokerIndex++;
        this.connectBroker(gObj, onReady);
      }
    }, 4000);

    client.on('connect', () => {
      if (settled) return;
      settled = true;
      clearTimeout(gObj.net.connectTimeoutTimer);
      gObj.net.connected = true;

      const subTopic = `${this.getBaseTopic(gObj.net.roomCode)}/#`;
      client.subscribe(subTopic, { qos: 0 }, (err) => {
        if (err) {
          this.setStatus('Ошибка подписки на канал комнаты.', '#ff4d8d');
          return;
        }
        onReady();
      });
    });

    client.on('message', (topic, payload) => {
      const prefix = `${this.getBaseTopic(gObj.net.roomCode)}/`;
      if (!topic.startsWith(prefix)) return;
      const suffix = topic.slice(prefix.length);

      try {
        const msg = JSON.parse(payload.toString());
        if (!msg || msg._sender === this._clientId) return;
        this.handleMessage(gObj, suffix, msg);
      } catch (e) {}
    });

    client.on('error', () => {
      if (!settled) {
        settled = true;
        clearTimeout(gObj.net.connectTimeoutTimer);
        try { client.end(true); } catch (e) {}
        this.brokerIndex++;
        this.connectBroker(gObj, onReady);
      }
    });
  },

  send(G, topicSuffix, payload) {
    const gObj = G || this._lastG;
    if (!gObj || !gObj.net || !gObj.net.roomCode) return;

    const isRealtime = topicSuffix === 'host/state' || topicSuffix === 'guest/keys' || topicSuffix === 'guest/act';
    if (this.p2pReady && this.conn && this.conn.open) {
      try {
        this.conn.send({ suffix: topicSuffix, payload: payload || {} });
        if (isRealtime) return;
      } catch (e) {}
    }

    if (!gObj.net.client || !gObj.net.connected) return;
    try {
      const fullTopic = `${this.getBaseTopic(gObj.net.roomCode)}/${topicSuffix}`;
      const body = JSON.stringify({ ...(payload || {}), _sender: this._clientId });
      gObj.net.client.publish(fullTopic, body, { qos: 0 });
    } catch (e) {}
  },

  createRoom(G, remoteKeys, handlers) {
    this._lastG = G;
    this._remoteKeys = remoteKeys;
    this.handlers = handlers || this.handlers;

    this.ensureMqtt(() => {
      this.disconnect(G, remoteKeys);
      const code = this.generateCode();
      G.gameMode = 'online';
      G.net.isHost = true;
      G.net.roomCode = code;
      this.brokerIndex = 0;

      const wrap = document.getElementById('room-code-wrap');
      const disp = document.getElementById('room-code-display');
      if (wrap) wrap.classList.remove('hidden');
      if (disp) disp.textContent = code;

      this.setupP2P(G, true, code);

      this.connectBroker(G, () => {
        this.setStatus(`Комната ${code} создана! Ждём второго игрока...`, '#06d6a0');
      });
    });
  },

  joinRoom(G, remoteKeys, rawCode, handlers) {
    this._lastG = G;
    this._remoteKeys = remoteKeys;
    this.handlers = handlers || this.handlers;

    const code = String(rawCode || '').trim().toUpperCase();
    if (code.length < 4) {
      this.setStatus('Введите 5-значный код комнаты!', '#ff4d8d');
      return;
    }

    this.ensureMqtt(() => {
      this.disconnect(G, remoteKeys);
      G.gameMode = 'online';
      G.net.isHost = false;
      G.net.roomCode = code;
      this.brokerIndex = 0;

      this.setupP2P(G, false, code);

      let joined = false;
      this.connectBroker(G, () => {
        this.setStatus(`Подключено к комнате ${code}! Соединяем с хостом...`, '#fee440');
        this.send(G, 'guest/join', { code });

        G.net.joinRetryTimer = setInterval(() => {
          if (joined || !G.net.connected) {
            clearInterval(G.net.joinRetryTimer);
            G.net.joinRetryTimer = null;
            return;
          }
          this.send(G, 'guest/join', { code });
        }, 1200);
      });

      this._onGuestJoined = () => {
        joined = true;
        if (G.net.joinRetryTimer) {
          clearInterval(G.net.joinRetryTimer);
          G.net.joinRetryTimer = null;
        }
      };
    });
  },

  handleMessage(G, suffix, msg) {
    if (suffix === 'guest/join' && G.net.isHost) {
      this.setStatus('Игрок №2 подключился! Переходим к выбору бойцов...', '#06d6a0');
      this.send(G, 'host/welcome', { hostChar: (window.MENU && MENU.selectedChar) || null });
      if (window.MENU && MENU.onOpponentJoined) {
        MENU.onOpponentJoined(null);
      }
      return;
    }

    if (suffix === 'host/welcome' && !G.net.isHost) {
      if (this._onGuestJoined) this._onGuestJoined();
      this.setStatus('Успешный вход! Выберите персонажа.', '#06d6a0');
      if (window.MENU && MENU.onOpponentJoined) {
        MENU.onOpponentJoined(msg.hostChar || null);
      }
      return;
    }

    if (suffix === 'guest/lobby' && G.net.isHost) {
      if (window.MENU && MENU.onOpponentLobbyUpdate) {
        MENU.onOpponentLobbyUpdate(msg);
      }
      return;
    }

    if (suffix === 'host/lobby' && !G.net.isHost) {
      if (window.MENU && MENU.onOpponentLobbyUpdate) {
        MENU.onOpponentLobbyUpdate(msg);
      }
      return;
    }

    if (suffix === 'host/start' && !G.net.isHost) {
      if (this.handlers && this.handlers.startOnlineMatch) {
        this.handlers.startOnlineMatch(false, msg.guestChar, msg.hostChar);
      }
      return;
    }

    if (suffix === 'guest/keys' && G.net.isHost) {
      if (this._remoteKeys && msg.keys) {
        Object.assign(this._remoteKeys, msg.keys);
      }
      return;
    }

    if (suffix === 'guest/act' && G.net.isHost) {
      if (this.handlers && this.handlers.executeAction && G.enemy && G.p1 && msg.act) {
        this.handlers.executeAction(G.enemy, G.p1, msg.act, false);
      }
      return;
    }

    if (suffix === 'guest/rematch' && G.net.isHost) {
      if (this.handlers && this.handlers.startOnlineMatch && G.enemy) {
        this.handlers.startOnlineMatch(true, G.charId, G.enemy.charId);
        this.send(G, 'host/start', { hostChar: G.charId, guestChar: G.enemy.charId });
      }
      return;
    }

    if (suffix === 'host/state' && !G.net.isHost) {
      if (this.handlers && this.handlers.applyHostState) {
        this.handlers.applyHostState(msg);
      }
    }
  },

  serializeFighter(f, W, H, groundY) {
    if (!f) return null;
    const s = f.stand || {};
    return {
      nx: +(f.x / W).toFixed(4),
      ny: +((groundY - f.y) / H).toFixed(4),
      vx: Math.round(f.vx || 0),
      vy: Math.round(f.vy || 0),
      facing: f.facing,
      onGround: !!f.onGround,
      hp: Math.round(f.hp),
      maxHp: f.maxHp,
      name: f.name,
      blocking: !!f.blocking,
      anim: f.anim,
      walkCycle: +(f.walkCycle || 0).toFixed(2),
      flash: +(f.flash || 0).toFixed(2),
      hits: f.hits || 0,
      ultReq: f.ultReq || 10,
      unravel: +(f.unravel || 0).toFixed(2),
      choke: +(f.choke || 0).toFixed(2),
      suspended: +(f.suspended || 0).toFixed(2),
      oraTimer: +(f.oraTimer || 0).toFixed(2),
      btdMarked: !!f.btdMarked,
      btdCountdown: +(f.btdCountdown || 0).toFixed(1),
      pucciStage: f.pucciStage || 1,
      wsSleepTimer: +(f.wsSleepTimer || 0).toFixed(2),
      discStolenTimer: +(f.discStolenTimer || 0).toFixed(2),
      cmoonInvertTimer: +(f.cmoonInvertTimer || 0).toFixed(2),
      cmoonFlying: !!f.cmoonFlying,
      mihTime: +(f.mihTime || 0).toFixed(1),
      mihAwakenTimer: +(f.mihAwakenTimer || 0).toFixed(2),
      dioHighForm: !!f.dioHighForm,
      dioOffscreen: !!f.dioOffscreen,
      roadRollerTrapped: +(f.roadRollerTrapped || 0).toFixed(2),
      roadRollerClicks: f.roadRollerClicks || 0,
      roadRollerReq: f.roadRollerReq || 25,
      stand: {
        active: !!s.active,
        mode: s.mode || 0,
        stamina: +(s.stamina || 0).toFixed(1),
        maxStamina: s.maxStamina || 10,
        anim: s.anim || 'idle',
        remoteActive: !!s.remoteActive,
        remoteMode: s.remoteMode || '',
        remoteNx: +((s.remoteX || f.x) / W).toFixed(4),
        remoteNy: +((groundY - (s.remoteY || f.y)) / H).toFixed(4),
        mineNx: s.mine ? +(s.mine.x / W).toFixed(4) : null,
        bubble: s.bubble ? { nx: +(s.bubble.x / W).toFixed(4), ny: +((groundY - s.bubble.y) / H).toFixed(4) } : null,
        sha: s.sha ? { active: !!s.sha.active, nx: +(s.sha.x / W).toFixed(4), facing: s.sha.facing } : null,
        btdPhase: s.btdPhase || 0,
        btdTimer: +(s.btdTimer || 0).toFixed(2)
      }
    };
  },

  applyFighterState(target, src, isLocalP1, W, H, groundY, firstSyncDone) {
    if (!target || !src) return;
    const netX = src.nx * W;
    const netY = groundY - src.ny * H;
    const now = performance.now();
    const inPredWindow = isLocalP1 && window.G && G.net && (G.net.localPredUntil || 0) > now;

    if (!isLocalP1) {
      if (!firstSyncDone || Math.abs(target.x - netX) > 220) {
        target.x = netX;
      }
      target.y = netY;
      target.vx = src.vx;
      target.vy = src.vy;
      target.onGround = src.onGround;
      target.facing = src.facing;
      target.walkCycle = src.walkCycle;
      target.blocking = src.blocking;
      target.anim = src.anim;
    } else {
      if (!firstSyncDone || Math.abs(target.x - netX) > 190) {
        target.x = netX;
      } else if (Math.abs(target.x - netX) > 35 && Math.abs(target.vx || 0) < 10) {
        target.x += (netX - target.x) * 0.22;
      }

      if (!firstSyncDone || Math.abs(target.y - netY) > 110) {
        target.y = netY;
        target.vy = src.vy;
        target.onGround = src.onGround;
      }

      if (!inPredWindow && target.animTimer <= 0) {
        target.anim = src.anim;
      }
    }

    target._netX = netX;
    target._netY = netY;
    target._netVx = src.vx || 0;
    target._netVy = src.vy || 0;

    target.hp = src.hp;
    target.maxHp = src.maxHp;
    target.name = src.name;
    if (src.flash > (target.flash || 0)) target.flash = src.flash;
    target.hits = src.hits;
    target.ultReq = src.ultReq;
    target.unravel = src.unravel;
    target.choke = src.choke;
    target.suspended = src.suspended;
    target.oraTimer = src.oraTimer;
    target.btdMarked = src.btdMarked;
    target.btdCountdown = src.btdCountdown;
    target.pucciStage = src.pucciStage;
    target.wsSleepTimer = src.wsSleepTimer;
    target.discStolenTimer = src.discStolenTimer;
    target.cmoonInvertTimer = src.cmoonInvertTimer;
    target.cmoonFlying = src.cmoonFlying;
    target.mihTime = src.mihTime;
    target.mihAwakenTimer = src.mihAwakenTimer;
    target.dioHighForm = !!src.dioHighForm;
    target.dioOffscreen = !!src.dioOffscreen;
    target.roadRollerTrapped = src.roadRollerTrapped || 0;
    target.roadRollerClicks = src.roadRollerClicks || 0;
    target.roadRollerReq = src.roadRollerReq || 25;

    if (target.stand && src.stand) {
      const ts = target.stand;
      const ss = src.stand;
      if (!inPredWindow) {
        ts.active = ss.active;
        ts.mode = ss.mode;
        if ((ts.animTimer || 0) <= 0) ts.anim = ss.anim;
      }
      ts.stamina = ss.stamina;
      ts.maxStamina = ss.maxStamina;
      ts.remoteActive = ss.remoteActive;
      ts.remoteMode = ss.remoteMode;
      ts.remoteX = ss.remoteNx * W;
      ts.remoteY = groundY - ss.remoteNy * H;
      ts.mine = ss.mineNx !== null ? { x: ss.mineNx * W } : null;
      ts.bubble = ss.bubble ? { x: ss.bubble.nx * W, y: groundY - ss.bubble.ny * H } : null;
      if (ts.sha && ss.sha) {
        ts.sha.active = ss.sha.active;
        ts.sha.x = ss.sha.nx * W;
        ts.sha.facing = ss.sha.facing;
      }
      ts.btdPhase = ss.btdPhase;
      ts.btdTimer = ss.btdTimer;
    }
  }
};
