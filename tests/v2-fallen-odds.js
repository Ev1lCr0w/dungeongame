// How fair are the fallen? Plays real fights against risen heroes and prints how often a rested hero wins.
// Run: node tests/v2-fallen-odds.js [fights per pairing, default 2]     (7 hero classes x 7 risen classes x 9 floors)
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css' }, N = +process.argv[2] || 2;

function setup() { // inside the page: a clock we turn by hand, and a bot
  requestAnimationFrame = () => 0; let now = performance.now(), id = 1e6; const Q = [];
  performance.now = () => now; setTimeout = (f, d = 0) => { Q.push({ t: now + d, f, id: ++id }); return id; }; clearTimeout = clearInterval = i => { const k = Q.findIndex(q => q.id === i); if (k >= 0) Q.splice(k, 1); };
  setInterval = (f, d) => { const me = ++id, tick = () => { Q.push({ t: now + d, f: tick, id: me }); f(); }; Q.push({ t: now + d, f: tick, id: me }); return me; };
  const step = () => { if (!Q.length) return false; let k = 0; Q.forEach((q, i) => { if (q.t < Q[k].t) k = i; }); const q = Q.splice(k, 1)[0]; now = Math.max(now, q.t); q.f(); return true; };
  const until = ok => { for (let i = 0; i < 3000 && !ok(); i++) if (!step()) return ok(); return ok(); };
  updateSidebar = msg = saveGame = spawnParticle = spawnText = spawnExplosion = flashBanner = bossSplash = updateCamera = sfx = say = hear = learn = award = () => {};
  fireProjectile = (a, b, c, cb) => { busy = true; setTimeout(cb, 1); }; doom = () => { gameOver = true; }; risenDown = () => {}; checkLevelUp = () => {};
  const quiet = () => !busy && !TURN_PENDING && !overlayOpen() && !WALK;
  window.hero = (cls, level) => {
    Q.length = 0; gameOver = false; busy = TURN_PENDING = false; FIGHT = null; closeGeneric(); sel = { gender: 'm', race: RACES[Math.random() * RACES.length | 0], cls, diff: 'normal' }; rollStats(); const lf = loadFloor; loadFloor = f => { G.floor = f; G.x = G.y = 5; }; startGame(); loadFloor = lf;
    G.xp = -1e9; while (G.level < level) { applyClassLevel(cls.id); for (let i = 0; i < 40; i++) { until(() => overlayOpen() || !Q.length); if (!overlayOpen()) break; const P = document.getElementById('generic-panel'), best = P.querySelector(`[data-asi="${cls.prim}"]:not(.disabled)`) || P.querySelector('[data-asi="con"]:not(.disabled)'), C = [...P.querySelectorAll('.choice:not(.disabled)')]; (best || C[Math.random() * C.length | 0]).click(); } }
    PET = null;
  };
  const RARE = ['Chain Shirt', 'Wooden Shield', 'Iron Helm', 'Ring of Protection', 'Amulet of Health'];
  window.duel = (cls, risen, floor, level) => {
    hero(cls, level); G.floor = floor; THEME = themeFor(floor); ENEMIES = []; DECOR = []; TRAPS = []; ITEMS_ON = []; DOORS = []; SECRETS = []; SURF = {}; PARTICLES = []; FLOATERS = []; STAINS = []; PZ = []; PITS = new Set(); BOMBS = []; GHOSTS = []; PET = null;
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) MAP[y][x] = (x > 20 && x < 26 && y > 10 && y < 16) || (y === 13 && x === 20) || (x > 10 && x < 20 && y > 9 && y < 17) ? T.FLOOR : T.WALL; EXPLORED = MAP.map(r => r.map(() => true)); // a side room, and the room it opens from
    delete G.inv['Vial of Revive']; G.inv['Health Potion'] = 2; if (floor >= 4) { const n = makeVariant(RARE[Math.random() * RARE.length | 0], 'rare'); G.inv[n] = 1; equipItem(n); }
    resetClassUses(); G.slots = G.maxSlots = spellSlotsFor(G); G.hp = G.maxHp; G.conds = []; G.poisonT = G.stunnedT = 0; G.x = G.rx = 21; G.y = G.ry = 13; VIS = computeFOV(G.x, G.y);
    const e = spawnRisen({ id: 'x', name: 'Foe', race: 'human', cls: risen, sex: 'm', look: {}, prizes: [], items: {} }, 24, 13); wakeRisen(e); let turns = 0;
    const over = () => gameOver || G.hp <= 0 || e.dead || !ENEMIES.includes(e) || !FIGHT, wait = () => until(() => { while (WALK && !busy && !over()) walkTick(); return over() || quiet(); }); // the drawing loop walks the hero; here nothing is drawn
    const act = I => { if (I && I.ok && I.go) { I.go(); wait(); return true; } return false; };
    for (; turns < 60 && !over(); turns++) {
      if (!quiet()) wait(); if (over()) break;
      if (G.stunnedT > 0) { endTurn(); wait(); continue; }
      if (hasFeat('rage') && !G.raging && FIGHT.bonus) { useFeature('rage'); wait(); }
      if (G.hp < G.maxHp * .35 && FIGHT.bonus) { if (hasFeat('second_wind') && !G.secondWindUsed) useFeature('second_wind'); else { const n = ['Greater Potion', 'Health Potion'].find(n => G.inv[n] > 0); if (n) useItem(n); } closeGeneric(); wait(); }
      if (hasFeat('cunning_dash') && FIGHT.bonus && !e.veiled) { useFeature('cunning_dash'); wait(); } // a Rogue strikes from the shadows
      for (let k = 0; k < 4 && !over() && inView(e); k++) { // the best blow there is
        let best = null, bv = 0; const see = (aim) => { AIM = aim; const I = findIntent(e.x, e.y, e); AIM = null; if (!I || !I.ok || !I.dmg || I.kind === 'move') return; const v = (I.pct ?? 100) / 100 * (I.dmg[0] + I.dmg[1]) / 2 * (I.kind !== 'spell' && hasFeat('extra_attack') && !FIGHT.strikes ? 2 : 1); if (v > bv) { bv = v; best = { I, aim }; } };
        see(null); allSpells().filter(n => !SPELLS[n].self && !SPELLS[n].tile && spellCost(n) <= G.slots && !(SPELLS[n].aoe && dist(e, G) <= 1)).forEach(name => see({ kind: 'spell', name }));
        if (!best) break; if (best.aim) AIM = best.aim; const was = FIGHT && [FIGHT.action, FIGHT.strikes].join(); if (!act(best.I) || !FIGHT || [FIGHT.action, FIGHT.strikes].join() === was) break;
      }
      if (over()) break;
      if (FIGHT.move > 0 && !FIGHT.over) { // off the marked tiles; archers and casters keep their distance
        refreshView(); const far = G.weapon.ranged || (G.spells && G.cls.id === 'wizard'), here = K(G.x, G.y), bad = k => (VIEW.tele.has(k) ? 100 : 0) + (surfAt(...XY(k)) === 'fire' ? 20 : 0) + (far && !VIEW.tele.has(here) ? -dist({ x: XY(k)[0], y: XY(k)[1] }, e) : 0);
        let to = here; for (const [k] of VIEW.reach) if (bad(k) < bad(to) || (bad(k) === bad(to) && bad(here) >= 20 && mdist({ x: XY(k)[0], y: XY(k)[1] }, G) < mdist({ x: XY(to)[0], y: XY(to)[1] }, G))) to = k;
        const hot = bad(here) >= 20; if (to !== here && (hot || (far && dist(e, G) > 1))) { AIM = null; act(findIntent(...XY(to), null)); }
      }
      if (over()) break; if (!busy && !TURN_PENDING) endTurn(); wait();
    }
    return { won: G.hp > 0 && !gameOver && (e.dead || !ENEMIES.includes(e)), stuck: !over() || (!e.dead && G.hp > 0 && !gameOver), hp: Math.max(0, G.hp) / G.maxHp, turns };
  };
}

