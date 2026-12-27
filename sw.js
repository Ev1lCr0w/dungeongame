// Depths of the Dread Lich — offline cache
importScripts('./v2/sounds.js'); // the list of recordings
const CACHE = 'dreadlich-v42';
const AUDIO = 'dreadlich-audio-1'; // kept from one version to the next: raise the number when a recording changes
const RECORDINGS = [...Object.entries(SOUNDS.fx).flatMap(([id, n]) => Array.from({ length: n }, (_, i) => `${id}-${i}`)),
  ...SOUNDS.beds.map(b => 'bed-' + b), ...SOUNDS.music.map(m => 'music-' + m)].map(f => `./v2/audio/${f}.mp3`);
const ASSETS = ['./', './index.html', './Main.html', './tiles.png', './manifest.json', './icon-192.png', './icon-512.png',
  './v2.html', './manifest-v2.json', './icon-v2-192.png', './icon-v2-512.png', './v2/style.css',
  ...['paint', 'sculpt', 'puppet', 'kit', 'folk', 'faces', 'cast', 'wild', 'wyrms', 'gear', 'things', 'ground', 'halls', 'masonry', 'props', 'world', 'air', 'render', 'combat', 'puzzles', 'bosses', 'deep', 'battlefield', 'stick', 'tips', 'sounds', 'sound', 'voices', 'game', 'pack', 'shop', 'sheet', 'powers', 'again', 'relics', 'summit', 'gift', 'runs', 'fallen', 'ahead', 'keys'].map(f => `./v2/${f}.js`),
  ...['alegreya-latin-400-normal', 'alegreya-latin-400-italic', 'alegreya-latin-700-normal', 'alegreya-sc-latin-500-normal',
    'alegreya-sc-latin-700-normal', 'grenze-gotisch-latin-500-normal', 'grenze-gotisch-latin-700-normal'].map(f => `./v2/fonts/${f}.woff2`)];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== AUDIO).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// the recordings come after the game itself is safe, a few at a time, and one that fails is only silent
async function keepSounds() {
  const c = await caches.open(AUDIO), q = [...RECORDINGS];
  await Promise.all([1, 2, 3].map(async () => {
    for (let f; (f = q.shift());) try { if (!(await c.match(f))) await c.add(f); } catch (e) {}
  }));
}
let keeping = null;
self.addEventListener('message', e => {
  if (e.data === 'keep the sounds') e.waitUntil(keeping = keeping || keepSounds().finally(() => { keeping = null; }));
});

// network-first for the game files (so updates land), cache-first for the rest
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  if (/(Main|v2|index)\.html$|\/v2\/[^/]+\.(js|css)$/.test(url.pathname) || url.pathname.endsWith('/')) {
    e.respondWith(
      fetch(e.request).then(r => {
        const copy = r.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy));
        return r;
      }).catch(() => caches.match(e.request))
    );
  } else {
    e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request)));
  }
});
