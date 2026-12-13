window.NET = {
  BROKERS: [
    'wss://broker.emqx.io:8084/mqtt',
    'wss://broker.hivemq.com:8884/mqtt'
  ],

  setStatus(text, isError = false) {
    const el = document.getElementById('net-status') || document.getElementById('status-banner');
    if (el) {
      el.textContent = text;
      el.style.color = isError ? '#ff6b6b' : '#56ccf2';
    }
  },

  clearTimers(G) {
    if (G.net.joinRetryTimer) {
      clearInterval(G.net.joinRetryTimer);
      G.net.joinRetryTimer = null;
    }
    if (G.net.connectTimeoutTimer) {
      clearTimeout(G.net.connectTimeoutTimer);
      G.net.connectTimeoutTimer = null;
    }
  },

  disconnect(G, remoteKeys) {
    this.clearTimers(G);
    if (G.net.client) {
      try { G.net.client.end(true); } catch (e) {}
      G.net.client = null;
    }
    G.net.connected = false;
    G.net.isHost = false;
    G.net.firstSyncDone = false;
    G.net.lastUiKey = '';
    if (remoteKeys) {
      for (const k in remoteKeys) delete remoteKeys[k];
    }
  },

  send(G, topicSuffix, payload) {
    if (!G.net.client || !G.net.roomCode) return;
    try {
      G.net.client.publish(
        `jojo-duel-v4/${G.net.roomCode}/${topicSuffix}`,
        JSON.stringify(payload),
        { qos: 0 }
      );
    } catch (e) {}
  },

  connectBroker(G, remoteKeys, onReady, brokerIdx = 0) {
    this.disconnect(G, remoteKeys);
    if (typeof mqtt === 'undefined') {
      this.setStatus('Библиотека сети не загружена', true);
      return;
    }
    const url = this.BROKERS[brokerIdx] || this.BROKERS[0];
    this.setStatus(brokerIdx === 0 ? 'Подключение к серверу...' : 'Переключение на резервный сервер...');

    const cid = 'jojo_' + Math.random().toString(36).slice(2, 10);
    const client = mqtt.connect(url, {
      clientId: cid,
      clean: true,
      connectTimeout: 5000,
      reconnectPeriod: 0
    });
    G.net.client = client;

    let connectedFlag = false;
    G.net.connectTimeoutTimer = setTimeout(() => {
      if (!connectedFlag) {
        try { client.end(true); } catch (e) {}
        if (brokerIdx + 1 < this.BROKERS.length) {
          this.connectBroker(G, remoteKeys, onReady, brokerIdx + 1);
        } else {
          this.setStatus('Серверы недоступны. Проверьте интернет/VPN', true);
        }
      }
    }, 5500);

    client.on('connect', () => {
      connectedFlag = true;
      clearTimeout(G.net.connectTimeoutTimer);
      G.net.connectTimeoutTimer = null;
      onReady(client);
    });

    client.on('error', () => {
      if (!connectedFlag && brokerIdx + 1 < this.BROKERS.length) {
        clearTimeout(G.net.connectTimeoutTimer);
        try { client.end(true); } catch (e) {}
        this.connectBroker(G, remoteKeys, onReady, brokerIdx + 1);
      }
    });
  },

  createRoom(G, remoteKeys, handlers) {
    const code = Math.random().toString(36).substring(2, 7).toUpperCase();
    const hostChar = (window.MENU && MENU.selectedChar) ? MENU.selectedChar : G.charId;

    this.connectBroker(G, remoteKeys, (client) => {
      G.net.roomCode = code;
      G.net.isHost = true;
      const wrap = document.getElementById('room-code-wrap');
      const codeEl = document.getElementById('room-code-display');
      if (wrap) wrap.classList.remove('hidden');
      if (codeEl) codeEl.textContent = code;

      client.subscribe(`jojo-duel-v4/${code}/guest/#`, () => {
        this.setStatus(`Комната ${code} открыта! Ждём друга...`);
      });

      client.on('message', (topic, msg) => {
        let data;
        try { data = JSON.parse(msg.toString()); } catch (e) { return; }

        if (topic.endsWith('/guest/join')) {
          const guestChar = data.charId || (hostChar === 'jolyne' ? 'kira' : 'jolyne');
          G.net.connected = true;
          this.setStatus(`Игрок подключился к комнате ${code}!`);
          if (window.MENU) MENU.onOpponentJoined(guestChar);
          this.send(G, 'host/lobby', {
            charId: (window.MENU && MENU.selectedChar) ? MENU.selectedChar : G.charId,
            ready: window.MENU ? MENU.myReady : false
          });
        } else if (topic.endsWith('/guest/lobby')) {
          G.net.connected = true;
          if (window.MENU) MENU.onOpponentLobbyUpdate(data);
        } else if (topic.endsWith('/guest/keys')) {
          const incoming = data.keys || {};
          remoteKeys.KeyA = Boolean(incoming.KeyA);
          remoteKeys.KeyD = Boolean(incoming.KeyD);
          remoteKeys.KeyW = Boolean(incoming.KeyW);
          remoteKeys.KeyS = Boolean(incoming.KeyS);
          remoteKeys.Space = Boolean(incoming.Space);
        } else if (topic.endsWith('/guest/act')) {
          if (G.mode === 'play' && G.enemy && data.act && handlers.executeAction) {
            handlers.executeAction(G.enemy, G.p1, data.act, false);
          }
        } else if (topic.endsWith('/guest/rematch')) {
          if (G.enemy && handlers.startOnlineMatch) {
            handlers.startOnlineMatch(true, G.charId, G.enemy.charId);
            this.send(G, 'host/start', { hostChar: G.charId, guestChar: G.enemy.charId });
          }
        }
      });
    });
  },

  joinRoom(G, remoteKeys, rawCode, handlers) {
    const code = (rawCode || '').trim().toUpperCase();
    if (!code) {
      this.setStatus('Введите код комнаты друга', true);
      return;
    }
    const guestChar = (window.MENU && MENU.selectedChar) ? MENU.selectedChar : G.charId;

    this.connectBroker(G, remoteKeys, (client) => {
      G.net.roomCode = code;
      G.net.isHost = false;

      client.subscribe(`jojo-duel-v4/${code}/host/#`, () => {
        this.setStatus(`Подключение к комнате ${code}...`);
        this.send(G, 'guest/join', { charId: guestChar });

        let attempts = 0;
        this.clearTimers(G);
        G.net.joinRetryTimer = setInterval(() => {
          if (G.net.connected) {
            this.clearTimers(G);
            return;
          }
          attempts += 1;
          if (attempts > 12) {
            this.clearTimers(G);
            this.setStatus(`Комната ${code} не найдена или хост не в сети`, true);
            return;
          }
          this.send(G, 'guest/join', { charId: guestChar });
        }, 1200);
      });

      client.on('message', (topic, msg) => {
        let data;
        try { data = JSON.parse(msg.toString()); } catch (e) { return; }

        if (topic.endsWith('/host/lobby')) {
          this.clearTimers(G);
          G.net.connected = true;
          this.setStatus(`Подключено к комнате ${code}!`);
          if (window.MENU) MENU.onOpponentLobbyUpdate(data);
        } else if (topic.endsWith('/host/start')) {
          this.clearTimers(G);
          G.net.connected = true;
          if (handlers.startOnlineMatch) {
            handlers.startOnlineMatch(false, data.guestChar || guestChar, data.hostChar || 'jolyne');
          }
        } else if (topic.endsWith('/host/state')) {
          if (!G.net.connected || G.mode !== 'play') {
            this.clearTimers(G);
            G.net.connected = true;
            if (handlers.startOnlineMatch) {
              handlers.startOnlineMatch(false, data.guestChar || guestChar, data.hostChar || 'jolyne');
            }
          }
          if (handlers.applyHostState) handlers.applyHostState(data);
        }
      });
    });
  },

  serializeFighter(f, W, H, groundY) {
    const s = f.stand;
    return {
      nx: f.x / W,
      ny: (groundY - f.y) / H,
      vx: f.vx,
      vy: f.vy,
      facing: f.facing,
      onGround: f.onGround,
      hp: f.hp,
      maxHp: f.maxHp,
      blocking: f.blocking,
      anim: f.anim,
      animDur: f.animDur,
      animTimer: f.animTimer,
      walkCycle: f.walkCycle,
      flash: f.flash,
      hits: f.hits,
      ultReq: f.ultReq,
      unravel: f.unravel,
      unravelCd: f.unravelCd,
      choke: f.choke,
      chokeCd: f.chokeCd,
      suspended: f.suspended,
      oraTimer: f.oraTimer,
      btdMarked: f.btdMarked,
      btdCountdown: f.btdCountdown,
      item: f.item ? { type: f.item.type } : null,
      stand: {
        active: s.active,
        mode: s.mode,
        stamina: s.stamina,
        cd: s.cd,
        anim: s.anim,
        animDur: s.animDur,
        animTimer: s.animTimer,
        mine: s.mine ? { nx: s.mine.x / W } : null,
        mineCd: s.mineCd,
        bubble: s.bubble ? { nx: s.bubble.x / W, ny: (groundY - s.bubble.y) / H } : null,
        bubbleCd: s.bubbleCd,
        sha: {
          active: s.sha.active,
          nx: s.sha.x / W,
          facing: s.sha.facing,
          stunTimer: s.sha.stunTimer
        },
        shaCd: s.shaCd,
        btdPhase: s.btdPhase,
        btdTimer: s.btdTimer,
        btdLock: s.btdLock
      }
    };
  },

  applyFighterState(target, snap, isLocalControlled, W, H, groundY, firstSyncDone) {
    if (!target || !snap) return;
    const serverX = snap.nx * W;
    const serverY = groundY - snap.ny * H;

    if (!firstSyncDone || !isLocalControlled) {
      target._netX = serverX;
      target._netY = serverY;
      target._netVx = snap.vx || 0;
      if (!firstSyncDone || Math.abs(serverX - target.x) > 220) {
        target.x = serverX;
      } else {
        target.x += (serverX - target.x) * 0.42;
      }
      if (!firstSyncDone || Math.abs(serverY - target.y) > 120) {
        target.y = serverY;
      } else {
        target.y += (serverY - target.y) * 0.5;
      }
      target.facing = snap.facing;
      target.onGround = snap.onGround;
      target.blocking = snap.blocking;
      target.walkCycle = snap.walkCycle;
    } else {
      const diffX = serverX - target.x;
      if (Math.abs(diffX) > 130) {
        target.x += diffX * 0.25;
      } else if (Math.abs(target.vx) < 1 && Math.abs(diffX) > 14) {
        target.x += diffX * 0.2;
      }
      if (Math.abs(serverY - target.y) > 95) {
        target.y = serverY;
      }
    }

    target.hp = snap.hp;
    target.maxHp = snap.maxHp;
    target.anim = snap.anim;
    target.animDur = snap.animDur;
    target.animTimer = snap.animTimer;
    target.flash = snap.flash;
    target.hits = snap.hits;
    target.ultReq = snap.ultReq;
    target.unravel = snap.unravel;
    target.unravelCd = snap.unravelCd;
    target.choke = snap.choke;
    target.chokeCd = snap.chokeCd;
    target.suspended = snap.suspended;
    target.oraTimer = snap.oraTimer;
    target.btdMarked = snap.btdMarked;
    target.btdCountdown = snap.btdCountdown;
    target.item = snap.item;

    const ts = target.stand;
    const ss = snap.stand;
    ts.active = ss.active;
    ts.mode = ss.mode;
    ts.stamina = ss.stamina;
    ts.cd = ss.cd;
    ts.anim = ss.anim;
    ts.animDur = ss.animDur;
    ts.animTimer = ss.animTimer;
    ts.mine = ss.mine ? { x: ss.mine.nx * W } : null;
    ts.mineCd = ss.mineCd;
    ts.bubble = ss.bubble ? { x: ss.bubble.nx * W, y: groundY - ss.bubble.ny * H } : null;
    ts.bubbleCd = ss.bubbleCd;
    ts.sha.active = ss.sha.active;
    ts.sha.x = ss.sha.nx * W;
    ts.sha.y = groundY;
    ts.sha.facing = ss.sha.facing;
    ts.sha.stunTimer = ss.sha.stunTimer;
    ts.shaCd = ss.shaCd;
    ts.btdPhase = ss.btdPhase;
    ts.btdTimer = ss.btdTimer;
    ts.btdLock = ss.btdLock;
  }
};
