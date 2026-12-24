// Checks for v2. Run: node tests/v2-smoke.js   (needs Playwright with Chromium)
const { chromium, devices } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');
const ROOT = path.join(__dirname, '..'), TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', png: 'image/png', woff2: 'font/woff2' };

module.exports = { functions };
// Main.html is the frozen classic. v2 may differ from it only in these functions: a surprise here is a mistake.
const CHANGED = new Set([
  // drawing and interface
  'showDlgLine', 'loadGame', 'openSettings', 'openInventory', 'updateSidebar', 'buildCreate', 'updateSummary', 'startGame', 'handleClick', 'killEnemy', 'renderActions',
  // turn order and pacing
  'tryMove', 'endPlayerTurn', 'startPlayerTurn', 'enemiesAct', 'applyClassLevel', 'loadFloor', 'playerMeleeAttack',
  // class features and balance
  'resolvePlayerDamage', 'rangedAttack', 'triggerTrap', 'enemyAttack', 'damageEnemy', 'spellAttack', 'saveSpell', 'nextFeatHint', 'featUsed', 'resetClassUses', 'useFeature', 'shortRest', 'showShop', 'lvlXP', 'spawnMonster', 'lichBlink', 'lichSummon',
]);
// name → full source: a balanced one-liner, or everything up to the closing brace in column one
function functions(src) {
  const L = src.split('\n'), out = new Map();
  for (let i = 0; i < L.length; i++) {
    const m = L[i].match(/^function (\w+)\(/); if (!m) continue;
    let j = i; if (L[i].split('{').length !== L[i].split('}').length) while (L[++j][0] !== '}');
    out.set(m[1], L.slice(i, j + 1).join('\n')); i = j;
  }
  return out;
}

async function newHero(p, cls = 0, race = 0, start = '#btn-begin') {
  await p.evaluate(([c, r, s]) => {
    document.querySelector(s).click();
    const pick = (g, i) => document.querySelectorAll(`#${g}-grid .pcard`)[i].click();
    pick('gender', 0); pick('race', r); pick('class', c); document.getElementById('btn-start').click();
  }, [cls, race, start]);
  await p.waitForTimeout(300);
}
const CLEAR = () => { while (DLG) endDialogue(); closeGeneric(); busy = false; };

const checks = {
  async 'v2 differs from the classic only where intended'() {
    const old = functions(fs.readFileSync(ROOT + '/Main.html', 'utf8')), now = functions(fs.readFileSync(ROOT + '/v2/game.js', 'utf8'));
    assert(now.size > 190, 'found only ' + now.size + ' functions');
    const changed = [...now].filter(([n, s]) => old.has(n) && old.get(n) !== s && !CHANGED.has(n)).map(([n]) => n);
    assert.deepStrictEqual(changed, []);
    return now.size + ' functions compared';
  },
  async 'everything has a painting'({ open }) {
    const p = await open('v2.html');
    return p.evaluate(async () => {
      const bad = [], tryIt = (n, f) => { try { if (!f()) bad.push(n); } catch (e) { bad.push(n + ': ' + e.message); } };
      for (const id in MONSTERS) for (const pose in POSES) tryIt(id, () => { const [a, o] = monArt({ ...MONSTERS[id], id }); return bakeCreature(a, pose, o); });
      for (const n of Object.keys(ITEMS)) { tryIt(n, () => bakeItem(n)); if (ITEMS[n].slot) tryIt('legendary ' + n, () => bakeItem(upgradedName(makeVariant(n, 'legendary')) || n)); }
      for (const t of [...PROP_KEYS, 'shrine', 'altar', 'idol', 'prisoner', 'wolfcage']) tryIt(t, () => bakeProp(t));
      for (const t in TRAP_TYPES) { THEME = THEMES[0]; tryIt(t, () => bakeTrap(t)); }
      // furniture glyphs in PROPS are data, never shown: the map draws paintings instead
      const hidden = new Set([...Object.values(PROPS).map(q => q.glyph), '🟫']), src = await (await fetch('v2/game.js')).text();
      for (const t of new Set(src.match(EMOJI_RE))) if (t[0] !== '⟦' && !hidden.has(t)) tryIt('icon ' + t, () => iconCanvas(t));
      if (bad.length) throw new Error(bad.join(', '));
      return 'monsters, items, props, traps, icons';
    });
  },
  async 'all ten floors render'({ open }) {
    const p = await open('v2.html'); await newHero(p);
    for (let f = 1; f <= 10; f++) { await p.evaluate(f => { G.hp = G.maxHp = 9999; loadFloor(f); EXPLORED = EXPLORED.map(r => r.map(() => true)); VIS = VIS.map(r => r.map(() => true)); }, f); await p.waitForTimeout(250); await p.evaluate(CLEAR); }
    const px = await p.evaluate(() => { const d = ctx.getImageData(0, 0, canvas.width, canvas.height).data; let s = 0; for (let i = 0; i < d.length; i += 400) s += d[i]; return s; });
    assert(px > 5000, 'screen is black');
  },
  async 'a long random fight throws no errors'({ open }) {
    const p = await open('v2.html'); await newHero(p, 4, 5);
    await p.evaluate(() => { showDice = (r, t, c, cb) => setTimeout(cb, 5); }); // skip the dice animation
    for (const f of [3, 8, 10]) {
      await p.evaluate(f => { G.hp = G.maxHp = 9999; loadFloor(f); ENEMIES.forEach(e => { if (e.id !== 'lich') e.hp = 6; }); }, f);
      for (let i = 0; i < 45; i++) await p.evaluate(([i, clear]) => {
        if (document.getElementById('generic-overlay').classList.contains('open') || DLG) eval(clear)();
        const e = ENEMIES.find(q => !q.dead); if (e && i % 9 === 0) { G.slots = 5; const s = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [G.x + a, G.y + b]).find(([a, b]) => passable(a, b) && !enemyAt(a, b)); if (s) { e.x = s[0]; e.y = s[1]; e.speech = null; VIS = computeFOV(G.x, G.y); } }
        if (!busy) { const near = ENEMIES.find(q => !q.dead && VIS[q.y][q.x]); if (near && i % 3 === 0) castSpell(G.spells[i % G.spells.length], near); else { const [a, b] = near ? [Math.sign(near.x - G.x), Math.sign(near.y - G.y)] : [[1, 0], [0, 1], [-1, 0], [0, -1]][i % 4]; tryMove(a, b); } }
      }, [i, '(' + CLEAR + ')']).then(() => p.waitForTimeout(60));
    }
    const kills = await p.evaluate(() => G.kills); assert(kills >= 3, 'only ' + kills + ' kills'); return kills + ' kills';
  },
  async 'saves resume, and v1 and v2 stay apart'({ open }) {
    const p = await open('v2.html'); await p.evaluate(() => localStorage.setItem('dnd_save', 'v1 run')); await newHero(p, 6, 2);
    const before = await p.evaluate(() => { loadFloor(4); G.gold = 777; saveGame(); return JSON.stringify(MAP); });
    assert.strictEqual(await p.evaluate(() => localStorage.getItem('dnd_save')), 'v1 run');
    await p.reload(); await p.waitForTimeout(400); await p.evaluate(() => document.getElementById('btn-continue').click()); await p.waitForTimeout(400);
    assert.deepStrictEqual(await p.evaluate(() => [G.floor, G.gold, JSON.stringify(MAP)]), [4, 777, before]);
  },
  async 'the daily dungeon is the same for everyone'({ open }) {
    const maps = []; for (let i = 0; i < 2; i++) { const p = await open('v2.html'); await newHero(p, 0, 0, '#btn-daily'); maps.push(await p.evaluate(() => JSON.stringify([MAP, ENEMIES.map(e => [e.id, e.x, e.y, e.maxHp]), ITEMS_ON]))); }
    assert.strictEqual(maps[0], maps[1]);
  },
  async 'monsters get exactly one turn per action'({ open }) {
    const p = await open('v2.html'); await newHero(p);
    const field = () => p.evaluate(() => {
      ENEMIES = []; DECOR = []; TRAPS = []; ITEMS_ON = []; DOORS = []; for (let y = 10; y < 20; y++) for (let x = 10; x < 30; x++) MAP[y][x] = T.FLOOR;
      G.x = 11; G.y = 15; VIS = computeFOV(11, 15); busy = false; pendingPath = null; window.EV = '';
      if (!window.hooked) { hooked = 1; const a = enemiesAct, m = tryMove; enemiesAct = () => { EV += 'E'; a(); }; tryMove = (x, y) => { const X = G.x; m(x, y); if (G.x !== X) EV += 'p'; }; }
    });
    const ways = {
      async 'held key'() { for (let i = 0; i < 160 && await p.evaluate(() => EV.length < 12); i++) { await p.keyboard.press('d'); await p.waitForTimeout(25); } },
      async 'click to walk'() { await p.evaluate(() => { pendingPath = { tx: 21, ty: 15 }; }); await p.waitForFunction(() => G.x === 21, null, { timeout: 15000 }); },
      async 'double action'() { await p.evaluate(() => { waitTurn(); waitTurn(); tryMove(1, 0); }); },
    };
    for (const k in ways) { await field(); await ways[k](); await p.waitForTimeout(400); const ev = await p.evaluate(() => EV); assert(/^(pE|E)+$/.test(ev), k + ': ' + ev); if (k !== 'double action') assert(ev.length > 8, k + ' barely moved: ' + ev); else assert.strictEqual(ev, 'E'); }
  },
  async 'every class feature does something'({ open }) {
    const p = await open('v2.html'); await newHero(p, 3, 0);
    return p.evaluate(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms)), settled = async () => { for (let i = 0; i < 300 && (busy || TURN_PENDING); i++) await wait(20); }, bad = [], ok = (n, v) => { if (!v) bad.push(n); };
      const src = await (await fetch('v2/game.js')).text();
      const all = new Set(CLASSES.flatMap(c => c.feats)); all.delete('hunters_mark'); // a spell
      for (const f of all) ok(f + ' unused', src.includes(`hasFeat('${f}')`) || src.includes(`feat==='${f}'`) || f === 'aura');
      for (const f of all) ok(f + ' unnamed', FEAT_NAMES[f] && FEAT_REQ[f]); for (const f of ACTIVATABLE) ok(f + ' no text', ABIL_LABEL[f] && FEAT_DESC[f]);
      const learn = f => { G.activeFeats = [f]; }, realRnd = rnd, foe = (id, dx) => { spawnMonster(id, G.x + dx, G.y); const e = ENEMIES.at(-1); e.hp = e.maxHp = 5000; return e; };
      ENEMIES = []; DECOR = []; TRAPS = []; for (let x = -3; x < 5; x++) MAP[G.y][G.x + x] = T.FLOOR; VIS = computeFOV(G.x, G.y); G.hp = G.maxHp = 900;
      learn('evasion'); ok('evasion', saveForHalf(20, true) === 0 && saveForHalf(20, false) === 10); learn('x'); ok('plain save', saveForHalf(20, true) === 10 && saveForHalf(20, false) === 20);
      // bow and extra attack
      let shots = 0; const ah = arrowHit; arrowHit = e => { shots++; ah(e); }; const e = foe('ogre', 3); e.asleep = true; e.sleepTurns = 99;
      learn('extra_attack'); G.weapon = { name: 'Longbow', dmg: '1d8', abil: 'dex', ranged: true, range: 8 }; busy = true; rangedAttack(e); await settled(); ok('bow extra attack ' + shots, shots === 2);
      const e2 = foe('ogre', 2); e2.asleep = true; e2.sleepTurns = 99; shots = 0; learn('volley'); useFeature('volley'); await settled(); ok('volley ' + shots, shots === 2 && featUsed('volley'));
      ENEMIES = []; const z = foe('zombie', 2); learn('turn_undead'); useFeature('turn_undead'); ok('turn undead', z.asleep); await settled();
      learn('reckless'); useFeature('reckless'); ok('reckless on', G.reckless); useFeature('reckless'); ok('reckless off', !G.reckless);
      learn('improved_critical'); ok('crit range', critOn() === 19);
      ENEMIES = []; learn('rage'); G.ragesUsed = 0; useFeature('rage'); for (let i = 0; i < 10; i++) startPlayerTurn(); ok('rage ends', !G.raging); useFeature('rage'); ok('rage limit', featUsed('rage'));
      // casters keep pace; resting is limited
      G.level = 1; const a = cantrip('2d10'); G.level = 17; ok('cantrip growth', a === '2d10' && cantrip('2d10') === '5d10');
      busy = false; TURN_PENDING = false; G.rests = 2; for (let i = 0; i < 4; i++) { G.hp = 1; shortRest(); await settled(); } ok('two rests per floor', G.rests === 0 && G.hp === 1);
      // trolls burn
      ENEMIES = []; const t = foe('troll', 1); t.hp = 3000; damageEnemy(t, 1, 'fire'); ok('fire scorches trolls', t.scorched);
      if (bad.length) throw new Error(bad.join(', ')); return all.size + ' features';
    });
  },
  async 'an attack takes well under a second'({ open }) {
    const p = await open('v2.html'); await newHero(p);
    const ms = await p.evaluate(() => new Promise(res => { ENEMIES = []; const s = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([a, b]) => passable(G.x + a, G.y + b)); spawnMonster('rat', G.x + s[0], G.y + s[1]); ENEMIES[0].hp = ENEMIES[0].maxHp = 999; ENEMIES[0].asleep = true; ENEMIES[0].sleepTurns = 99; const t = performance.now(); tryMove(...s); const iv = setInterval(() => { if (!busy) { clearInterval(iv); res(performance.now() - t); } }, 5); }));
    assert(ms < 700, ms + 'ms'); return Math.round(ms) + 'ms';
  },
  async 'panels own the keyboard'({ open }) {
    const p = await open('v2.html'); await newHero(p); await p.keyboard.press('e');
    const at = await p.evaluate(() => [G.x, G.y]); for (const k of 'wasd') await p.keyboard.press(k); await p.waitForTimeout(150);
    assert.deepStrictEqual(await p.evaluate(() => [G.x, G.y]), at); await p.keyboard.press('Escape'); assert.strictEqual(await p.evaluate(() => overlayOpen()), false);
  },
  async 'taps land on the right tile, on phone and desktop'({ open }) {
    for (const o of [{}, { ...devices['iPhone 13'], defaultBrowserType: undefined }, { viewport: { width: 2200, height: 1300 } }]) {
      const p = await open('v2.html', o); await newHero(p);
      const t = await p.evaluate(() => { ENEMIES = []; TRAPS = []; ITEMS_ON = []; DECOR = []; DOORS = []; camX = tCamX; camY = tCamY; const [a, b] = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([a, b]) => passable(G.x + a, G.y + b)); const r = canvas.getBoundingClientRect(); return { x: G.x + a, y: G.y + b, px: r.left + ((G.x + a + .5) * TS - camX) * ZOOM, py: r.top + ((G.y + b + .5) * TS - camY) * ZOOM }; });
      await p.mouse.click(t.px, t.py); await p.waitForTimeout(250);
      assert.deepStrictEqual(await p.evaluate(() => [G.x, G.y]), [t.x, t.y]);
    }
  },
  async 'no emoji left in the interface'({ open }) {
    const p = await open('v2.html'); await newHero(p, 5, 4);
    const left = await p.evaluate(async clear => {
      const out = [], look = async n => { await new Promise(r => setTimeout(r, 30)); EMOJI_RE.lastIndex = 0; const m = document.body.innerText.match(EMOJI_RE); if (m) out.push(n + ' ' + m.join('')); };
      await look('game'); G.gold = 999; G.metMerchant = true; Object.keys(ITEMS).forEach(k => G.inv[k] = 1); PET = { name: 'Fang', x: G.x, y: G.y, hp: 1, maxHp: 5 };
      const panels = { openInventory, openCharSheet, openSettings, openHall, stairPrompt, openAbilities, openSpellMenu, openLevelUp, shop: () => showShop(() => {}), asi: () => openASI(() => {}), rescue: () => rescueChoice({}), shrine: () => shrinePrompt({ interact: 'shrine' }), altar: () => shrinePrompt({ interact: 'altar' }), idol: () => shrinePrompt({ interact: 'idol' }), doom };
      for (const k in panels) { eval(clear)(); panels[k](); updateSidebar(); await look(k); }
      return out;
    }, '(' + CLEAR + ')');
    assert.deepStrictEqual(left, []);
  },
  async 'the main link opens v2'({ open }) {
    const p = await open(''); await p.waitForURL('**/v2.html');
  },
  async 'plays offline'({ open }) {
    const p = await open('v2.html', { serviceWorkers: 'allow' }); await p.evaluate(() => navigator.serviceWorker.ready); await p.reload(); await p.waitForTimeout(500);
    await p.context().setOffline(true); await p.reload(); await p.waitForTimeout(500); await newHero(p);
    assert.strictEqual(await p.evaluate(() => G.floor), 1);
  },
};