(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, new URL(q.url, 'http://x').pathname); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPES[f.split('.').pop()] || '' }); r.end(d); }); }).listen(0);
  const b = await chromium.launch(), t0 = Date.now(), R = [];
  const levels = [1, 2, 4, 6, 8, 9, 11, 13, 15]; // what the experience on the floors above comes to, averaged over 25 layouts of each
  const page = async () => { const p = await b.newPage(); p.on('pageerror', e => console.log('ERROR', e.stack.slice(0, 300))); await p.goto(`http://localhost:${srv.address().port}/v2.html`); await p.waitForTimeout(400); await p.evaluate(() => { document.getElementById('btn-begin').click(); document.getElementById('btn-quick').click(); while (DLG) endDialogue(); }); await p.evaluate(setup); return p; };
  const pages = await Promise.all([1, 2, 3, 4].map(page));
  const jobs = []; for (let f = 1; f <= 9; f++) for (let h = 0; h < 7; h++) jobs.push([f, h]);
  await Promise.all(pages.map(async p => { while (jobs.length) { const [f, h] = jobs.shift(); R.push(...await p.evaluate(([f, h, level, N]) => { const out = []; for (const c of CLASSES) for (let i = 0; i < N; i++) out.push({ f, hero: CLASSES[h].id, risen: c.id, ...duel(CLASSES[h], c.id, f, level) }); return out; }, [f, h, levels[f - 1], N])); } }));
  const show = (key, name) => { console.log('\n' + name); for (const k of [...new Set(R.map(r => r[key]))].sort()) { const L = R.filter(r => r[key] === k), m = q => L.reduce((s, r) => s + q(r), 0) / L.length; console.log(`  ${String(k).padEnd(10)} won ${(m(r => +r.won) * 100).toFixed(0).padStart(3)}%   left with ${(m(r => r.hp) * 100).toFixed(0).padStart(3)}% health   ${m(r => r.turns).toFixed(1)} turns   ${L.length} fights${L.some(r => r.stuck) ? '   ' + L.filter(r => r.stuck).length + ' unfinished' : ''}`); } };
  show('f', 'By floor'); show('risen', 'By risen hero'); show('hero', 'By hero'); console.log(`\n${R.length} fights in ${((Date.now() - t0) / 1000).toFixed(0)} s`); await b.close(); srv.close();
})();
