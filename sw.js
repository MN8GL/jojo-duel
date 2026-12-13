const CACHE_NAME = 'jojo-duel-v1';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon.svg',
  './lobby-art.js',
  './fighters.js',
  './fighters-kira.js',
  './fighters-pucci.js',
  './combat.js',
  './effects.js',
  './sound.js',
  './backgrounds.js',
  './render.js',
  './menu.js',
  './net.js',
  './game-actions.js',
  './game-loop.js',
  './sounds/ora.mp3',
  './sounds/stone_free.mp3',
  './sounds/killer_queen.mp3',
  './sounds/click.mp3',
  './sounds/explosion.mp3',
  './sounds/btd.mp3',
  './sounds/sha.mp3',
  './sounds/hit.mp3',
  './sounds/slash.mp3',
  './sounds/block.mp3',
  './sounds/string.mp3',
  './sounds/bgm_lobby.mp3',
  './sounds/bgm_battle.mp3',
  './sounds/made_in_heaven_test_animationyoutubetomp3.mp3'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(ASSETS.map((url) => cache.add(url).catch(() => {})))
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      return (
        cached ||
        fetch(event.request)
          .then((response) => {
            if (response && response.status === 200 && response.type === 'basic') {
              const copy = response.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
            }
            return response;
          })
          .catch(() => caches.match('./index.html'))
      );
    })
  );
});
