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

  _sessionToken: 0,
  _reconnectTimer: null,
  _reconnectAttempts: 0,
  _pingTimer: null,
  _lastOpponentSeen: 0,
  _txStateSeq: 0,
  _txKeysSeq: 0,
  _txActSeq: 0,
  _rxStateSeq: 0,
  _rxKeysSeq: 0,
  _rxActSeq: 0,
  _lastEventId: 0,
  _onGuestJoined: null,
  _unloadBound: false,

  setStatus(msg, color) {
    const el = document.getElementById('net-status');
    if (el) {
      el.textContent = msg;
      if (color) el.style.color = color;
    }
  },

  resetSeqs(matchId) {
    this._txStateSeq = 0;
    this._txKeysSeq = 0;
    this._txActSeq = 0;
    this._rxStateSeq = 0;
    this._rxKeysSeq = 0;
    this._rxActSeq = 0;
    this._lastEventId = 0;
    this._lastOpponentSeen = performance.now();
    if (this._lastG && this._lastG.net) {
      this._lastG.net.matchId = matchId || '';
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

  _bindUnload() {
    if (this._unloadBound) return;
    this._unloadBound = true;
    window.addEventListener('beforeunload', () => {
      const g = this._lastG;
      if (g && g.net && g.net.roomCode && g.net.connected) {
        this.send(g, 'peer/leave', { isHost: !!g.net.isHost });
      }
    });
  },

  _startHeartbeat(G) {
    if (this._pingTimer) {
      clearInterval(this._pingTimer);
      this._pingTimer = null;
    }
    const token = this._sessionToken;
    this._lastOpponentSeen = performance.now();
    this._pingTimer = setInterval(() => {
      if (token !== this._sessionToken) {
        clearInterval(this._pingTimer);
        this._pingTimer = null;
        return;
      }
      const gObj = this._lastG || G;
      if (!gObj || !gObj.net || !gObj.net.roomCode) return;
      if (gObj.net.connected || this.p2pReady) {
        this.send(gObj, 'peer/ping', { t: Date.now(), matchId: gObj.net.matchId || '' });
      }
    }, 2000);
  },

  setupP2P(G, isHost, code) {
    const token = this._sessionToken;
    this.ensurePeerJs((ok) => {
      if (token !== this._sessionToken || !ok || !G.net.roomCode || G.net.roomCode !== code) return;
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
          if (token !== this._sessionToken) {
            try { c.close(); } catch (e) {}
            return;
          }
          if (this.conn && this.conn !== c) {
            try { this.conn.close(); } catch (e) {}
          }
          this.conn = c;
          c.on('open', () => {
            if (token !== this._sessionToken) return;
            this.p2pReady = true;
          });
          c.on('data', (raw) => {
            if (token !== this._sessionToken || !raw || !raw.suffix) return;
            this._lastOpponentSeen = performance.now();
            this.handleMessage(this._lastG || G, raw.suffix, raw.payload || {});
          });
          c.on('close', () => {
            if (this.conn === c) {
              this.p2pReady = false;
              this.conn = null;
            }
          });
          c.on('error', () => {
            if (this.conn === c) {
              this.p2pReady = false;
            }
          });
        };

        if (isHost) {
          peer.on('connection', (c) => {
            bindConn(c);
          });
        } else {
          peer.on('open', () => {
            if (token !== this._sessionToken) return;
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

  _teardownClient(client) {
    if (!client) return;
    try {
      if (typeof client.removeAllListeners === 'function') client.removeAllListeners();
    } catch (e) {}
    try { client.end(true); } catch (e) {}
  },

  disconnect(G, remoteKeys) {
    const gObj = G || this._lastG;
    const rKeys = remoteKeys || this._remoteKeys;

    if (gObj && gObj.net && gObj.net.roomCode && gObj.net.connected) {
      this.send(gObj, 'peer/leave', { isHost: !!gObj.net.isHost });
    }

    this._sessionToken++;
    this._onGuestJoined = null;
    this._reconnectAttempts = 0;

    if (this._reconnectTimer) {
      clearTimeout(this._reconnectTimer);
      this._reconnectTimer = null;
    }
    if (this._pingTimer) {
      clearInterval(this._pingTimer);
      this._pingTimer = null;
    }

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
        this._teardownClient(gObj.net.client);
        gObj.net.client = null;
      }
      gObj.net.connected = false;
      gObj.net.isHost = false;
      gObj.net.roomCode = '';
      gObj.net.matchId = '';
      gObj.net.firstSyncDone = false;
    }
  },

  _scheduleReconnect(gObj, onReady, token) {
    if (token !== this._sessionToken || !gObj || !gObj.net || !gObj.net.roomCode) return;
    if (this._reconnectTimer) return;
    this._reconnectAttempts++;
    const delay = Math.min(4000, 600 * Math.pow(1.6, Math.min(4, this._reconnectAttempts - 1)));
    if (this._reconnectAttempts >= 3) {
      this.brokerIndex = (this.brokerIndex + 1) % this.brokers.length;
    }
    this.setStatus('Соединение прервано. Переподключение...', '#fee440');
    this._reconnectTimer = setTimeout(() => {
      this._reconnectTimer = null;
      if (token !== this._sessionToken || !gObj.net.roomCode) return;
      this.connectBroker(gObj, onReady, true);
    }, delay);
  },

  connectBroker(G, onReady, isReconnect) {
    this._lastG = G || this._lastG;
    const gObj = this._lastG;
    if (!gObj || !gObj.net || !gObj.net.roomCode) return;

    const token = this._sessionToken;

    if (gObj.net.connectTimeoutTimer) {
      clearTimeout(gObj.net.connectTimeoutTimer);
      gObj.net.connectTimeoutTimer = null;
    }

    if (this.brokerIndex >= this.brokers.length) {
      this.setStatus('Серверы недоступны. Проверьте интернет или VPN.', '#ff4d8d');
      this.brokerIndex = 0;
      return;
    }

    const url = this.brokers[this.brokerIndex];
    const shortName = url.replace('wss://', '').split(':')[0];
    if (!isReconnect) {
      this.setStatus(`Подключение (${this.brokerIndex + 1}/${this.brokers.length}): ${shortName}...`, '#56ccf2');
    }

    if (gObj.net.client) {
      this._teardownClient(gObj.net.client);
      gObj.net.client = null;
    }

    const clientId = 'jojo_' + Math.random().toString(16).slice(2, 10);
    this._clientId = clientId;

    const client = window.mqtt.connect(url, {
      clientId,
      clean: true,
      connectTimeout: 4500,
      keepalive: 25,
      reconnectPeriod: 0
    });
    gObj.net.client = client;

    let settled = false;
    gObj.net.connectTimeoutTimer = setTimeout(() => {
      if (token !== this._sessionToken) {
        this._teardownClient(client);
        return;
      }
      if (!settled) {
        settled = true;
        this._teardownClient(client);
        this.brokerIndex++;
        this.connectBroker(gObj, onReady, isReconnect);
      }
    }, 4500);

    client.on('connect', () => {
      if (token !== this._sessionToken || gObj.net.client !== client) {
        this._teardownClient(client);
        return;
      }
      if (settled) return;
      settled = true;
      clearTimeout(gObj.net.connectTimeoutTimer);
      gObj.net.connectTimeoutTimer = null;
      gObj.net.connected = true;
      this._reconnectAttempts = 0;

      const subTopic = `${this.getBaseTopic(gObj.net.roomCode)}/#`;
      client.subscribe(subTopic, { qos: 0 }, (err) => {
        if (token !== this._sessionToken || gObj.net.client !== client) return;
        if (err) {
          this.setStatus('Ошибка подписки на канал комнаты.', '#ff4d8d');
          return;
        }
        if (!isReconnect && onReady) onReady();
        else if (isReconnect) {
          this.setStatus('Соединение восстановлено!', '#06d6a0');
        }
      });
    });

    client.on('message', (topic, payload) => {
      if (token !== this._sessionToken || gObj.net.client !== client) return;
      const prefix = `${this.getBaseTopic(gObj.net.roomCode)}/`;
      if (!topic.startsWith(prefix)) return;
      const suffix = topic.slice(prefix.length);

      try {
        const msg = JSON.parse(payload.toString());
        if (!msg || msg._sender === this._clientId) return;
        this._lastOpponentSeen = performance.now();
        this.handleMessage(gObj, suffix, msg);
      } catch (e) {}
    });

    client.on('close', () => {
      if (token !== this._sessionToken || gObj.net.client !== client) return;
      gObj.net.connected = false;
      if (settled && gObj.net.roomCode) {
        this._scheduleReconnect(gObj, onReady, token);
      }
    });

    client.on('error', () => {
      if (token !== this._sessionToken || gObj.net.client !== client) return;
      if (!settled) {
        settled = true;
        clearTimeout(gObj.net.connectTimeoutTimer);
        gObj.net.connectTimeoutTimer = null;
        this._teardownClient(client);
        this.brokerIndex++;
        this.connectBroker(gObj, onReady, isReconnect);
      } else {
        gObj.net.connected = false;
        this._scheduleReconnect(gObj, onReady, token);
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
      const bodyObj = payload ? Object.assign({}, payload, { _sender: this._clientId }) : { _sender: this._clientId };
      gObj.net.client.publish(fullTopic, JSON.stringify(bodyObj), { qos: 0 });
    } catch (e) {}
  },

  createRoom(G, remoteKeys, handlers) {
    this._lastG = G;
    this._remoteKeys = remoteKeys;
    this.handlers = handlers || this.handlers;
    this._bindUnload();

    this.ensureMqtt(() => {
      this.disconnect(G, remoteKeys);
      const code = this.generateCode();
      G.gameMode = 'online';
      G.net.isHost = true;
      G.net.roomCode = code;
      this.brokerIndex = 0;
      this.resetSeqs('');

      const wrap = document.getElementById('room-code-wrap');
      const disp = document.getElementById('room-code-display');
      if (wrap) wrap.classList.remove('hidden');
      if (disp) disp.textContent = code;

      this.setupP2P(G, true, code);
      this._startHeartbeat(G);

      this.connectBroker(G, () => {
        this.setStatus(`Комната ${code} создана! Ждём второго игрока...`, '#06d6a0');
      });
    });
  },

  joinRoom(G, remoteKeys, rawCode, handlers) {
    this._lastG = G;
    this._remoteKeys = remoteKeys;
    this.handlers = handlers || this.handlers;
    this._bindUnload();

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
      this.resetSeqs('');

      this.setupP2P(G, false, code);
      this._startHeartbeat(G);

      let joined = false;
      const token = this._sessionToken;
      this.connectBroker(G, () => {
        if (token !== this._sessionToken) return;
        this.setStatus(`Подключено к комнате ${code}! Соединяем с хостом...`, '#fee440');
        this.send(G, 'guest/join', { code });

        G.net.joinRetryTimer = setInterval(() => {
          if (token !== this._sessionToken || joined || !G.net.connected) {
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
    if (suffix === 'peer/ping') {
      return;
    }

    if (suffix === 'peer/leave') {
      if (this._remoteKeys) {
        for (const k in this._remoteKeys) this._remoteKeys[k] = false;
      }
      this.setStatus('Соперник вышел из комнаты.', '#ff4d8d');
      if (this.handlers && this.handlers.onOpponentLeft) {
        this.handlers.onOpponentLeft();
      }
      return;
    }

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
      this.resetSeqs(msg.matchId || '');
      if (this.handlers && this.handlers.startOnlineMatch) {
        this.handlers.startOnlineMatch(false, msg.guestChar, msg.hostChar, msg.matchId);
      }
      return;
    }

    if (suffix === 'guest/keys' && G.net.isHost) {
      if (msg.matchId && G.net.matchId && msg.matchId !== G.net.matchId) return;
      if (typeof msg.seq === 'number') {
        if (msg.seq <= this._rxKeysSeq) return;
        this._rxKeysSeq = msg.seq;
      }
      if (this._remoteKeys && msg.keys) {
        Object.assign(this._remoteKeys, msg.keys);
      }
      return;
    }

    if (suffix === 'guest/act' && G.net.isHost) {
      if (msg.matchId && G.net.matchId && msg.matchId !== G.net.matchId) return;
      if (typeof msg.seq === 'number') {
        if (msg.seq <= this._rxActSeq) return;
        this._rxActSeq = msg.seq;
      }
      if (this.handlers && this.handlers.executeAction && G.enemy && G.p1 && msg.act) {
        this.handlers.executeAction(G.enemy, G.p1, msg.act, false);
      }
      return;
    }

    if (suffix === 'guest/rematch' && G.net.isHost) {
      if (this.handlers && this.handlers.startOnlineMatch && G.enemy) {
        const matchId = 'm_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
        this.resetSeqs(matchId);
        this.handlers.startOnlineMatch(true, G.charId, G.enemy.charId, matchId);
        this.send(G, 'host/start', { hostChar: G.charId, guestChar: G.enemy.charId, matchId });
      }
      return;
    }

    if (suffix === 'host/state' && !G.net.isHost) {
      if (msg.matchId && G.net.matchId && msg.matchId !== G.net.matchId) return;
      if (typeof msg.seq === 'number') {
        if (msg.seq <= this._rxStateSeq) return;
        this._rxStateSeq = msg.seq;
      }
      if (this.handlers && this.handlers.applyHostState) {
        this.handlers.applyHostState(msg);
      }
    }
  },

  _trackAnimSeq(f) {
    const anim = f.anim || 'idle';
    const dur = f.animDur || 0;
    const timer = f.animTimer || 0;
    if (anim !== 'idle' && (f._netPrevAnim !== anim || timer > (f._netPrevAnimTimer || 0) + 0.04)) {
      f._netAnimSeq = (f._netAnimSeq || 0) + 1;
    } else if (anim === 'idle' && f._netPrevAnim !== 'idle') {
      f._netAnimSeq = (f._netAnimSeq || 0) + 1;
    }
    f._netPrevAnim = anim;
    f._netPrevAnimTimer = timer;

    const s = f.stand;
    if (s) {
      const sa = s.anim || 'idle';
      const st = s.animTimer || 0;
      if (sa !== 'idle' && (s._netPrevAnim !== sa || st > (s._netPrevAnimTimer || 0) + 0.04)) {
        s._netAnimSeq = (s._netAnimSeq || 0) + 1;
      } else if (sa === 'idle' && s._netPrevAnim !== 'idle') {
        s._netAnimSeq = (s._netAnimSeq || 0) + 1;
      }
      s._netPrevAnim = sa;
      s._netPrevAnimTimer = st;
    }
    return { animDur: dur, animTimer: timer };
  },

  _serXY(x, y, W, H, groundY) {
    return { nx: +(x / W).toFixed(4), ny: +((groundY - y) / H).toFixed(4) };
  },

  serializeFighter(f, W, H, groundY) {
    if (!f) return null;
    this._trackAnimSeq(f);
    const s = f.stand || {};
    const out = {
      nx: +(f.x / W).toFixed(4),
      ny: +((groundY - f.y) / H).toFixed(4),
      vx: Math.round(f.vx || 0),
      vy: Math.round(f.vy || 0),
      kvx: Math.round(f.kbVx || 0),
      facing: f.facing,
      onGround: !!f.onGround,
      hp: Math.round(f.hp),
      maxHp: f.maxHp,
      name: f.name,
      blocking: !!f.blocking,
      anim: f.anim || 'idle',
      aSeq: f._netAnimSeq || 0,
      aT: +(f.animTimer || 0).toFixed(3),
      aD: +(f.animDur || 0).toFixed(3),
      acd: +(f.attackCd || 0).toFixed(2),
      walkCycle: +(f.walkCycle || 0).toFixed(2),
      flash: +(f.flash || 0).toFixed(2),
      hits: f.hits || 0,
      ultReq: f.ultReq || 10,
      punchStamina: f.punchStamina !== undefined ? f.punchStamina : (f.maxPunchStamina || 15),
      maxPunchStamina: f.maxPunchStamina || 15,
      unravel: +(f.unravel || 0).toFixed(2),
      unravelCd: +(f.unravelCd || 0).toFixed(2),
      choke: +(f.choke || 0).toFixed(2),
      chokeCd: +(f.chokeCd || 0).toFixed(2),
      suspended: +(f.suspended || 0).toFixed(2),
      oraTimer: +(f.oraTimer || 0).toFixed(2),
      btdMarked: !!f.btdMarked,
      btdCountdown: +(f.btdCountdown || 0).toFixed(1),
      pucciStage: f.pucciStage || 1,
      wsSleepTimer: +(f.wsSleepTimer || 0).toFixed(2),
      discStolenTimer: +(f.discStolenTimer || 0).toFixed(2),
      cmoonInvertTimer: +(f.cmoonInvertTimer || 0).toFixed(2),
      cmoonFlying: !!f.cmoonFlying,
      cmoonSlamTimer: +(f.cmoonSlamTimer || 0).toFixed(2),
      flyLean: +(f.flyLean || 0).toFixed(2),
      mihTime: +(f.mihTime || 0).toFixed(1),
      mihAwakenTimer: +(f.mihAwakenTimer || 0).toFixed(2),
      mihDashTimer: +(f.mihDashTimer || 0).toFixed(2),
      mihPerching: !!f.mihPerching,
      mihCorner: f.mihCorner || 0,
      wsRushCd: +(f.wsRushCd || 0).toFixed(2),
      wsDiscCd: +(f.wsDiscCd || 0).toFixed(2),
      wsGunCd: +(f.wsGunCd || 0).toFixed(2),
      wsSleepCd: +(f.wsSleepCd || 0).toFixed(2),
      cmoonGravCd: +(f.cmoonGravCd || 0).toFixed(2),
      cmoonFlyCd: +(f.cmoonFlyCd || 0).toFixed(2),
      mihDashCd: +(f.mihDashCd || 0).toFixed(2),
      dioHighForm: !!f.dioHighForm,
      dioOffscreen: !!f.dioOffscreen,
      dioKnifeJump: +(f.dioKnifeJump || 0).toFixed(2),
      dioSignHitStun: +(f.dioSignHitStun || 0).toFixed(2),
      dioSignCd: +(f.dioSignCd || 0).toFixed(2),
      dioKickCd: +(f.dioKickCd || 0).toFixed(2),
      dioTsCd: +(f.dioTsCd || 0).toFixed(2),
      dioKnivesUsedThisTs: !!f.dioKnivesUsedThisTs,
      roadRollerTrapped: +(f.roadRollerTrapped || 0).toFixed(2),
      roadRollerClicks: f.roadRollerClicks || 0,
      roadRollerReq: f.roadRollerReq || 25,
      isGer: !!f.isGer,
      gerAwakenTimer: +(f.gerAwakenTimer || 0).toFixed(2),
      hasRequiemArrow: !!f.hasRequiemArrow,
      giornoTreeCd: +(f.giornoTreeCd || 0).toFixed(2),
      giornoSnakeCd: +(f.giornoSnakeCd || 0).toFixed(2),
      giornoReflectStun: +(f.giornoReflectStun || 0).toFixed(2),
      stand: {
        active: !!s.active,
        mode: s.mode || 0,
        cd: +(s.cd || 0).toFixed(2),
        stamina: +(s.stamina || 0).toFixed(1),
        maxStamina: s.maxStamina || 10,
        anim: s.anim || 'idle',
        aSeq: s._netAnimSeq || 0,
        aT: +(s.animTimer || 0).toFixed(3),
        aD: +(s.animDur || 0).toFixed(3),
        wx: s.wx !== undefined ? +(s.wx / W).toFixed(4) : null,
        wy: s.wy !== undefined ? +((groundY - s.wy) / H).toFixed(4) : null,
        worldX: s.worldX !== undefined ? +(s.worldX / W).toFixed(4) : null,
        worldY: s.worldY !== undefined ? +((groundY - s.worldY) / H).toFixed(4) : null,
        remoteActive: !!s.remoteActive,
        remoteMode: s.remoteMode || '',
        remoteNx: +((s.remoteX || f.x) / W).toFixed(4),
        remoteNy: +((groundY - (s.remoteY || f.y)) / H).toFixed(4),
        mineNx: s.mine ? +(s.mine.x / W).toFixed(4) : null,
        mineCd: +(s.mineCd || 0).toFixed(2),
        bubble: s.bubble ? { nx: +(s.bubble.x / W).toFixed(4), ny: +((groundY - s.bubble.y) / H).toFixed(4) } : null,
        bubbleCd: +(s.bubbleCd || 0).toFixed(2),
        sha: s.sha ? { active: !!s.sha.active, nx: +(s.sha.x / W).toFixed(4), facing: s.sha.facing } : null,
        shaCd: +(s.shaCd || 0).toFixed(2),
        btdPhase: s.btdPhase || 0,
        btdTimer: +(s.btdTimer || 0).toFixed(2),
        btdLock: +(s.btdLock || 0).toFixed(2)
      }
    };

    if (f.giornoTree) {
      out.giornoTree = {
        x: +(f.giornoTree.x / W).toFixed(4),
        y: +((groundY - f.giornoTree.y) / H).toFixed(4),
        timer: +f.giornoTree.timer.toFixed(1),
        hp: Math.round(f.giornoTree.hp || 500),
        seated: !!f.giornoTree.seated,
        gravDir: f.giornoTree.gravDir || 0
      };
    }
    if (f.giornoPoison) {
      out.giornoPoison = { timer: +(f.giornoPoison.timer || 0).toFixed(1) };
    }
    if (f.giornoSnakeCast) {
      out.giornoSnakeCast = { timer: +(f.giornoSnakeCast.timer || 0).toFixed(2), dur: +(f.giornoSnakeCast.dur || 0.45).toFixed(2) };
    }
    if (f.giornoUlt) {
      out.giornoUlt = { phase: f.giornoUlt.phase, timer: +(f.giornoUlt.timer || 0).toFixed(2), hits: f.giornoUlt.hits || 0 };
    }
    if (f.dioSign) {
      out.dioSign = {
        phase: f.dioSign.phase,
        edge: f.dioSign.edge,
        facing: f.dioSign.facing,
        timer: +(f.dioSign.timer || 0).toFixed(2),
        swingTimer: +(f.dioSign.swingTimer || 0).toFixed(2)
      };
    }
    if (f.dioBarrage) {
      out.dioBarrage = {
        timer: +(f.dioBarrage.timer || 0).toFixed(2),
        sx: +((f.dioBarrage.standX || f.x) / W).toFixed(4),
        sy: +((groundY - (f.dioBarrage.standY || f.y)) / H).toFixed(4)
      };
    }
    if (f.dioRoadRoller) {
      const rr = f.dioRoadRoller;
      out.dioRoadRoller = {
        phase: rr.phase,
        timer: +(rr.timer || 0).toFixed(2),
        nx: +((rr.x || f.x) / W).toFixed(4),
        ny: +((groundY - (rr.y || f.y)) / H).toFixed(4),
        facing: rr.facing || f.facing,
        rot: +(rr.rot || 0).toFixed(2)
      };
    }
    if (f.dioBlood) {
      out.dioBlood = { phase: f.dioBlood.phase, timer: +(f.dioBlood.timer || 0).toFixed(2) };
    }
    if (f.pickup && f.pickup.item) {
      out.pickup = {
        type: f.pickup.type,
        nx: +((f.pickup.curX || f.x) / W).toFixed(4),
        ny: +((groundY - (f.pickup.curY || f.y)) / H).toFixed(4),
        rot: +(f.pickup.rot || 0).toFixed(2)
      };
    }
    return out;
  },

  applyFighterState(target, src, isLocalP1, W, H, groundY, firstSyncDone) {
    if (!target || !src) return;
    const netX = src.nx * W;
    const netY = groundY - src.ny * H;
    const now = performance.now();
    const inPredWindow = isLocalP1 && window.G && G.net && (G.net.localPredUntil || 0) > now;

    if (!isLocalP1) {
      const dist = Math.hypot(target.x - netX, target.y - netY);
      if (!firstSyncDone || dist > 260 || !!target.dioOffscreen !== !!src.dioOffscreen || (src.roadRollerTrapped || 0) > 0) {
        target.x = netX;
        target.y = netY;
        target._netBuf = [{ t: now, x: netX, y: netY, vx: src.vx || 0, vy: src.vy || 0 }];
      } else {
        if (!target._netBuf) target._netBuf = [];
        target._netBuf.push({ t: now, x: netX, y: netY, vx: src.vx || 0, vy: src.vy || 0 });
        if (target._netBuf.length > 8) target._netBuf.shift();
      }
      target.vx = src.vx;
      target.vy = src.vy;
      target.kbVx = src.kvx || 0;
      target.onGround = src.onGround;
      target.facing = src.facing;
      target.walkCycle = src.walkCycle;
      target.blocking = src.blocking;

      if (src.aSeq !== undefined && src.aSeq !== target._lastAnimSeq) {
        target._lastAnimSeq = src.aSeq;
        target.anim = src.anim || 'idle';
        target.animTimer = src.aT || 0;
        target.animDur = src.aD || 0;
      } else if ((src.anim || 'idle') === 'idle' && (target.animTimer || 0) <= 0) {
        target.anim = 'idle';
      }
    } else {
      const snapX = !firstSyncDone || Math.abs(target.x - netX) > 190 || !!target.dioOffscreen !== !!src.dioOffscreen || (src.roadRollerTrapped || 0) > 0 || (src.choke || 0) > 0 || (src.suspended || 0) > 0;
      if (snapX) {
        target.x = netX;
      } else if (Math.abs(target.x - netX) > 16) {
        target.x += (netX - target.x) * (inPredWindow ? 0.14 : 0.34);
      }

      const snapY = !firstSyncDone || Math.abs(target.y - netY) > 110 || !!target.dioOffscreen !== !!src.dioOffscreen;
      if (snapY) {
        target.y = netY;
        target.vy = src.vy;
        target.onGround = src.onGround;
      } else if (Math.abs(target.y - netY) > 16 && !inPredWindow) {
        target.y += (netY - target.y) * 0.34;
        target.onGround = src.onGround;
      }

      target.kbVx = src.kvx || 0;
      if (!inPredWindow && src.aSeq !== undefined && src.aSeq !== target._lastAnimSeq) {
        target._lastAnimSeq = src.aSeq;
        target.anim = src.anim || 'idle';
        target.animTimer = src.aT || 0;
        target.animDur = src.aD || 0;
      } else if (!inPredWindow && (target.animTimer || 0) <= 0 && (src.anim || 'idle') === 'idle') {
        target.anim = 'idle';
      }
      if (!inPredWindow && src.acd !== undefined) {
        target.attackCd = src.acd;
      }
    }

    target._netX = netX;
    target._netY = netY;
    target._netVx = src.vx || 0;
    target._netVy = src.vy || 0;
    target._netAt = now;

    target.hp = src.hp;
    target.maxHp = src.maxHp;
    target.name = src.name;
    if (src.flash > (target.flash || 0)) target.flash = src.flash;
    target.hits = src.hits;
    target.ultReq = src.ultReq;
    if (src.maxPunchStamina !== undefined) target.maxPunchStamina = src.maxPunchStamina;
    if (src.punchStamina !== undefined && !inPredWindow) target.punchStamina = src.punchStamina;

    target.unravel = src.unravel;
    target.unravelCd = src.unravelCd || 0;
    target.choke = src.choke;
    target.chokeCd = src.chokeCd || 0;
    target.suspended = src.suspended;
    target.oraTimer = src.oraTimer;
    target.btdMarked = src.btdMarked;
    target.btdCountdown = src.btdCountdown;
    target.pucciStage = src.pucciStage;
    target.wsSleepTimer = src.wsSleepTimer;
    target.discStolenTimer = src.discStolenTimer;
    target.cmoonInvertTimer = src.cmoonInvertTimer;
    target.cmoonFlying = src.cmoonFlying;
    target.cmoonSlamTimer = src.cmoonSlamTimer || 0;
    target.flyLean = src.flyLean || 0;
    target.mihTime = src.mihTime;
    target.mihAwakenTimer = src.mihAwakenTimer;
    target.mihDashTimer = src.mihDashTimer || 0;
    target.mihPerching = !!src.mihPerching;
    target.mihCorner = src.mihCorner || 0;
    target.wsRushCd = src.wsRushCd || 0;
    target.wsDiscCd = src.wsDiscCd || 0;
    target.wsGunCd = src.wsGunCd || 0;
    target.wsSleepCd = src.wsSleepCd || 0;
    target.cmoonGravCd = src.cmoonGravCd || 0;
    target.cmoonFlyCd = src.cmoonFlyCd || 0;
    target.mihDashCd = src.mihDashCd || 0;
    target.dioHighForm = !!src.dioHighForm;
    target.dioOffscreen = !!src.dioOffscreen;
    target.dioKnifeJump = src.dioKnifeJump || 0;
    target.dioSignHitStun = src.dioSignHitStun || 0;
    target.dioSignCd = src.dioSignCd || 0;
    target.dioKickCd = src.dioKickCd || 0;
    target.dioTsCd = src.dioTsCd || 0;
    target.dioKnivesUsedThisTs = !!src.dioKnivesUsedThisTs;
    target.roadRollerTrapped = src.roadRollerTrapped || 0;
    target.roadRollerClicks = src.roadRollerClicks || 0;
    target.roadRollerReq = src.roadRollerReq || 25;
    target.isGer = !!src.isGer;
    target.gerAwakenTimer = src.gerAwakenTimer || 0;
    target.hasRequiemArrow = !!src.hasRequiemArrow;
    target.giornoTreeCd = src.giornoTreeCd || 0;
    target.giornoSnakeCd = src.giornoSnakeCd || 0;
    target.giornoReflectStun = src.giornoReflectStun || 0;

    if (src.giornoTree) {
      target.giornoTree = {
        x: src.giornoTree.x * W,
        baseY: groundY,
        y: groundY - src.giornoTree.y * H,
        wallX: 0,
        gravDir: src.giornoTree.gravDir || 0,
        height: 125,
        growth: 1,
        timer: src.giornoTree.timer,
        hp: src.giornoTree.hp,
        maxHp: 500,
        seated: !!src.giornoTree.seated
      };
    } else {
      target.giornoTree = null;
    }

    target.giornoPoison = src.giornoPoison ? { timer: src.giornoPoison.timer } : null;
    target.giornoSnakeCast = src.giornoSnakeCast ? { timer: src.giornoSnakeCast.timer, dur: src.giornoSnakeCast.dur } : null;
    target.giornoUlt = src.giornoUlt ? { phase: src.giornoUlt.phase, timer: src.giornoUlt.timer, hits: src.giornoUlt.hits } : null;
    target.dioSign = src.dioSign ? {
      phase: src.dioSign.phase,
      edge: src.dioSign.edge,
      facing: src.dioSign.facing,
      timer: src.dioSign.timer,
      swingTimer: src.dioSign.swingTimer
    } : null;
    target.dioBarrage = src.dioBarrage ? {
      timer: src.dioBarrage.timer,
      standX: src.dioBarrage.sx * W,
      standY: groundY - src.dioBarrage.sy * H
    } : null;
    target.dioRoadRoller = src.dioRoadRoller ? {
      phase: src.dioRoadRoller.phase,
      timer: src.dioRoadRoller.timer,
      x: src.dioRoadRoller.nx * W,
      y: groundY - src.dioRoadRoller.ny * H,
      facing: src.dioRoadRoller.facing,
      rot: src.dioRoadRoller.rot
    } : null;
    target.dioBlood = src.dioBlood ? { phase: src.dioBlood.phase, timer: src.dioBlood.timer } : null;
    if (src.pickup) {
      target.pickup = {
        item: true,
        type: src.pickup.type,
        curX: src.pickup.nx * W,
        curY: groundY - src.pickup.ny * H,
        rot: src.pickup.rot || 0
      };
    } else {
      target.pickup = null;
    }

    if (target.stand && src.stand) {
      const ts = target.stand;
      const ss = src.stand;
      if (!inPredWindow) {
        ts.active = ss.active;
        ts.mode = ss.mode;
        if (ss.aSeq !== undefined && ss.aSeq !== ts._lastAnimSeq) {
          ts._lastAnimSeq = ss.aSeq;
          ts.anim = ss.anim || 'idle';
          ts.animTimer = ss.aT || 0;
          ts.animDur = ss.aD || 0;
        } else if ((ss.anim || 'idle') === 'idle' && (ts.animTimer || 0) <= 0) {
          ts.anim = 'idle';
        }
      }
      ts.cd = ss.cd || 0;
      ts.stamina = ss.stamina;
      ts.maxStamina = ss.maxStamina;
      if (ss.wx !== null && ss.wx !== undefined) ts.wx = ss.wx * W;
      if (ss.wy !== null && ss.wy !== undefined) ts.wy = groundY - ss.wy * H;
      if (ss.worldX !== null && ss.worldX !== undefined) ts.worldX = ss.worldX * W;
      if (ss.worldY !== null && ss.worldY !== undefined) ts.worldY = groundY - ss.worldY * H;
      ts.remoteActive = ss.remoteActive;
      ts.remoteMode = ss.remoteMode;
      ts.remoteX = ss.remoteNx * W;
      ts.remoteY = groundY - ss.remoteNy * H;
      ts.mine = ss.mineNx !== null ? { x: ss.mineNx * W } : null;
      ts.mineCd = ss.mineCd || 0;
      ts.bubble = ss.bubble ? { x: ss.bubble.nx * W, y: groundY - ss.bubble.ny * H } : null;
      ts.bubbleCd = ss.bubbleCd || 0;
      if (ts.sha && ss.sha) {
        ts.sha.active = ss.sha.active;
        ts.sha.x = ss.sha.nx * W;
        ts.sha.facing = ss.sha.facing;
      }
      ts.shaCd = ss.shaCd || 0;
      ts.btdPhase = ss.btdPhase;
      ts.btdTimer = ss.btdTimer;
      ts.btdLock = ss.btdLock || 0;
    }
  },

  sampleRemotePosition(enemy, dt) {
    if (!enemy) return;
    const buf = enemy._netBuf;
    if (!buf || buf.length === 0) return;

    const now = performance.now();
    const interpDelay = this.p2pReady ? 40 : 65;
    const renderTime = now - interpDelay;

    let s0 = buf[0];
    let s1 = buf[buf.length - 1];
    for (let i = 0; i < buf.length - 1; i++) {
      if (buf[i].t <= renderTime && buf[i + 1].t >= renderTime) {
        s0 = buf[i];
        s1 = buf[i + 1];
        break;
      }
    }

    let targetX = s1.x;
    let targetY = s1.y;
    if (renderTime <= s0.t) {
      targetX = s0.x;
      targetY = s0.y;
    } else if (renderTime < s1.t && s1.t > s0.t) {
      const alpha = (renderTime - s0.t) / (s1.t - s0.t);
      targetX = s0.x + (s1.x - s0.x) * alpha;
      targetY = s0.y + (s1.y - s0.y) * alpha;
    } else {
      const extraDt = Math.min(0.12, (renderTime - s1.t) / 1000);
      targetX = s1.x + (s1.vx || 0) * extraDt;
      targetY = s1.y + (s1.vy || 0) * extraDt;
    }

    const blend = Math.min(1, dt * 24);
    enemy.x += (targetX - enemy.x) * blend;
    enemy.y += (targetY - enemy.y) * blend;

    while (buf.length > 2 && buf[1].t < renderTime - 120) {
      buf.shift();
    }
  }
};