if (require.main === module) (async () => {
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPES[f.split('.').pop()] || 'text/plain' }); r.end(d); }); }).listen(0);
  const base = `http://localhost:${srv.address().port}/`, b = await chromium.launch(); let failed = 0;
  const only = process.argv[2]; // e.g. node tests/v2-smoke.js offline
  const queue = Object.entries(checks).filter(([n]) => !only || n.includes(only));
  const run = async ([name, fn]) => {
    const errs = [], ctxs = [];
    const open = async (f, o = {}) => { const c = await b.newContext({ viewport: { width: 1200, height: 800 }, serviceWorkers: 'block', ...o }); ctxs.push(c); const p = await c.newPage(); p.on('pageerror', e => errs.push(e.stack)); await p.goto(base + f, { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(400); return p; };
    try { const note = await Promise.race([fn({ open }), new Promise((_, no) => setTimeout(no, 50000, new Error('timed out')))]); assert.deepStrictEqual(errs, []); console.log('ok   ' + name + (note ? ' (' + note + ')' : '')); }
    catch (e) { failed++; console.log('FAIL ' + name + '\n     ' + (e.message + '\n' + errs.join('\n')).slice(0, 900)); }
    await Promise.all(ctxs.map(c => c.close()));
  };
  const timed = queue.findIndex(([n]) => n.includes('under a second')); if (timed >= 0) await run(queue.splice(timed, 1)[0]); // timing needs a quiet machine
  await Promise.all([1, 2, 3, 4].map(async () => { while (queue.length) await run(queue.shift()); })); // four at a time
  await b.close(); srv.close(); process.exit(failed ? 1 : 0);
})();
