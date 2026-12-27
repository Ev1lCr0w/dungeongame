// Checks for v2. Run: node tests/v2-smoke.js   (needs Playwright with Chromium)
//   node tests/v2-smoke.js offline       only the checks with that in their name
//   --part=1/4   the first of four equal shares     --at-once=2   how many run together (4 if not given)
//   --engine=webkit   in Safari's engine, or firefox, instead of Chrome's (needs that browser installed)
//   --slow=4     as if the computer were four times slower, to find checks that lean on speed
const playwright = require('playwright'), { devices } = playwright, http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');
const ROOT = path.join(__dirname, '..'), TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', png: 'image/png', woff2: 'font/woff2' };

module.exports = { functions };
// Main.html is the frozen classic. v2 may differ from it only in these functions: a surprise here is a mistake.
const CHANGED = new Set([
  // drawing and interface
  'showDlgLine', 'startDialogue', 'saveRun', 'loadGame', 'openSettings', 'openInventory', 'closeGeneric', 'updateSidebar', 'buildCreate', 'updateSummary', 'startGame', 'handleClick', 'killEnemy', 'renderActions',
  // turn order and pacing
  'tryMove', 'endPlayerTurn', 'startPlayerTurn', 'enemiesAct', 'applyClassLevel', 'loadFloor', 'playerMeleeAttack',
  // gear text and tools, puzzle rooms and bosses
  'makeVariant', 'upgradedName',
  'enemyTrapCheck', 'damagePlayer', 'makeElite', 'isUpgrade', 'spellSlotsFor', 'computeFOV', 'dropItem', 'startNewGamePlus', 'lichAct', 'openLevelUp', 'openSpellMenu', 'checkSecrets', 'clearSave', 'runShareText', 'openHall', 'enemyAttackPet', 'statBump', 'armHintAutoHide', 'pickup', 'freePrisoner', 'victory', 'msg', 'lichBolt', 'solidAt', 'stairPrompt', 'autoNextStepCalc',
  // recorded sound: only which sound plays, and from where
  'applyVolumes', 'sfx', 'musTickInner', 'playAmbience', 'openSecret', 'checkBossIntros', 'checkDragonFright', 'freeWolf', 'resolveShrine', 'resolveRescue', 'equipItem', 'doom',
  // class features and balance
  'waitTurn', 'tryShove', 'finishPlayerAttack', 'castSpell', 'useItem', 'breathWeapon', 'interactDecor', 'disarmTrap', 'lichAct', 'openCharSheet', 'bindCanvas', 'detectMobile', 'setupMobile', 'saveGame', 'playerAC',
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

// puts a fallen hero on a floor, as a death would have
const FELL = (floor, o = {}) => {
  const items = {}, prizes = o.prizes || ['Legendary Tower Shield', 'Rare Iron Helm']; for (const n of prizes) { const m = n.match(/^(Rare|Legendary) (.*)$/); if (m) makeVariant(m[2], m[1].toLowerCase()); items[n] = { ...ITEMS[n] }; }
  const cls = o.cls || 'fighter', f = { id: 'f' + floor + Math.random(), name: o.name || 'Bram', race: o.race || 'dwarf', cls, sex: 'm', diff: 'normal', floor, by: 'an Ogre', look: { weapon: CLASS_BY_ID[cls].weapon.name, shield: prizes[0] || null, armor: null, helm: prizes[1] || null, cloak: null, boots: null }, prizes, items };
  keepFallen({ ...fallenAll(), [floor]: f }); return f;
};

// a bare floor with nobody on it, and a few helpers for the checks that run inside the page
async function arena(open, cls, opt) {
  const p = await open('v2.html', opt); await newHero(p, cls);
  await p.evaluate(() => {
    ENEMIES = []; DECOR = []; TRAPS = []; ITEMS_ON = []; DOORS = []; SECRETS = []; SURF = {}; PET = null; FIGHT = null; PZ = []; PITS = new Set(); BOMBS = []; // a puzzle room or a pit left under the arena would move the hero
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) MAP[y][x] = y > 9 && y < 24 && x > 14 && x < 36 ? T.FLOOR : T.WALL;
    G.x = 24; G.y = 16; G.hp = G.maxHp = 900; buildWallDeco(); VIS = computeFOV(G.x, G.y); enterFloor(); updateSidebar();
    window.kit = () => {
      const bad = []; return {
        ok: (n, v) => { if (!v) bad.push(n); }, done: () => { if (bad.length) throw new Error(bad.join('; ')); },
        settled: async () => { await new Promise(r => setTimeout(r, 30)); for (let i = 0; i < 400 && (busy || TURN_PENDING); i++) await new Promise(r => setTimeout(r, 20)); },
        foe: (id, dx, dy) => { spawnMonster(id, G.x + dx, G.y + dy); const e = ENEMIES.at(-1); e.hp = e.maxHp = 400; return e; },
      };
    };
  });
  return p;
}
// an arena where a risen hero stands d tiles off, its trick planned and its aim true
async function tricks(open) {
  const p = await arena(open, 0); await p.evaluate(FELL, 1); await p.evaluate(() => {
    window.ready = (cls, d) => { ENEMIES = []; FIGHT = null; SURF = {}; busy = TURN_PENDING = false; G.x = G.rx = 20; G.y = G.ry = 16; G.hp = G.maxHp = 900; G.conds = []; VIS = computeFOV(20, 16); const e = spawnRisen({ ...fallenOn(1), cls }, 20 + d, 16); e.hp = e.maxHp = 400; wakeRisen(e); e.atk = 99; if (cls === 'cleric') e.hp = 100; e.planned = (EVERY[cls] || 1) - 1; e.prayWait = 0; planFor(e); refreshView(); return e; };
  }); return p;
}
// a level 1 hero in the arena with a risen hero awake beside them
async function felled(open, prizes, o = {}) {
  const p = await arena(open, 0); await p.evaluate(`(${FELL})(1, ${JSON.stringify({ ...o, prizes })})`);
  await p.evaluate(() => { wakeRisen(spawnRisen(fallenOn(1), G.x + 1, G.y)); }); return p;
}
// a real touch on a phone, held and moved step by step
async function thumb(open) {
  const p = await arena(open, 0, { ...devices['iPhone 13'], defaultBrowserType: undefined }), cdp = await p.context().newCDPSession(p);
  const send = (type, ...at) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: at.length ? [{ x: at[0], y: at[1] }] : [] });
  return { p, down: (x, y) => send('touchStart', x, y), move: (x, y) => send('touchMove', x, y), up: () => send('touchEnd'), hero: () => p.evaluate(() => [G.x, G.y]), rest: ms => p.waitForTimeout(ms) };
}

const checks = {
  async 'v2 differs from the classic only where intended'() {
    const old = functions(fs.readFileSync(ROOT + '/Main.html', 'utf8')), now = functions(fs.readFileSync(ROOT + '/v2/game.js', 'utf8'));
    assert(now.size > 170, 'found only ' + now.size + ' functions');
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
      for (const t of [...PROP_KEYS, 'shrine', 'altar', 'idol', 'prisoner', 'wolfcage', 'oilbarrel', 'block', 'reset', 'torch', 'boulder', 'post', 'pedestal']) tryIt(t, () => bakeProp(t));
      for (const t in TRAP_TYPES) { THEME = THEMES[0]; tryIt(t, () => bakeTrap(t)); }
      const at = G.floor;
      for (const f of [1, 4, 7, 10]) { // every kind of stone, with all that hangs on its walls and lies on its floors
        G.floor = f; THEME = themeFor(f); B = BIOMES[THEME.name]; TEX = buildTextures(THEME.name);
        for (const k of [...Object.keys(WALLS[B.kind]), 'sconce']) tryIt(B.kind + ' wall ' + k, () => bakeWall(k));
        for (const k in INLAY[B.kind]) tryIt(B.kind + ' floor ' + k, () => inlayBake(k));
        for (const side of ['front', 'side']) for (const wide of [0, 1]) for (const open of [0, 1]) tryIt(B.kind + ' door', () => bakeDoor(side, wide, open));
        tryIt(B.kind + ' stairs', () => bakeStairs());
      }
      G.floor = at; THEME = THEMES[0]; B = BIOMES[THEME.name]; TEX = buildTextures(THEME.name);
      // furniture glyphs in PROPS are data, never shown: the map draws paintings instead
      const hidden = new Set([...Object.values(PROPS).map(q => q.glyph), '🟫']), src = await (await fetch('v2/game.js')).text();
      for (const t of new Set(src.match(EMOJI_RE))) if (t[0] !== '⟦' && !hidden.has(t)) tryIt('icon ' + t, () => iconCanvas(t));
      if (bad.length) throw new Error(bad.join(', '));
      return 'monsters, items, props, traps, walls, floors, doors, icons';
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
        if (FIGHT && !FIGHT.action && !busy) { endTurn(); return; }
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
      G.x = 11; G.y = 15; VIS = computeFOV(11, 15); busy = false; FIGHT = null; WALK = null; SURF = {}; window.EV = '';
      if (!window.hooked) { hooked = 1; const a = enemiesAct, m = tryMove; enemiesAct = () => { EV += 'E'; a(); }; tryMove = (x, y) => { const X = G.x; m(x, y); if (G.x !== X) EV += 'p'; }; }
    });
    const ways = {
      async 'held key'() { for (let i = 0; i < 160 && await p.evaluate(() => EV.length < 12); i++) { await p.keyboard.press('d'); await p.waitForTimeout(25); } },
      async 'click to walk'() { await p.evaluate(() => intentAt(21, 15).go()); await p.waitForFunction(() => G.x === 21, null, { timeout: 15000 }); },
      async 'double action'() { await p.evaluate(() => { waitTurn(); waitTurn(); tryMove(1, 0); }); },
    };
    for (const k in ways) { await field(); await ways[k](); await p.waitForTimeout(400); const ev = await p.evaluate(() => EV); assert(/^(pE|E)+$/.test(ev), k + ': ' + ev); if (k !== 'double action') assert(ev.length > 8, k + ' barely moved: ' + ev); else assert.strictEqual(ev, 'E'); }
  },
  async 'every class feature does something'({ open }) {
    const p = await open('v2.html'); await newHero(p, 3, 0);
    return p.evaluate(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms)), settled = async () => { for (let i = 0; i < 300 && (busy || TURN_PENDING); i++) await wait(20); }, bad = [], ok = (n, v) => { if (!v) bad.push(n); };
      const src = await (await fetch('v2/game.js')).text() + await (await fetch('v2/combat.js')).text();
      const all = new Set(CLASSES.flatMap(c => c.feats)); all.delete('hunters_mark'); // a spell
      for (const f of all) ok(f + ' unused', src.includes(`hasFeat('${f}')`) || src.includes(`feat==='${f}'`) || f === 'aura');
      for (const f of all) ok(f + ' unnamed', FEAT_NAMES[f] && FEAT_REQ[f]); for (const f of ACTIVATABLE) ok(f + ' no text', ABIL_LABEL[f] && FEAT_DESC[f]);
      const learn = f => { G.activeFeats = [f]; }, realRnd = rnd, foe = (id, dx) => { spawnMonster(id, G.x + dx, G.y); const e = ENEMIES.at(-1); e.hp = e.maxHp = 5000; return e; };
      ENEMIES = []; DECOR = []; TRAPS = []; for (let x = -3; x < 5; x++) MAP[G.y][G.x + x] = T.FLOOR; VIS = computeFOV(G.x, G.y); G.hp = G.maxHp = 900;
      learn('evasion'); ok('evasion', saveForHalf(20, true) === 0 && saveForHalf(20, false) === 10); learn('x'); ok('plain save', saveForHalf(20, true) === 10 && saveForHalf(20, false) === 20);
      // bow and extra attack
      let shots = 0; const ah = arrowHit; arrowHit = e => { shots++; ah(e); }; const e = foe('ogre', 3); e.asleep = true; e.sleepTurns = 99;
      e.aware = true; beginFight(false, e); learn('extra_attack'); G.weapon = { name: 'Longbow', dmg: '1d8', abil: 'dex', ranged: true, range: 8 }; rangedAttack(e); await settled(); ok('bow extra attack ' + shots, shots === 2);
      const e2 = foe('ogre', 2); e2.asleep = true; e2.sleepTurns = 99; shots = 0; FIGHT.action = true; learn('volley'); useFeature('volley'); await settled(); ok('volley ' + shots, shots === 2 && featUsed('volley'));
      ENEMIES = []; const z = foe('zombie', 2); FIGHT.action = true; learn('turn_undead'); useFeature('turn_undead'); ok('turn undead', z.asleep); await settled();
      learn('cunning_dash'); FIGHT.bonus = true; FIGHT.move = 5; useFeature('cunning_dash'); ok('cunning action', FIGHT.move === 10 && !FIGHT.bonus && advantageOn(z, true) && G.disengaged);
      learn('action_surge'); FIGHT.action = false; useFeature('action_surge'); ok('action surge', FIGHT.action);
      endFight();
      learn('reckless'); useFeature('reckless'); ok('reckless on', G.reckless); useFeature('reckless'); ok('reckless off', !G.reckless);
      learn('potent_spellcasting'); ok('casters turn magic aside', ward(21) === 11); learn('x'); ok('others do not', ward(21) === 21);
      learn('improved_critical'); ok('crit range', critOn() === 19);
      ENEMIES = []; learn('rage'); G.ragesUsed = 0; useFeature('rage'); for (let i = 0; i < 10; i++) startPlayerTurn(); ok('rage ends', !G.raging); useFeature('rage'); ok('rage limit', featUsed('rage'));
      // casters keep pace; resting is limited
      G.level = 1; const a = cantrip('2d10'); G.level = 17; ok('cantrip growth', a === '2d10' && cantrip('2d10') === '7d10');
      busy = false; TURN_PENDING = false; G.rests = 2; for (let i = 0; i < 4; i++) { G.hp = 1; shortRest(); await settled(); } ok('two rests per floor', G.rests === 0 && G.hp === 1);
      // trolls burn
      ENEMIES = []; SURF = {}; const t = foe('troll', 1); t.hp = 3000; damageEnemy(t, 1, 'fire'); ok('fire scorches trolls', t.scorched);
      if (bad.length) throw new Error(bad.join(', ')); return all.size + ' features';
    });
  },
  async 'an attack takes well under a second'({ open }) {
    const p = await open('v2.html'); await newHero(p);
    const ms = await p.evaluate(() => new Promise(res => { ENEMIES = []; const s = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([a, b]) => passable(G.x + a, G.y + b)); spawnMonster('rat', G.x + s[0], G.y + s[1]); ENEMIES[0].hp = ENEMIES[0].maxHp = 999; ENEMIES[0].asleep = true; ENEMIES[0].sleepTurns = 99; const t = performance.now(); tryMove(...s); const iv = setInterval(() => { if (!busy) { clearInterval(iv); res(performance.now() - t); } }, 5); }));
    assert(ms < 700, ms + 'ms'); return Math.round(ms) + 'ms';
  },
  async 'the art is painted ahead, a little at a time, and comes out the same'({ open }) {
    const p = await open('v2.html');
    await p.waitForFunction(() => TEXES['Stone Halls'] && COMING && !COMING.L.length && !FIRSTFACES.length, null, { timeout: 40000 }); // on the title
    await p.evaluate(() => document.getElementById('btn-begin').click());
    await p.waitForFunction(() => !SITTERS.length, null, { timeout: 20000 });
    const blank = await p.evaluate(() => [...document.querySelectorAll('#s-create .fig canvas')].filter(c => !c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some(v => v)).length);
    assert.strictEqual(blank, 0, 'a portrait stayed blank');
    await newHero(p); await p.evaluate(() => { loadFloor(3); while (DLG) endDialogue(); ENEMIES = []; WARM = []; });
    await p.waitForFunction(() => TEXES['Fungal Depths'] && COMING.name === 'Fungal Depths' && !COMING.L.length, null, { timeout: 40000 }); // while floor 3 is played
    return p.evaluate(() => {
      const sum = c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let a = 7; for (let i = 0; i < d.length; i++) a = Math.imul(a ^ d[i], 16777619) >>> 0; return a; };
      const was = TEXES['Fungal Depths'], own = [B.kind, THEME.name, ART_SCALE].join(); delete TEXES['Fungal Depths']; const now = buildTextures('Fungal Depths');
      for (const k of ['floor', 'face', 'ledge', 'cap']) if (sum(was[k]) !== sum(now[k])) throw new Error(k + ' differs when painted in slices');
      if (own !== [BIOMES['Stone Halls'].kind, 'Stone Halls', ART_SCALE].join()) throw new Error('painting ahead changed the floor being played');
    });
  },
  async 'time turned back does not lose a fallen hero, and one who rests stays at rest'({ open }) {
    const p = await arena(open, 0); await p.evaluate(async () => {
      const { ok, done, settled, foe } = kit(), f = { id: 'tom', name: 'Old Tom', race: 'human', cls: 'fighter', sex: 'm', diff: 'normal', floor: 7, by: 'a rat', look: { weapon: 'Longsword' }, prizes: ['Iron Helm'], items: {} };
      G.ng = 1; G.floor = 7; G.relics = G.relicsOn = ['hourglass']; G.xp = -1e9; keepFallen({ 7: f, 3: { ...f, id: 'ann', floor: 3 } }); const e = spawnRisen(fallenOn(7), G.x + 1, G.y); foe('orc', 5, 0); wakeRisen(e); await settled();
      damageEnemy(e, 99999, 'physical'); ok('at rest', !fallenOn(7)); turnGlass(); await settled(); ok('back, and on the list', ENEMIES.some(q => q.risen) && fallenOn(7).id === 'tom' && fallenOn(3).id === 'ann');
      damageEnemy(ENEMIES.find(q => q.risen), 99999, 'physical'); ok('beaten again', !fallenOn(7) && !!fallenOn(3)); done();
    });
  },
  async 'a foe\'s name keeps clear of the news, on phones'({ open }) {
    const p = await arena(open, 0, { ...devices['iPhone 13'], defaultBrowserType: undefined }); const clear = async (n, say) => { await p.evaluate(say); await p.waitForTimeout(700); const r = await p.evaluate(() => ['msg-log', 'boss-bar'].map(i => { const q = document.getElementById(i).getBoundingClientRect(); return [q.top, q.bottom, q.height]; })); assert(r[1][2] > 10, 'no name shown'); assert(r[0][1] <= r[1][0] + 1, `${n}: news ends at ${r[0][1]}, the name starts at ${r[1][0]}`); return r[1][0]; };
    const long = await clear('long news', () => { const { foe } = kit(); const e = foe('vampire', 0, 3); e.boss = true; e.introShown = true; for (let i = 0; i < 4; i++) msg('Blue floor is where you can go. Dotted orange is where foes can reach you.', 'magic'); });
    await clear('short news', () => { document.getElementById('msg-log').innerHTML = ''; msg('Yes.', 'sys'); }); return Math.round(long) + 'px down at most';
  },
  async 'a turn is a move, an action and a bonus action'({ open }) {
    const p = await arena(open, 0);
    return p.evaluate(async () => {
      const { ok, done, settled, foe } = kit(); const e = foe('orc', 1, 0), far = foe('orc', 5, 0);
      beginFight(false, e); ok('both alert', far.aware); ok('full turn', FIGHT.move === 5 && FIGHT.action && FIGHT.bonus);
      tryMove(1, 0); await settled(); ok('attack spends the action, not the turn', !FIGHT.action && FIGHT.round === 1);
      const hp = e.hp; tryMove(1, 0); await settled(); ok('no second attack', e.hp === hp);
      const at = e.x; tryShove(1, 0); await settled(); ok('shove is a bonus action', e.x > at && !FIGHT.bonus);
      const x0 = G.x; tryMove(0, 1); await settled(); ok('walking costs movement', FIGHT.move === 4 && G.x === x0);
      SURF[K(G.x, G.y + 1)] = { k: 'oil' }; tryMove(0, 1); await settled(); ok('oil costs double', FIGHT.move === 2);
      endTurn(); await settled(); ok('a new turn refills all three', FIGHT.round === 2 && FIGHT.move === 5 && FIGHT.action && FIGHT.bonus);
      G.regenItem = 5; G.hp = 0; startPlayerTurn(); ok('the dead stay dead', G.hp === 0 && busy); G.hp = 900; busy = false;
      ENEMIES.forEach(q => killEnemy(q)); settle(); ok('the fight ends with the last foe', !FIGHT); return done();
    });
  },
  async 'foes punish retreat, and plans can be dodged'({ open }) {
    const p = await arena(open, 0);
    return p.evaluate(async () => {
      const { ok, done, settled, foe } = kit(); let blows = 0; const ea = enemyAttack; enemyAttack = (e, cb) => { blows++; cb(); };
      const e = foe('orc', 1, 0); beginFight(false, e); tryMove(-1, 0); await settled(); ok('free hit on leaving', blows === 1);
      G.x = e.x - 1; FIGHT.move = 5; tryMove(-1, 0); await settled(); ok('only one a round', blows === 1);
      enemyAttack = ea; const o = foe('ogre', 3, 1), by = foe('goblin', 2, 1); const plan = { k: 'smash', dmg: '3d8+6', tiles: [K(by.x, by.y)] };
      let hp = G.hp; const gh = by.hp; await new Promise(r => areaAttack(o, plan, r)); ok('missed me', G.hp === hp); ok('hit the goblin instead', by.hp < gh);
      plan.tiles = [K(G.x, G.y)]; await new Promise(r => areaAttack(o, plan, r)); ok('standing there hurts', G.hp < hp);
      return done();
    });
  },
  async 'surfaces react'({ open }) {
    const p = await arena(open, 4);
    return p.evaluate(async () => {
      const { ok, done, foe } = kit(), X = G.x, Y = G.y, lay = (k, ...c) => c.forEach(([a, b]) => { SURF[K(X + a, Y + b)] = { k }; });
      lay('oil', [3, 0], [4, 0], [5, 0], [6, 0]); const e = foe('orc', 6, 0), h = e.hp; elementAt(X + 3, Y, 'fire'); ok('fire runs through oil', surfAt(X + 6, Y) === 'fire' && e.hp < h);
      DECOR.push({ x: X + 3, y: Y + 3, type: 'oilbarrel', solid: true, interact: 'smash' }, { x: X + 4, y: Y + 3, type: 'oilbarrel', solid: true, interact: 'smash' }); const n = foe('ogre', 5, 3), nh = n.hp; elementAt(X + 3, Y + 3, 'fire'); ok('barrels chain', !DECOR.length && n.hp < nh);
      SURF = {}; lay('water', [-2, 0], [-3, 0], [-4, 0]); const w = foe('orc', -4, 0), wh = w.hp; elementAt(X - 2, Y, 'lightning'); ok('water carries lightning', w.hp < wh);
      elementAt(X - 2, Y, 'frost'); ok('water freezes', surfAt(X - 2, Y) === 'ice'); pour(X - 2, Y, 'fire'); ok('fire melts ice', surfAt(X - 2, Y) === 'water');
      let fell = 0; for (let i = 0; i < 300; i++) { const g = foe('zombie', 0, 4); SURF[K(g.x, g.y)] = { k: 'ice' }; if (footing(g, true) && g.prone) fell++; ENEMIES.pop(); } ok('ice trips some: ' + fell, fell > 60 && fell < 290);
      const b = foe('bat', 0, 3); SURF[K(b.x, b.y)] = { k: 'fire' }; const bh = b.hp; footing(b, true); ok('fliers do not care', b.hp === bh); return done();
    });
  },
  async 'an ambush costs foes their first turn'({ open }) {
    const p = await arena(open, 2);
    return p.evaluate(async () => {
      const { ok, done, settled, foe } = kit(); const e = foe('orc', 1, 0), hp = G.hp; e.aware = false; ok('sneak attack on the unaware', weaponSpan(e, true)[1] > span(G.weapon.dmg, mod(G.stats.dex))[1]);
      tryMove(1, 0); await settled(); ok('surprised', FIGHT && (e.surprised || e.dead)); if (!e.dead) { endTurn(); await settled(); ok('no blow in reply', G.hp === hp); } return done();
    });
  },
  async 'the odds shown are the odds rolled'({ open }) {
    const p = await arena(open, 3);
    return p.evaluate(() => {
      const { ok, done, foe } = kit(); const e = foe('orc', 3, 0); e.aware = true; const out = [];
      damageEnemy = (q, d) => { hits++; lo = Math.min(lo, d); hi = Math.max(hi, d); }; spawnText = msg = sfx = () => {}; let hits, lo, hi;
      for (const [ac, prone] of [[12, false], [16, false], [20, false], [16, true]]) {
        e.ac = ac; hits = 0; lo = 1e9; hi = 0; for (let i = 0; i < 4000; i++) { e.prone = prone; e.guided = false; arrowHit(e); }
        const real = hits / 40, said = chance(weaponBonus(), foeAC(e), advantageOn(e, false), critOn()), [a, b] = weaponSpan(e, false); out.push(said + '%~' + real.toFixed(0) + '%');
        ok(`AC ${ac}: said ${said}, rolled ${real}`, Math.abs(real - said) < 3.5); ok(`damage ${lo}-${hi} within ${a}-${b * 2}`, lo >= a && hi <= b * 2);
      }
      done(); return out.join(', ');
    });
  },
  async 'every puzzle room can be solved'({ open }) {
    const p = await open('v2.html'); await newHero(p);
    return p.evaluate(async () => {
      const seen = {}, bad = [], t0 = performance.now(); let floors = 0, slow = 0;
      window.requestAnimationFrame = () => 0; enterFloor = updateSidebar = saveGame = msg = sfx = spawnText = flash = spawnParticle = flashBanner = () => {}; checkLevelUp = () => {}; endPlayerTurn = () => { busy = false; };
      const beside = (D, x, y) => N4.map(([a, b]) => K(x + a, y + b)).find(k => D.has(k));
      while (performance.now() - t0 < 26000) {
        const f = 2 + floors % 8; floors++; G.tools = { lantern: f > 2 && floors % 5, bombs: f > 4 && floors % 7, hook: f > 7 }; PET = null; const t1 = performance.now(); loadFloor(f); slow = Math.max(slow, performance.now() - t1);
        const home = flood(G, 400, { doors: true }), start = [G.x, G.y]; let st = null; MAP.forEach((r, y) => r.forEach((t, x) => { if (t === T.STAIR) st = [x, y]; }));
        const no = (r, why) => { if (bad.length < 6) bad.push(`floor ${f} ${r.kind || ''}: ${why}`); };
        if (!home.has(K(...st)) && !beside(home, ...st)) { // smashable things may stand in the way, nothing else
          const S = new Set([K(...start)]), q = [start]; while (q.length) { const [x, y] = q.pop(); for (const [a, b] of N4) { const k = K(x + a, y + b), d = decorAt(x + a, y + b); if (S.has(k) || !floorTile(x + a, y + b) || pitAt(x + a, y + b) || (d && d.solid && !/smash|open/.test(d.interact || '')) || DOORS.some(o => o.pz && o.x === x + a && o.y === y + b)) continue; S.add(k); q.push([x + a, y + b]); } } if (!S.has(K(...st))) no({}, 'stairs cut off');
        }
        for (const r of PZ) {
          seen[r.kind] = (seen[r.kind] || 0) + 1; [G.x, G.y] = r.inside[0]; const D = () => flood(G, 200);
          if (solidAt(G.x, G.y) || enemyAt(G.x, G.y)) no(r, 'doorway blocked');
          if (/bridge|boulders|pits|treasure/.test(r.kind) && !(decorAt(...r.prizeAt) || {}).prize) no(r, 'no prize to see');
          if (r.kind === 'blocks') {
            for (const [x, y, dx, dy] of r.way) { const b = decorAt(x, y), from = K(x - dx, y - dy); if (!b || b.type !== 'block' || (!D().has(from) && K(G.x, G.y) !== from)) { no(r, 'push out of reach'); break; } [G.x, G.y] = [x - dx, y - dy]; puzzleUse(b); }
            if (!r.solved) no(r, 'not solved'); else if (!DECOR.some(d => d.prize && roomOf2(r, d.x, d.y))) no(r, 'no prize');
          } else if (r.kind === 'torches') {
            const A = DECOR.filter(d => d.type === 'torch' && roomOf2(r, d.x, d.y)); let best = 1e9;
            const go = (left, c) => { if (c >= best) return; if (!left.length) { best = c; return; } const here = [G.x, G.y], F = D(); for (const d of left) for (const [a, b] of N4) { const v = F.get(K(d.x + a, d.y + b)); if (v) { [G.x, G.y] = [d.x + a, d.y + b]; go(left.filter(q => q !== d), c + v.r + 1 || c + 1); [G.x, G.y] = here; } } };
            for (const d of A) { const F = D(), at = N4.map(([a, b]) => [d.x + a, d.y + b]).filter(q => F.has(K(...q))), here = [G.x, G.y]; for (const q of at) { [G.x, G.y] = q; go(A.filter(o => o !== d), 0); [G.x, G.y] = here; } }
            if (best > r.limit) no(r, `needs ${best}, allows ${r.limit}`);
          } else if (r.kind === 'bridge') { if (!beside(D(), ...r.prizeAt)) no(r, 'bridge does not reach'); if (![...PITS].some(k => roomOf2(r, ...XY(k)))) no(r, 'no chasm');
          } else if (r.kind === 'boulders') {
            if (beside(D(), ...r.prizeAt)) no(r, 'nothing in the way'); let ok = false; const keep = [...DECOR], bomb = (x, y) => { DECOR = DECOR.filter(d => !(d.type === 'boulder' && dist(d, { x, y }) <= 1)); };
            for (const k of [...D().keys()]) { DECOR = [...keep]; bomb(...XY(k)); if (beside(D(), ...r.prizeAt)) { ok = true; break; } const mid = [...DECOR]; for (const q of [...D().keys()]) { DECOR = [...mid]; bomb(...XY(q)); if (beside(D(), ...r.prizeAt)) { ok = true; break; } } if (ok) break; } DECOR = keep; if (!ok) no(r, 'two bombs are not enough');
          } else if (r.kind === 'pits') {
            const S = new Set([K(G.x, G.y)]), q = [[G.x, G.y]]; if (beside(D(), ...r.prizeAt)) no(r, 'no need of the hook');
            while (q.length) { [G.x, G.y] = q.pop(); for (const n of [...[...D().keys()].map(XY).filter(c => roomOf2(r, ...c)), ...hookMoves(G.x, G.y, r.posts)]) if (!S.has(K(...n))) { S.add(K(...n)); q.push(n); } } if (!beside(S, ...r.prizeAt)) no(r, 'prize out of reach');
          } else if (r.kind === 'treasure') { const it = ITEMS_ON.find(i => i.name === 'Small Key'); if (!it && !ENEMIES.some(e => e.key)) no(r, 'no key'); if (!DOORS.some(d => d.locked)) no(r, 'not locked');
          } else if (r.kind === 'tool') { const e = ENEMIES.find(q => q.mini === r.tool); if (!e || !roomOf2(r, e.x, e.y)) no(r, 'no guardian'); }
        }
      }
      if (bad.length) throw new Error(bad.join('; ') + ' | ' + floors + ' floors'); return `${floors} floors, slowest ${slow | 0}ms, ` + Object.entries(seen).map(([k, n]) => n + ' ' + k).join(', ');
    });
  },
  async 'tools work in a fight'({ open }) {
    const p = await arena(open, 0);
    return p.evaluate(async () => {
      const { ok, done, settled, foe } = kit(), X = G.x, Y = G.y, fresh = () => { closeGeneric(); G.xp = 0; ENEMIES = []; SURF = {}; PITS = new Set(); BOMBS = []; DECOR = []; FIGHT = null; G.x = X; G.y = Y; G.hp = 900; }, turn = () => { FIGHT.action = FIGHT.bonus = true; FIGHT.move = 5; };
      G.tools = { lantern: true, bombs: true, hook: true }; G.bombs = 3; let e;
      e = foe('goblin', 5, 0); SURF[K(X + 3, Y)] = { k: 'fire', t: 9 }; beginFight(false, e); useTool('hook', e, e); await settled(); ok('hook drags small foes', dist(e, G) === 1); ok('through the fire', e.hp < e.maxHp); ok('for a bonus action', FIGHT.action && !FIGHT.bonus);
      fresh(); e = foe('ogre', 5, 0); e.boss = true; beginFight(false, e); useTool('hook', e, e); await settled(); ok('big foes pull you', G.x === X + 4 && e.x === X + 5);
      fresh(); e = foe('orc', 5, 0); PITS.add(K(X + 3, Y)); beginFight(false, e); const xp = G.xp; useTool('hook', e, e); await settled(); ok('into a pit is the end of it', e.dead && G.xp > xp);
      fresh(); e = foe('orc', 1, 0); PITS.add(K(X + 2, Y)); beginFight(false, e); tryShove(1, 0); await settled(); ok('shoved into a pit', e.dead); ok('pits stop your feet', !passable(X + 2, Y));
      fresh(); e = foe('zombie', 3, 0); const q = foe('goblin', 3, 1); e.save = q.save = {}; beginFight(false, e); useTool('bombs', { x: X + 4, y: Y }); await settled(); ok('bomb waits', BOMBS.length === 1 && e.hp === e.maxHp && VIEW.tele.has(K(X + 3, Y)) && G.bombs === 2);
      e.asleep = true; e.sleepTurns = 9; endTurn(); await settled(); ok('then goes off', !BOMBS.length && e.hp < e.maxHp); ok('goblin got clear', q.hp === q.maxHp);
      fresh(); e = foe('orc', 3, 0); beginFight(false, e); useTool('lantern', e, e); await settled(); ok('lantern exposes', e.guided && advantageOn(e, true));
      turn(); SURF[K(X, Y + 3)] = { k: 'oil' }; useTool('lantern', { x: X, y: Y + 3 }); await settled(); ok('lantern lights oil', surfAt(X, Y + 3) === 'fire'); return done();
    });
  },
  async 'puzzle rooms play through'({ open }) {
    const p = await open('v2.html'); await newHero(p);
    return p.evaluate(async () => {
      const bad = [], ok = (n, v) => { if (!v) bad.push(n); }, settled = async () => { await new Promise(r => setTimeout(r, 30)); for (let i = 0; i < 400 && (busy || TURN_PENDING); i++) { while (DLG) endDialogue(); await new Promise(r => setTimeout(r, 20)); } };
      const find = (kind, f, tools) => { for (let i = 0; i < 300; i++) { G.tools = { ...tools }; G.lastPz = null; loadFloor(f); while (DLG) endDialogue(); const r = PZ.find(r => r.kind === kind); if (r) { ENEMIES = ENEMIES.filter(e => e.mini); TRAPS = []; ITEMS_ON = ITEMS_ON.filter(i => i.name === 'Small Key'); G.hp = G.maxHp = 5000; return r; } } throw new Error('no ' + kind); };
      const stand = c => { [G.x, G.y] = c; VIS = computeFOV(...c); busy = false; };
      let r = find('blocks', 3, {}); stand(r.inside[0]);
      for (const [x, y, dx, dy] of r.way.slice(0, 1)) { stand([x - dx, y - dy]); tryMove(dx, dy); await settled(); ok('block moves', decorAt(x + dx, y + dy)?.type === 'block' && G.x === x && G.y === y); }
      puzzleUse(DECOR.find(d => d.type === 'reset')); await settled(); ok('switch resets', r.start.every(([x, y]) => decorAt(x, y)?.type === 'block'));
      for (const [x, y, dx, dy] of r.way) { stand([x - dx, y - dy]); tryMove(dx, dy); await settled(); closeGeneric(); } const c = DECOR.find(d => d.prize); ok('solved', r.solved && c); const g = G.gold; puzzleUse(c); await settled(); ok('prize pays', G.gold > g && ITEMS_ON.some(i => ITEMS[i.name].rarity));
      r = find('torches', 4, { lantern: true }); const T = DECOR.filter(d => d.type === 'torch' && roomOf2(r, d.x, d.y)); stand(r.inside[0]); lightTorch(T[0]); for (let i = 0; i < r.limit + 1; i++) tickPuzzles(); ok('a torch burns out', !(T[0].t > 0)); T.forEach(lightTorch); ok('all lit solves it', r.solved);
      r = find('treasure', 5, { lantern: true, bombs: true }); const d = doorOf(r), out = N4.map(([a, b]) => [d.x + a, d.y + b]).find(q => floorTile(...q) && !roomOf2(r, ...q)); stand(out); tryMove(d.x - G.x, d.y - G.y); await settled(); ok('locked', !d.open); G.inv['Small Key'] = 1; tryMove(d.x - G.x, d.y - G.y); await settled(); ok('key opens it once', d.open && !G.inv['Small Key']);
      r = find('tool', 2, {}); const D = doorOf(r); D.open = true; stand([D.x, D.y]); tryMove(r.inside[0][0] - G.x, r.inside[0][1] - G.y); await settled(); ok('sealed in', !D.open && D.sealed && FIGHT); saveGame(); const saved = JSON.parse(localStorage.getItem(SAVE_KEY)); ok('rooms are saved', saved.pz.length === PZ.length && saved.g.tools);
      killEnemy(ENEMIES.find(e => e.mini)); closeGeneric(); settle(); ok('door opens again', D.open); const ped = DECOR.find(q => q.type === 'pedestal'); ok('pedestal', ped); puzzleUse(ped); ok('lantern won', hasTool('lantern')); await new Promise(q => setTimeout(q, 900)); while (DLG) endDialogue(); await settled(); ok('on the bar', slots().some(q => q.id === 'tl-lantern'));
      if (bad.length) throw new Error(bad.join('; '));
    });
  },
  async 'every soul jar can be reached, whatever you carry'({ open }) {
    const p = await open('v2.html'); await newHero(p);
    return p.evaluate(() => {
      window.requestAnimationFrame = () => 0; enterFloor = updateSidebar = saveGame = msg = sfx = flash = spawnParticle = flashBanner = startDialogue = () => {}; const bad = [], no = w => bad.length < 6 && bad.push(w); let loose = 0, n = 0; const t0 = performance.now();
      while (performance.now() - t0 < 15000) {
        G.tools = {}; loadFloor(10); n++; const S = souls(), home = [G.x, G.y]; if (S.length !== 3) no('jars: ' + S.length);
        for (const d of S) {
          const r = roomOf(d.x, d.y); [G.x, G.y] = r ? r.inside[0] : home; const all = DECOR; if (!r) { loose++; DECOR = all.filter(q => !/smash|open/.test(q.interact || '')); } const D = flood(G, 400, { doors: true }); DECOR = all; const near = (x, y) => N4.some(([a, b]) => D.has(K(x + a, y + b)));
          if (d.type === 'jarstone' || (r && r.kind === 'jarfalse')) { if (!near(d.x, d.y)) no((r ? r.kind : 'open') + ' out of reach'); }
          else { if (near(d.x, d.y)) no('pit jar too easy'); if (![...D.keys()].some(k => { const [x, y] = XY(k); return dist({ x, y }, d) <= 6 && los(x, y, d.x, d.y); })) no('no throw at the pit jar'); if (![...D.keys()].some(k => hookMoves(...XY(k), r.posts).some(([x, y]) => dist({ x, y }, d) === 1))) no('no hook to the pit jar'); if (!ITEMS_ON.some(i => i.name === "Alchemist's Fire" && roomOf(i.x, i.y) === r && D.has(K(i.x, i.y)))) no('no flask on the bank'); }
        }
      }
      if (bad.length) throw new Error(bad.join('; ')); return `${n} floors, ${loose} jars set in the open for want of a wall`;
    });
  },
  async 'the lich dies once for every jar left, then for good'({ open }) {
    const p = await arena(open, 0);
    return p.evaluate(async () => {
      const { ok, done, settled, foe } = kit(); G.floor = 10; victory = () => { won = true; }; let won = false; const L = foe('lich', 4, 0); for (let i = 0; i < 3; i++) prop([16 + i * 2, 11], 'jar', { ...JAR, jar: true, soul: true });
      beginFight(false, L); damageEnemy(L, 9999, 'physical'); ok('rises', !L.dead && L.hp === Math.ceil(L.maxHp / 3) && souls().length === 2);
      const before = ENEMIES.length; breakJar(souls()[0]); ok('jar broken, servants come', souls().length === 1 && ENEMIES.length > before);
      damageEnemy(L, 9999, 'physical'); ok('rises again', !L.dead && !souls().length); damageEnemy(L, 9999, 'physical'); ok('stays down', L.dead); await new Promise(r => setTimeout(r, 1100)); ok('victory', won); return done();
    });
  },
  async 'dragons and vampires leave openings'({ open }) {
    const p = await arena(open, 0);
    return p.evaluate(async () => {
      const { ok, done, settled, foe } = kit(), X = G.x, Y = G.y, fresh = () => { closeGeneric(); ENEMIES = []; SURF = {}; BOMBS = []; FIGHT = null; G.x = X; G.y = Y; G.hp = 5000; G.maxHp = 5000; G.bombs = 3; G.xp = 0; }, breath = e => ({ k: 'breath', el: e.breathType, dmg: e.breath, tiles: cone(e, G, 6, .5) });
      G.tools = { lantern: true, bombs: true, hook: true };
      fresh(); let e = foe('reddragon', 4, 0); beginFight(false, e); e.plan = breath(e); useTool('bombs', e, e); await settled(); ok('chokes on a bomb', e.hp <= e.maxHp - 9 && e.stunnedT === 1 && !e.plan && knows('choke')); let hp = G.hp; endTurn(); await settled(); ok('and loses its turn', G.hp === hp);
      fresh(); e = foe('greendragon', 4, 0); beginFight(false, e); e.plan = breath(e); endTurn(); await settled(); ok('throat bare after breath', e.throat && advantageOn(e, false)); hp = e.hp; damageEnemy(e, 100, 'physical'); ok('half again', hp - e.hp === 150);
      fresh(); e = foe('blackdragon', 3, 0); e.maxHp = e.hp = 400; beginFight(false, e); damageEnemy(e, 210, 'physical'); ok('takes wing at half', e.aloft === 2); G.x = e.x - 1; const I = intentAt(e.x, e.y, e); ok('swords cannot reach', I && !I.ok);
      endTurn(); await settled(); ok('second turn in the air', e.aloft === 1 && e.plan && e.plan.k === 'dive'); endTurn(); await settled(); ok('lands', !e.aloft); hp = e.hp; damageEnemy(e, 5, 'physical'); ok('flies only once', !e.aloft);
      fresh(); e = foe('bluedragon', 4, 0); beginFight(false, e); damageEnemy(e, 210, 'physical'); hp = e.hp; useTool('hook', e, e); await settled(); ok('hook brings it down', !e.aloft && e.stunnedT === 1 && e.hp < hp);
      fresh(); e = foe('bluedragon', 4, 0); SURF[K(e.x, e.y)] = { k: 'water' }; beginFight(false, e); e.plan = breath(e); hp = e.hp; endTurn(); await settled(); ok('blue dragon in water', e.hp < hp);
      fresh(); e = foe('reddragon', 4, 0); SURF[K(e.x, e.y)] = { k: 'water' }; e.aware = true; let any = false; for (let i = 0; i < 60; i++) { planFor(e); any = any || e.plan.k === 'breath'; } ok('red dragon in water', !any);
      fresh(); e = foe('vampire', 1, 0); beginFight(false, e); useTool('lantern', e, e); await settled(); hp = e.hp; ok('lit', e.lit === 3); endTurn(); await settled(); ok('burns, does not heal', e.hp < hp); return done();
    });
  },
  async 'a fight survives closing the tab'({ open }) {
    const p = await arena(open, 0);
    await p.evaluate(() => { const { foe } = kit(); beginFight(false, foe('ogre', 2, 0)); ENEMIES[0].plan = { k: 'smash', dmg: '3d8+6', tiles: [K(G.x, G.y)] }; FIGHT.move = 2; SURF[K(G.x + 1, G.y)] = { k: 'oil' }; saveGame(); });
    await p.reload(); await p.waitForTimeout(400); await p.evaluate(() => document.getElementById('btn-continue').click()); await p.waitForTimeout(300);
    assert.deepStrictEqual(await p.evaluate(() => [FIGHT.move, VIEW.tele.size, surfAt(G.x + 1, G.y)]), [2, 1, 'oil']);
  },
  async 'on a phone the first tap previews, the second strikes'({ open }) {
    const p = await arena(open, 0, { ...devices['iPhone 13'], defaultBrowserType: undefined });
    const at = await p.evaluate(() => { const { foe } = kit(); const e = foe('ogre', 3, 0); beginFight(false, e); camX = tCamX; camY = tCamY; return [((e.x + .5) * TS - camX) * ZOOM, ((e.y + .5) * TS - camY) * ZOOM]; });
    await p.touchscreen.tap(...at); await p.waitForTimeout(400);
    assert.deepStrictEqual(await p.evaluate(() => [FIGHT.action, FIGHT.move, /to hit/.test(document.getElementById('forecast').innerText)]), [true, 5, true]);
    const now = await p.evaluate(() => { const e = ENEMIES[0]; return [((e.x + .5) * TS - camX) * ZOOM, ((e.y + .5) * TS - camY) * ZOOM]; });
    await p.touchscreen.tap(...now); await p.waitForFunction(() => !FIGHT || !FIGHT.action, null, { timeout: 15000 });
    await p.waitForTimeout(700); assert.strictEqual(await p.evaluate(() => document.getElementById('forecast').style.display), 'none', 'the odds stay up after the strike');
    const w = await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth]); assert(w[0] <= w[1], 'page is wider than the screen');
  },
  async 'thumb stick: hold to walk, slide to turn, lift to stop'({ open }) {
    const { p, down, move, up, hero, rest } = await thumb(open), shown = () => p.evaluate(() => getComputedStyle(document.getElementById('m-stick')).display !== 'none');
    assert.strictEqual(await shown(), false); await down(200, 300); await move(204, 303); await rest(200);
    assert.deepStrictEqual(await hero(), [24, 16], 'a tiny wobble is not a push'); assert.strictEqual(await shown(), false);
    await move(250, 300); await p.waitForFunction(() => G.x >= 27); assert.strictEqual(await shown(), true); assert.strictEqual((await hero())[1], 16);
    await move(248, 345); await rest(60); const [, y0] = await hero(); assert.strictEqual(y0, 16, 'a near-diagonal keeps its heading');
    await move(215, 380); await p.waitForFunction(() => G.y >= 18);
    await up(); await rest(250); const at = await hero(); await rest(400); assert.deepStrictEqual(await hero(), at, 'lifting stops, and is not also a tap'); assert.strictEqual(await shown(), false);
    await Promise.all([down(200, 300), move(150, 300), up()]); await rest(400); assert.deepStrictEqual(await hero(), [at[0] - 1, at[1]], 'a flick is one step');
  },
  async 'thumb stick: things are used once per push'({ open }) {
    const { p, down, move, up, rest } = await thumb(open);
    await p.evaluate(() => { window.uses = 0; interactDecor = () => { uses++; }; DECOR = [{ x: G.x + 2, y: G.y, type: 'chest', interact: 'open', solid: true }]; });
    await down(200, 300); await move(250, 300); await rest(1000); assert.deepStrictEqual(await p.evaluate(() => [G.x, uses]), [25, 1]);
    await move(202, 300); await move(250, 300); await rest(400); assert.strictEqual(await p.evaluate(() => uses), 2, 'back to the middle and out again is a new push'); await up();
  },
  async 'thumb stick: opens doors, but knocks on a locked one once'({ open }) {
    const { p, down, move, up, rest } = await thumb(open);
    await p.evaluate(() => { window.said = []; const m = msg; msg = (t, k) => { said.push(t); m(t, k); }; DOORS = [{ x: G.x + 1, y: G.y, open: false }, { x: G.x + 3, y: G.y, open: false, pz: 'treasure', locked: true }]; delete G.inv['Small Key']; });
    await down(200, 300); await move(250, 300); await rest(1500); await up();
    assert.deepStrictEqual(await p.evaluate(() => [G.x, said.filter(t => /^Locked/.test(t)).length]), [26, 1]);
  },
  async 'thumb stick: stops for foes, wounds, talk and panels'({ open }) {
    const { p, down, move, up, hero, rest } = await thumb(open);
    const halts = async (why, cause) => {
      await p.evaluate(() => { while (DLG) endDialogue(); closeGeneric(); ENEMIES = []; FIGHT = null; busy = TURN_PENDING = false; G.x = 17; G.y = 16; G.hp = 500; VIS = computeFOV(G.x, G.y); });
      await down(200, 300); await move(250, 300); await p.waitForFunction(() => G.x >= 19); await p.evaluate(cause); await rest(150);
      const at = await hero(); await rest(400); assert.deepStrictEqual(await hero(), at, why); assert(at[0] < 28, why + ': walked too far'); await up(); await rest(50);
    };
    await halts('a foe', () => { spawnMonster('orc', 22, 12); const e = ENEMIES.at(-1); e.asleep = true; e.aware = false; });
    await halts('a wound', () => { G.hp -= 5; });
    await halts('a panel', async () => { while (busy) await new Promise(r => setTimeout(r, 1)); openInventory(); if (!overlayOpen()) throw new Error('no panel'); });
    await halts('talk', () => startDialogue([['Ghost', '👻', 'Halt!']]));
    await halts('a fight', () => { spawnMonster('ogre', 32, 11); beginFight(false, ENEMIES[0]); });
    await p.evaluate(() => { FIGHT.move = 5; busy = false; }); const at = await hero(); await down(200, 300); await move(250, 300); await rest(300);
    assert.deepStrictEqual(await hero(), at, 'no stick in a fight'); await up();
  },
  async 'thumb stick: a hint until it is first used, and no keypad'({ open }) {
    const { p, down, move, up, rest } = await thumb(open), hint = () => p.evaluate(() => document.getElementById('stick-hint').classList.contains('on'));
    assert.strictEqual(await p.evaluate(() => document.getElementById('m-dpad')), null); await rest(100); assert.strictEqual(await hint(), true);
    await down(200, 300); await move(250, 300); await rest(150); await up(); assert.strictEqual(await hint(), false); assert.strictEqual(await p.evaluate(() => optsLoad().stick), true);
  },
  async 'no cheap ways out'({ open }) {
    const p = await arena(open, 0);
    return p.evaluate(async () => {
      const { ok, done, settled, foe } = kit(); G.regenItem = 1; G.hp = 100; for (let i = 0; i < 8; i++) { waitTurn(); await settled(); } const h0 = G.hp; for (let i = 0; i < 8; i++) { waitTurn(); await settled(); } ok('waiting does not heal', G.hp === h0 && h0 <= 101);
      const e = foe('ogre', 3, 0); beginFight(false, e); const h = G.hp; e.asleep = true; e.sleepTurns = 9; e.plan = null; endTurn(); await settled(); ok('a fight does', G.hp === h + 1);
      MAP[G.y + 1][G.x] = T.STAIR; tryMove(0, 1); await settled(); ok('no stairs in a fight', !overlayOpen() && FIGHT); ENEMIES = []; endFight(); stairPrompt(); const go = () => document.querySelector('#generic-panel [data-st="go"]'); ok('open when quiet', overlayOpen() && go().getAttribute('aria-disabled') !== 'true'); closeGeneric(); busy = false;
      const g = foe('reddragon', 8, 5); g.guardian = true; g.aware = false; stairPrompt(); const was = G.floor; go().click(); ok('guardian holds the stairs', go() && go().getAttribute('aria-disabled') === 'true' && G.floor === was && overlayOpen()); closeGeneric(); busy = false; ENEMIES = []; stairPrompt(); ok('until it falls', go().getAttribute('aria-disabled') !== 'true'); return done();
    });
  },
  async 'archers keep their bows'({ open }) {
    const p = await arena(open, 3); assert.deepStrictEqual(await p.evaluate(() => { const r = [isUpgrade('Greataxe +1'), isUpgrade('Longbow +1')]; G.cls = CLASS_BY_ID.fighter; G.weapon = { ...G.cls.weapon }; return [...r, isUpgrade('Longbow +1'), isUpgrade('Greataxe +1')]; }), [false, true, false, true]);
  },
  async 'gear is compared with what you wear, and the bag shows an upgrade'({ open }) {
    for (const opt of [{}, { ...devices['iPhone 13'], defaultBrowserType: undefined }]) {
      const p = await arena(open, 0, opt); assert.deepStrictEqual(await p.evaluate(async () => {
        const bad = [], ok = (n, v) => { if (!v) bad.push(n); }, { settled } = kit(), P = document.getElementById('generic-panel'), bag = () => document.querySelector(MOBILE ? '#hud-acts [data-g="Items"]' : '#hud-acts [aria-label^="Pack"]'), lit = () => !!bag().querySelector('.bag-up') && /upgrade/.test(bag().getAttribute('aria-label') || '');
        for (const s of Object.keys(G.equip)) if (s !== 'weapon' && G.equip[s]) unequipSlot(s); closeGeneric(); G.inv = { 'Health Potion': 1 }; updateSidebar(); ok('lit for nothing', !lit());
        dropItem(G.x + 1, G.y, 'Iron Helm'); tryMove(1, 0); await settled(); ok('picked up, not lit', G.inv['Iron Helm'] === 1 && lit());
        if (MOBILE) { pressGroup('Items'); const t = [...document.querySelectorAll('#hud-tray .tr')].filter(e => e.querySelector('.bag-up')); ok('the tray points at the pack', t.length === 1 && /Pack/.test(t[0].textContent)); closeTray(); }
        else { const many = Object.keys(ITEMS).filter(k => /throw|scroll/.test(ITEMS[k].use)); many.forEach(k => G.inv[k] = 1); G.bar = { pack: false }; updateSidebar(); ok('still on a full bar, and lit', document.querySelector('#hud-acts .more') && lit()); many.forEach(k => delete G.inv[k]); G.bar = {}; updateSidebar(); }
        openInventory(); P.querySelector('[data-item="Iron Helm"]').click(); ok('compared with nothing', !P.querySelector('.pk-vs')); P.querySelector('#pk-do').click(); P.querySelector('[data-slot="helm"]').click(); ok('worn gear beside itself', !P.querySelector('.pk-vs') && /take it off/.test(P.textContent)); closeGeneric(); ok('worn, still lit', !lit());
        const better = makeVariant('Iron Helm', 'legendary'); G.inv[better] = 1; updateSidebar(); ok('better helm', lit()); openInventory();
        [...P.querySelectorAll('.pk-item')].find(e => e.dataset.item === better).click(); const side = [...P.querySelectorAll('.pk-vs .pk-side')].map(e => e.textContent);
        ok('both sides: ' + side, side.length === 2 && side[0].includes('Iron Helm') && side[0].includes(ITEMS['Iron Helm'].desc) && side[1].includes(better) && side[1].includes(ITEMS[better].desc)); ok('better in green', P.querySelector('.pk-diff .up'));
        P.querySelector('#pk-do').click(); [...P.querySelectorAll('.pk-item')].find(e => e.dataset.item === 'Iron Helm').click(); ok('worse in red', P.querySelector('.pk-diff .down')); closeGeneric(); ok('nothing better left', !lit());
        G.inv = { Greataxe: 1 }; openInventory(); P.querySelector('[data-item="Greataxe"]').click(); ok('the weapon in hand', P.querySelector('.pk-side').textContent.includes(G.weapon.name) && !/undefined/.test(P.textContent)); return bad;
      }), []);
    }
  },
  async 'rarer gear always beats the same thing plainer'({ open }) {
    const p = await open('v2.html');
    assert.deepStrictEqual(await p.evaluate(() => Object.keys(ITEMS).filter(k => ITEMS[k].slot).filter(b => {
      const [c, r, l] = ['common', 'rare', 'legendary'].map(x => gearScore(makeVariant(b, x))); return !(c < r && r < l);
    })), []);
  },
  async 'gear says what it gives'({ open }) {
    const p = await open('v2.html');
    return p.evaluate(() => {
      const bad = []; let n = 0; for (const b of Object.keys(ITEMS).filter(k => ITEMS[k].slot)) for (const r of ['rare', 'legendary']) { let k = makeVariant(b, r); for (let i = 0; i < 4 && k; i++, k = upgradedName(k)) { n++; const t = ITEMS[k], d = t.desc, want = [t.ac && `+${t.ac} AC`.toLowerCase(), t.maxhp && `+${t.maxhp} max hp`, t.atk && `+${t.atk} to hit`, t.dodge && `+${Math.round(t.dodge * 100)}% dodge`, t.save && `+${t.save} to all`, t.regen && `regenerate ${t.regen}`, t.bonus && `+${t.bonus}`].filter(Boolean); if (want.some(w => !d.toLowerCase().includes(w)) || /undefined|\[/.test(d)) bad.push(k + ': ' + d); } }
      if (bad.length) throw new Error(bad.slice(0, 4).join(' | ')); return n + ' pieces';
    });
  },
  async 'on a phone every option is on screen, with its name'({ open }) {
    const p = await arena(open, 4, { ...devices['iPhone 13'], defaultBrowserType: undefined });
    await p.evaluate(() => { const { foe } = kit(); G.level = 14; G.classLevels = { wizard: 14 }; recalcFeats(); G.slots = G.maxSlots = 13; G.tools = { lantern: true, bombs: true, hook: true }; Object.keys(ITEMS).filter(k => /throw|scroll/.test(ITEMS[k].use)).forEach(k => G.inv[k] = 1); beginFight(false, foe('ogre', 4, 0)); updateSidebar(); });
    const found = []; for (const g of ['Spells', 'Skills', 'Items']) {
      await p.click(`[data-g="${g}"]`); await p.waitForTimeout(80);
      found.push(...await p.evaluate(() => { const T = document.getElementById('hud-tray'), R = T.getBoundingClientRect(); if (R.left < 0 || R.right > innerWidth || R.top < 0) throw new Error('tray off screen'); return [...T.querySelectorAll('.tr')].map(b => { b.scrollIntoView({ block: 'nearest' }); const r = b.getBoundingClientRect(); if (r.height < 44 || r.right > R.right - 4 || r.bottom > innerHeight) throw new Error('bad button ' + b.textContent); return b.querySelector('.tn').textContent; }); }));
    }
    const all = await p.evaluate(() => SLOTS.filter(s => s.group !== 'Attack').map(s => s.name)); assert.deepStrictEqual([...found].sort(), [...all].sort());
    await p.click('[data-g="Skills"]'); await p.locator('.tr', { hasText: 'Hookshot' }).click(); assert.deepStrictEqual(await p.evaluate(() => [AIM.name, TRAY]), ['hook', null]);
    await p.click('[data-g="Items"]'); await p.touchscreen.tap(195, 120); await p.waitForTimeout(150); assert.deepStrictEqual(await p.evaluate(() => [TRAY, FIGHT.move, FIGHT.action]), [null, 5, true]); return all.length + ' options';
  },
  async 'on an iPhone home screen, nothing hides under the clock or the home bar'({ open }) {
    const p = await arena(open, 4, { ...devices['iPhone 13'], viewport: { width: 390, height: 844 }, defaultBrowserType: undefined });
    await p.evaluate(() => { const { foe } = kit(); beginFight(false, foe('ogre', 1, 4)); updateSidebar(); document.getElementById('msg-log').innerHTML = '<div class="msg">A line to read.</div>'; });
    const look = (top, foot) => p.evaluate(([top, foot]) => {
      // a desktop browser has no clock or home bar over the page, so say how tall the phone's are
      document.documentElement.style.setProperty('--sat', top + 'px'); document.documentElement.style.setProperty('--sab', foot + 'px');
      const $ = id => document.getElementById(id), at = id => $(id).getBoundingClientRect(), bad = [], ok = (n, v) => { if (!v) bad.push(n); }, end = innerHeight - foot;
      for (const id of ['floor-banner', 'minimap', 'msg-log']) ok(id + ' under the clock', at(id).top >= top + 8);
      for (const id of ['hud-acts', 'btn-end']) ok(id + ' under the home bar', at(id).bottom <= end);
      const wait = at('btn-end'), first = document.querySelector('#hud-acts .grp').getBoundingClientRect(); ok('the buttons differ in height', Math.abs(wait.top - first.top) <= 1 && Math.abs(wait.bottom - first.bottom) <= 1); ok('the buttons start off the portrait', Math.abs(first.left - (at('hud-face').left - 4)) <= 1); // its ring is 4px
      const [high, low] = clearView(); ok('notes under the clock', high >= at('floor-banner').bottom); ok('notes behind the bar', low <= at('hud-life').top);
      $('dlg-box').style.display = 'flex'; ok('talk covers the bar', at('dlg-box').bottom <= at('hud-life').top); $('dlg-box').style.display = 'none';
      openInventory(); const r = at('generic-panel'); ok('pack off screen: ' + [r.top, r.bottom], r.top >= top && r.bottom <= end); closeGeneric();
      return bad;
    }, [top, foot]);
    assert.deepStrictEqual(await look(59, 34), []); assert.deepStrictEqual(await look(0, 0), []);
  },
  async 'the pack fits one screen, and a tap only shows a thing'({ open }) {
    for (const [width, height] of [[440, 956], [375, 667], [375, 553], [956, 440], [667, 375], [1280, 800]]) {
      const p = await arena(open, 0, { ...devices['iPhone 13'], viewport: { width, height }, defaultBrowserType: undefined });
      const bad = await p.evaluate(async () => {
        const { foe } = kit(), bad = [], say = (n, v) => { if (!v) bad.push(n); }, P = document.getElementById('generic-panel'), q = s => P.querySelector(s), at = e => e.getBoundingClientRect(), tap = s => q(s).click();
        const whole = async n => { await null; await null; // names become icons before the screen is drawn
          // nothing but the list may scroll, and Close is always there to press
          say(n + ': the panel scrolls', P.scrollHeight <= P.clientHeight + 1 && P.scrollWidth <= P.clientWidth + 1); const c = at(q('#inv-close')); say(n + ': Close is out of reach', c.top > 0 && c.bottom <= innerHeight && c.height >= 44);
          for (const e of P.querySelectorAll('button')) { const r = at(e); if (r.width < 44 || r.height < 44) say(n + ': too small to tap, ' + e.className, false); }
          const i = q('.pk-info'), a = q('.pk-acts'); say(n + ': words under the buttons', i.scrollHeight <= i.clientHeight + 1 && (at(i).bottom <= at(a).top + 1 || i.lastElementChild.getBoundingClientRect().bottom <= at(a).top + 1));
        };
        G.inv = {}; openInventory(); await whole('empty'); closeGeneric();
        G.inv = { 'Health Potion': 2, 'Iron Helm': 1, 'Leather Boots': 1 }; G.hp = 5; openInventory(); await whole('a few'); say('a few things scroll', q('.pk-list').scrollHeight <= q('.pk-list').clientHeight + 1);
        tap('[data-item="Iron Helm"]'); say('a tap put it on', !G.equip.helm); await whole('picked'); tap('#pk-do'); say('Equip', G.equip.helm === 'Iron Helm' && overlayOpen()); tap('[data-slot="helm"]'); say('a tap took it off', G.equip.helm === 'Iron Helm'); tap('#pk-do'); say('Take off', !G.equip.helm);
        tap('[data-tab="supplies"]'); tap('[data-item="Health Potion"]'); say('a tap drank it', G.inv['Health Potion'] === 2 && overlayOpen()); tap('#pk-do'); say('Drink', G.inv['Health Potion'] === 1 && G.hp > 5 && !overlayOpen()); await kit().settled();
        for (const b of Object.keys(ITEMS)) { G.inv[b] = 2; if (ITEMS[b].slot) for (const r of ['rare', 'legendary']) { let n = makeVariant(b, r); G.inv[n] = 1; for (let i = 0; i < 3; i++) { n = upgradedName(n) || n; G.inv[n] = 1; } } }
        for (const s of ['shield', 'armor', 'helm', 'cloak', 'boots', 'ring', 'amulet']) equipItem(Object.keys(G.inv).filter(n => ITEMS[n].slot === s).sort((a, b) => b.length - a.length)[0]);
        openInventory(); await whole('full'); const L = () => q('.pk-list'); L().scrollTop = 200; const was = L().scrollTop, it = [...P.querySelectorAll('.pk-item')].find(e => at(e).top > at(L()).top && at(e).bottom < at(L()).bottom) || q('.pk-item'); it.click(); const now = L().scrollTop; tap('#pk-do'); say('the list jumped from ' + now + ' to ' + L().scrollTop, was > 0 && Math.abs(L().scrollTop - now) < 90);
        const longest = packItems('gear').sort((a, b) => b.length - a.length)[0]; [...P.querySelectorAll('.pk-item')].find(e => e.dataset.item === longest).click(); await whole('the longest name'); closeGeneric();
        busy = false; beginFight(false, foe('ogre', 1, 3)); FIGHT.bonus = false; openInventory(); tap('[data-item="Health Potion"]'); say('drank with no bonus action', q('#pk-do').disabled); closeGeneric(); FIGHT.bonus = true; openInventory(); tap('[data-item="Health Potion"]'); tap('#pk-do'); say('the bonus action is still there', !FIGHT || !FIGHT.bonus);
        return bad;
      });
      assert.deepStrictEqual(bad, [], width + ' by ' + height);
    }
  },
  async 'merchant, sheet and hall fit one screen, and gold waits for the button'({ open }) {
    for (const [width, height] of [[440, 956], [375, 667], [375, 553], [956, 440], [667, 375], [1280, 800]]) {
      const p = await arena(open, 0, { ...devices['iPhone 13'], viewport: { width, height }, defaultBrowserType: undefined });
      const bad = await p.evaluate(async () => {
        const bad = [], say = (n, v) => { if (!v) bad.push(n); }, P = document.getElementById('generic-panel'), q = s => P.querySelector(s), at = e => e.getBoundingClientRect(), tap = s => q(s).click();
        const whole = (n, out) => { say(n + ': the panel scrolls', P.scrollHeight <= P.clientHeight + 1 && P.scrollWidth <= P.clientWidth + 1); const c = at(q(out)); say(n + ': the way out is out of reach', c.top > 0 && c.bottom <= innerHeight && c.height >= 44); say(n + ': more than one thing scrolls', [...P.querySelectorAll('*')].filter(e => e.scrollHeight > e.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(e).overflowY)).length < 2);
          for (const b of P.querySelectorAll('button')) if (b.style.visibility !== 'hidden') { const r = at(b); if (r.width < 44 || r.height < 44 || (b.matches('.btn') && b.scrollWidth > b.clientWidth + 1)) say(n + ': too small, ' + b.className + ' ' + b.textContent, false); } };
        G.metMerchant = true; G.floor = 4; G.gold = 5000; G.hp = 400; G.inv = { 'Health Potion': 3, 'Iron Helm': 1 }; for (const n of Object.keys(ITEMS)) if (ITEMS[n].slot) G.inv[makeVariant(n, 'rare')] = 1; equipItem('Iron Helm');
        let left = 0; showShop(() => left++); const kinds = Object.keys(ITEMS).length;
        for (const t of ['buy', 'smith', 'sell']) { if (t !== 'buy') tap(`[data-tab="${t}"]`); whole(t, '#shop-leave'); const was = JSON.stringify([G.gold, G.inv, G.equip, G.hp]); for (let i = 0; i < P.querySelectorAll('.pk-item').length; i++) { P.querySelectorAll('.pk-item')[i].click(); whole(t + ' ' + i, '#shop-leave'); const a = at(q('.pk-acts')), w = [...q('.pk-info').children].at(-1).getBoundingClientRect(); say(t + ' ' + i + ': words under the buttons', w.bottom <= a.top + 1 || w.right <= a.left); } say(t + ': looking cost something', JSON.stringify([G.gold, G.inv, G.equip, G.hp]) === was && Object.keys(ITEMS).length === kinds); }
        tap('[data-sell="Health Potion"]'); tap('#pk-do'); say('sold', G.inv['Health Potion'] === 2 && G.gold === 5000 + sellPrice('Health Potion')); tap('[data-tab="smith"]'); tap('[data-smith="helm"]'); let g = G.gold; tap('#pk-do'); tap('#pk-do'); say('a double tap paid twice', G.equip.helm === 'Iron Helm +1' && G.gold === g - smithCost(0)); tap('#shop-leave'); say('a double tap walked out', overlayOpen());
        tap('[data-tab="buy"]'); tap('[data-buy="__rest"]'); g = G.gold; tap('#pk-do'); say('rested', G.hp === G.maxHp && G.gold === g - restCost()); SHOP.dealt = 0; G.gold = 0; tap('[data-tab="sell"]'); tap('[data-tab="buy"]'); tap('[data-buy="1"]'); say('sold on credit', q('#pk-do').disabled); tap('#shop-leave'); say('left', left === 1 && !overlayOpen());
        busy = false; Object.assign(G, { name: 'Seraphina of the Long Hall', level: 17, classLevels: { fighter: 6, wizard: 6, cleric: 5 }, spells: Object.keys(SPELLS).slice(0, 12), maxSlots: 13, slots: 9, powers: ['Parry', 'Unbroken', 'Whirlwind'], path: { fighter: 'champion' }, ng: 2, curses: ['dark', 'famine'] }); recalcFeats(); openCharSheet(); whole('sheet', '#cs-close'); tap('#cs-pack'); say('to the pack', overlayOpen() && !!q('.pk-doll')); ENEMIES = []; const wt = waitTurn; let waits = 0; waitTurn = () => waits++; tap('#inv-close'); document.getElementById('btn-end').click(); say('a double tap on Close spent a turn', waits === 0); await new Promise(r => setTimeout(r, 400)); document.getElementById('btn-end').click(); say('Wait works again', waits === 1); waitTurn = wt;
        localStorage.setItem('dnd_runs', JSON.stringify(Array.from({ length: 12 }, (_, i) => ({ n: 'Seraphina of the Hall', race: 'Dragonborn', cls: 'Fighter 12/Cleric 5', lvl: 17, floor: 10, kills: 204, gold: 1310, result: i ? 'died' : 'won', cause: i ? 'a poisoned spike trap' : '', date: '2026-01-01' })))); openHall(); whole('heroes', '#hall-close'); say('ten runs', P.querySelectorAll('.run').length === 10); tap('[data-tab="deeds"]'); whole('deeds', '#hall-close'); tap('#hall-close'); say('closed', !overlayOpen());
        return bad;
      });
      assert.deepStrictEqual([...new Set(bad)], [], width + ' by ' + height);
    }
  },
  async 'the merchant waits at the start of the next floor, with the same wares'({ open }) {
    const p = await open('v2.html'); await newHero(p);
    const r = await p.evaluate(async () => {
      const { ok, done } = (() => { const bad = []; return { ok: (n, v) => { if (!v) bad.push(n); }, done: () => { if (bad.length) throw new Error([...new Set(bad)].join('; ')); } }; })();
      const him = () => DECOR.filter(d => d.interact === 'merchant'), quiet = () => { while (DLG) endDialogue(); closeGeneric(); busy = false; }, P = document.getElementById('generic-panel');
      const wares = () => [...P.querySelectorAll('[data-buy]:not([data-buy="__rest"])')].map(h => h.getAttribute('aria-label').replace(', upgrade', '')).join();
      quiet(); ok('nobody on floor 1', !him().length); G.metMerchant = true; G.gold = 5000; G.hp = G.maxHp = 500;
      const reach = () => { const seen = new Set([K(G.x, G.y)]), q = [[G.x, G.y]]; while (q.length) { const [x, y] = q.pop(); for (const [a, b] of N4) { const k = K(x + a, y + b); if (!seen.has(k) && MAP[y + b][x + a] !== T.WALL && !solidAt(x + a, y + b)) { seen.add(k); q.push([x + a, y + b]); } } } return seen; };
      // he is always there, close by, in sight, and never in the way
      let far = 0, n = 0; const t0 = performance.now();
      for (; n < 270 && performance.now() - t0 < 40000; n++) { const f = 2 + n % 9; PET = n % 3 ? null : { name: 'Ash', hp: 9, maxHp: 9, ac: 9, atk: 1, dmg: '1d4', x: 0, y: 0 }; loadFloor(f); quiet(); const [m] = him(); ok('one of him on floor ' + f + ': ' + him().length, him().length === 1); if (!m) continue;
        far = Math.max(far, mdist(m, G)); ok('in sight', VIS[m.y][m.x]); ok('not underfoot', mdist(m, G) > 1 && MAP[m.y][m.x] === T.FLOOR && !enemyAt(m.x, m.y) && !trapAt(m.x, m.y) && !doorClosedAt(m.x, m.y) && !ITEMS_ON.some(i => i.x === m.x && i.y === m.y) && DECOR.filter(d => d.x === m.x && d.y === m.y).length === 1);
        const w = reach(); DECOR = DECOR.filter(d => d !== m); const o = reach(); ok('he blocks the way on floor ' + f, o.size === w.size + 1); }
      ok('far off: ' + far, far <= 8); PET = null;
      // down the stairs, up to him, the same goods; and again; and after closing the tab
      loadFloor(4); quiet(); ENEMIES = []; nextFloor(); const first = wares(); P.querySelector('#shop-leave').click(); for (let i = 0; i < 100 && G.floor !== 5; i++) await new Promise(r => setTimeout(r, 20)); quiet(); ENEMIES = [];
      const visit = async () => { const [m] = him(), from = [G.x, G.y], hp = G.hp, t0 = performance.now(); let frames = 0; const tick = () => { frames++; if (!overlayOpen()) requestAnimationFrame(tick); }; requestAnimationFrame(tick); moveIntent(m, {}).go(); for (let i = 0; i < 200 && !overlayOpen(); i++) await new Promise(r => setTimeout(r, 20)); ok('walking up to him opens the shop ' + (overlayOpen() ? '' : JSON.stringify({ from, at: [G.x, G.y], him: [m.x, m.y], walk: WALK && WALK.path, busy, dlg: !!DLG, fight: !!FIGHT, hurt: hp - G.hp, left: strideLeft(G), frames, ms: Math.round(performance.now() - t0), kind: m.interact })), overlayOpen() && !!P.querySelector('#shop-leave')); return wares(); };
      ok('something to sell', first.length > 20); ok('the same wares', await visit() === first); ok('the way out says so: ' + P.querySelector('#shop-leave').textContent, !/floor/i.test(P.querySelector('#shop-leave').textContent));
      const g = G.gold; P.querySelector('[data-buy="0"]').click(); P.querySelector('#pk-do').click(); ok('he sells', G.gold < g); SHOP.dealt = 0; P.querySelector('#shop-leave').click(); ok('left, and still on floor 5', !overlayOpen() && !busy && G.floor === 5 && him().length === 1);
      ok('as often as you like', await visit() === first); SHOP.dealt = 0; P.querySelector('#shop-leave').click(); const paid = G.gold; loadGame(); quiet(); ok('kept what was bought', G.gold === paid); ok('and after coming back', await visit() === first); SHOP.dealt = 0; P.querySelector('#shop-leave').click();
      // a save from before he waited, and a hero who begins on floor 6, still find something to buy
      delete G.stock; ok('no wares kept', (await visit()).length > 20); SHOP.dealt = 0; P.querySelector('#shop-leave').click();
      const [m] = him(); spawnMonster('orc', m.x, m.y); const e = ENEMIES.at(-1); beginFight(false, e); interactDecor(m); ok('no trade in a fight', !overlayOpen()); FIGHT = null; ENEMIES = [];
      ITEMS_ON = []; PZ = []; DECOR = him(); stairPrompt(); ok('he is not a chest left unopened', /Floor cleared/.test(P.textContent)); quiet(); loadFloor(3); quiet(); done(); return `${n} floors, at most ${far} steps away`;
    }); await p.waitForTimeout(1500); return r; // long enough to be drawn, and for the floor to be painted ahead
  },
  async 'a click on the bar never reaches the map behind it'({ open }) {
    const p = await arena(open, 4); await p.evaluate(() => { window.leaks = 0; const h = handleClick; handleClick = (...a) => { leaks++; h(...a); }; const { foe } = kit(); beginFight(false, foe('ogre', 4, 0)); updateSidebar(); });
    const n = await p.locator('#hud-acts [data-i]').count(); for (let i = 0; i < Math.min(n, 5); i++) await p.locator('#hud-acts [data-i]').nth(i).click();
    assert.strictEqual(await p.evaluate(() => leaks), 0); await p.mouse.click(500, 300); assert.strictEqual(await p.evaluate(() => leaks), 1, 'the map still takes clicks');
  },
  async 'stillness is respected, and links have a preview'({ open }) {
    const p = await arena(open, 0, { reducedMotion: 'reduce' }); assert.deepStrictEqual(await p.evaluate(async () => { shake = 20; critFlash = 1; await new Promise(r => setTimeout(r, 200)); return [calm(), shake, critFlash]; }), [true, 0, 0]);
    assert.strictEqual(await p.evaluate(() => { OPTS.shake = true; return calm(); }), false);
    for (const f of ['index.html', 'v2.html']) { const h = fs.readFileSync(path.join(ROOT, f), 'utf8'); assert(/og:image" content="[^"]*share\.jpg/.test(h) && /og:description/.test(h), f); } assert(fs.statSync(path.join(ROOT, 'share.jpg')).size < 300000);
  },
  async 'trolls get up, and throw boulders'({ open }) {
    const p = await arena(open, 0);
    return p.evaluate(async () => {
      G.floor = 6; const { ok, done, settled, foe } = kit(), X = G.x, Y = G.y, fresh = (...a) => { closeGeneric(); ENEMIES = []; FIGHT = null; G.x = X; G.y = Y; G.hp = G.maxHp = 5000; const e = foe(...a); e.xp = 0; beginFight(false, e); return e; };
      let e = fresh('troll', 1, 0); damageEnemy(e, 999, 'physical'); ok('falls, not dead', !e.dead && e.downT === 2 && !canAct(e) && FIGHT); endTurn(); await settled(); ok('still down', e.downT === 1 && FIGHT); endTurn(); await settled(); ok('gets up', !e.downT && e.hp === 160 && !e.dead);
      damageEnemy(e, 999, 'physical'); ok('only once', e.dead);
      e = fresh('troll', 1, 0); damageEnemy(e, 999, 'physical'); damageEnemy(e, 1, 'physical'); ok('a blow finishes it', e.dead);
      e = fresh('troll', 1, 0); damageEnemy(e, 999, 'fire'); ok('fire keeps it down', e.dead);
      e = fresh('troll', 6, 0); const o = foe('ogre', 1, 0); o.aware = true; e.plan = { k: 'lift' }; o.stunnedT = 3; endTurn(); await settled(); ok('lifts', e.boulder && e.plan.k === 'hurl' && VIEW.tele.has(K(X, Y))); const h = o.hp, me = G.hp; G.x = X - 4; endTurn(); await settled(); ok('misses you, hits the ogre', G.hp === me && o.hp < h && !e.boulder); return done();
    });
  },
  async 'wraiths strike from the wall'({ open }) {
    const p = await arena(open, 0);
    return p.evaluate(async () => {
      G.floor = 6; const { ok, done, settled, foe } = kit(); G.hp = G.maxHp = 5000; G.y = 12; VIS = computeFOV(G.x, G.y); G.tools = { lantern: true };
      const start = async () => { closeGeneric(); ENEMIES = []; FIGHT = null; G.x = 24; G.y = 12; const e = foe('wraith', 3, 0); beginFight(false, e); const w = wallNear(e); if (!w) throw new Error('no wall'); e.plan = { k: 'seep', ...w }; endTurn(); await settled(); return e; };
      let e = await start(); ok('in the wall', e.walled && MAP[e.y][e.x] === T.WALL && e.plan.k === 'lunge' && VIEW.tele.has(K(G.x, G.y))); let h = e.hp; damageEnemy(e, 50, 'physical'); damageEnemy(e, 50, 'fire'); ok('nothing reaches it', e.hp === h); const I = intentAt(e.x, e.y, e); ok('and it says so', !I || (!I.ok && I.pct === undefined)); { const [lo, hi] = span(e.plan.dmg, e.bonusDmg); ok('the warning counts all of it', planTag(e)[1].includes(lo + '–' + hi)); }
      const safe = [...VIEW.reach.keys()].find(k => !VIEW.tele.has(k)); ok('somewhere to go', !!safe); [G.x, G.y] = XY(safe); h = G.hp; endTurn(); await settled(); ok('dodged', G.hp === h); ok('out and open', !e.walled && MAP[e.y][e.x] === T.FLOOR && advantageOn(e, true));
      e = await start(); useTool('lantern', e, e); await settled(); ok('lantern drives it out', !e.walled && e.lit && e.stunnedT === 1);
      e = await start(); endFight(); ok('never left in a wall', !e.walled && MAP[e.y][e.x] === T.FLOOR); return done();
    });
  },
  async 'vampires need their coffins'({ open }) {
    const p = await arena(open, 0);
    return p.evaluate(async () => {
      const { ok, done, settled, foe } = kit(); G.tools = { lantern: true };
      const start = (cx = 32) => { closeGeneric(); ENEMIES = []; FIGHT = null; G.x = 20; G.y = 16; G.hp = G.maxHp = 5000; G.xp = 0; DECOR = cx ? [{ x: cx, y: 16, type: 'coffin', ...PROPS.coffin, lair: true }] : []; const e = foe('vampire', 2, 0); beginFight(false, e); damageEnemy(e, 210, 'physical'); return e; }, turn = async () => { endTurn(); await settled(); };
      let e = start(); ok('mist at half', e.mist && e.plan.k === 'mist'); let h = e.hp; damageEnemy(e, 50, 'physical'); ok('blades pass through', e.hp === h); damageEnemy(e, 10, 'radiant'); ok('light does not', e.hp < h);
      for (let i = 0; i < 5 && e.mist; i++) await turn(); ok('mends', !e.mist && e.hp >= 300 && !DECOR.length); damageEnemy(e, 200, 'physical'); ok('once only', !e.mist);
      e = start(); interactDecor(DECOR[0]); await settled(); for (let i = 0; i < 5 && e.mist; i++) await turn(); ok('broken coffin', !e.mist && e.hp < 200);
      e = start(); G.x = 31; for (let i = 0; i < 5 && e.mist; i++) await turn(); ok('barred', !e.mist && e.hp < 200 && DECOR.length === 1);
      e = start(); useTool('lantern', e, e); await settled(); ok('lantern', !e.mist && e.stunnedT === 1); e = start(0); ok('no coffin, no mist', !e.mist); return done();
    });
  },
  async 'floors 6 to 9 are laid out as planned'({ open }) {
    const p = await open('v2.html'); await newHero(p);
    return p.evaluate(() => {
      window.requestAnimationFrame = () => 0; enterFloor = updateSidebar = saveGame = msg = sfx = flash = spawnParticle = flashBanner = startDialogue = () => {}; const bad = [], no = w => bad.length < 6 && bad.push(w); let n = 0, vamps = 0, homes = 0, xp = {}; const t0 = performance.now();
      while (performance.now() - t0 < 15000) for (const f of [6, 7, 8, 9]) {
        G.tools = {}; loadFloor(f); n++; const dr = ENEMIES.filter(isDrake); if (dr.length !== [0, 1, 1, 2][f - 6]) no(`floor ${f}: ${dr.length} dragons`); (xp[f] = xp[f] || []).push(ENEMIES.reduce((s, e) => s + (e.hoard || e.mini || e.goblinLoot ? 0 : e.xp), 0) / 1.2);
        const V = ENEMIES.filter(e => e.id === 'vampire' && ROOMS.some(r => e.x >= r.x && e.x < r.x + r.w && e.y >= r.y && e.y < r.y + r.h)).length; vamps += V; homes += DECOR.filter(d => d.lair).length; const h = ENEMIES.find(e => e.hoard); if ((f === 9) !== !!h) no('hoard'); if (h && (!h.asleep || ITEMS_ON.filter(i => i.hoard).length < 4)) no('poor hoard');
        SECRETS.forEach(s => MAP[s.y][s.x] = T.FLOOR); const all = DECOR; DECOR = all.filter(q => !/smash|open/.test(q.interact || '') || q.lair); const E = ENEMIES; ENEMIES = []; const D = flood(G, 500, { doors: true }); ENEMIES = E; DECOR = all; let st; MAP.forEach((r, y) => r.forEach((t, x) => { if (t === T.STAIR) st = [x, y]; })); if (!D.has(K(...st))) no('a coffin blocks the way'); for (const e of E) if (!e.mini && ROOMS.some(r => e.x >= r.x && e.x < r.x + r.w && e.y >= r.y && e.y < r.y + r.h) && !N4.some(([a, b]) => D.has(K(e.x + a, e.y + b)))) no(e.name + ' cut off');
      }
      if (homes < vamps * .9) no(`${homes} coffins for ${vamps}`); if (bad.length) throw new Error(bad.join('; ')); return `${n} floors, ${homes}/${vamps} coffins, xp ` + Object.values(xp).map(a => Math.round(a.reduce((s, v) => s + v) / a.length)).join(' ');
    });
  },
  async 'six potions, and a hoard with an owner'({ open }) {
    const p = await arena(open, 0);
    return p.evaluate(async () => {
      const { ok, done, settled, foe } = kit(); G.inv = { 'Health Potion': 4, 'Greater Potion': 1 }; const a = { x: G.x, y: G.y, name: 'Greater Potion' }, b = { x: G.x, y: G.y, name: 'Health Potion' }; ITEMS_ON = [a, b]; pickup(a); pickup(b); ok('sixth yes, seventh no', potions() === 6 && ITEMS_ON.length === 1); ok('auto-explore leaves it', !tempting(b)); G.gold = 9999; give('Greater Potion'); ok('gift at your feet', potions() === 6 && ITEMS_ON.length === 2);
      G.inv['Health Potion'] = 9; pickup(b); ok('old packs keep theirs', potions() === 11); ITEMS_ON = [];
      const e = foe('reddragon', 5, 0); e.hoard = e.asleep = true; e.aware = false; e.sleepTurns = 1e9; const g = { x: G.x + 1, y: G.y, name: '__gold', amt: 5, hoard: true }; ITEMS_ON.push(g); for (let i = 0; i < 4; i++) { waitTurn(); await settled(); } ok('lets you be', e.asleep && !FIGHT); tryMove(1, 0); await settled(); ok('until you touch it', !e.asleep && FIGHT); return done();
    });
  },
  async 'levels bring a path, powers and a finisher'({ open }) {
    const p = await arena(open, 4);
    return p.evaluate(async () => {
      const { ok, done } = kit(), pause = ms => new Promise(r => setTimeout(r, ms)), q = s => document.querySelector('#generic-panel ' + s), seen = [];
      G.xp = lvlXP(15); checkLevelUp();
      for (let i = 0; i < 200 && G.level < 16 || overlayOpen(); i++) { await pause(40); if (!overlayOpen()) continue; if (q('[data-path]')) { seen.push('path ' + G.level); ok('two paths', document.querySelectorAll('[data-path]').length === 2); q('[data-path="evoker"]').click(); } else if (q('[data-power]')) { seen.push('power ' + G.level + ' of ' + document.querySelectorAll('[data-power]').length); q('[data-power]').click(); } else if (q('[data-asi]')) q('[data-asi]:not(.disabled)').click(); else if (q('[data-pick="wizard"]')) { ok('others put away', document.getElementById('lv-list').hidden); q('[data-pick="wizard"]').click(); } }
      ok(seen.join(), seen.join() === 'path 3,power 6 of 5,power 10 of 4,power 13 of 3'); ok('finisher', capped('evoker') && spellCost('Fireball') === 2 && reachOf(SPELLS.Fireball) === 3 && G.powers.length === 3);
      G.classLevels = { fighter: 5 }; G.cls = CLASS_BY_ID.fighter; G.spells = null; applyClassLevel('wizard'); ok('no fireball for a dabbler', G.spells.includes('Fire Bolt') && !G.spells.includes('Fireball')); applyClassLevel('wizard'); applyClassLevel('wizard'); ok('three levels earn it', G.spells.includes('Fireball')); return done();
    });
  },
  async 'every power works'({ open }) {
    const p = await arena(open, 0), errs = []; p.on('pageerror', e => errs.push(e.message));
    const n = await p.evaluate(async () => {
      const { ok, done, settled, foe } = kit(), X = G.x, Y = G.y; let n = 0; const hit = q => { q.ac = -50; q.save = { dex: -50, con: -50 }; };
      { const r0 = rnd; rnd = n => n === 20 ? 10 : r0(n); } // no luck in here
      const base = (cls, o = {}) => { closeGeneric(); while (DLG) endDialogue(); FIGHT && endFight(); ENEMIES = []; DECOR = []; TRAPS = []; SURF = {}; PET = null; busy = TURN_PENDING = false; AIM = null; G.cls = CLASS_BY_ID[cls]; Object.assign(G, { x: X, y: Y, hp: 900, maxHp: 900, tempHP: 0, level: 13, classLevels: { [cls]: 13 }, path: {}, powers: [], used: {}, fx: {}, turnT: {}, slots: 13, maxSlots: 13, spells: G.cls.spells ? [...G.cls.spells] : null, sAbil: G.cls.sAbil || G.cls.prim, raging: false, hidden: false, lifeWard: false, weapon: { ...G.cls.weapon }, inv: { "Alchemist's Fire": 5 }, xp: 0, unbroken: '', stunnedT: 0, braced: false }, o); recalcFeats(); VIS = computeFOV(X, Y); };
      const mk = (dx = 1, dy = 0, id = 'ogre') => { const e = foe(id, dx, dy); hit(e); e.xp = 0; e.hp = e.maxHp = 4000; return e; }, go = e => beginFight(false, e), cast = async (nm, t) => { castSpell(nm, t); for (let i = 0; i < 50 && busy; i++) await settled(); }, bump = async () => { const was = ENEMIES[0].hp; for (let i = 0; i < 6 && ENEMIES[0] && ENEMIES[0].hp === was && (!i || FIGHT.action || (FIGHT.action = true)); i++) { tryMove(1, 0); await settled(); await settled(); } }, pass = async () => { endTurn(); await settled(); }; let e, o, h;
      for (const c in POWERS) for (const nm in POWERS[c]) { n++; const i = powerInfo(c, nm); if (!i.desc || i.desc.length < 20) ok('says little: ' + nm, false); if (iconURL(i.icon.replace(/️/g, '')) === null) ok('no icon: ' + nm, false); if (i.used) { base(c, { powers: [nm], raging: false }); e = mk(); o = mk(3, 1); go(e); const S = SPELLS[nm], b4 = JSON.stringify([e.hp, o.hp, G.x, G.fx, TRAPS.length, e.stunnedT, G.lifeWard, G.hidden, G.hp]); if (nm === 'Cleansing Light') G.hp = 100; await cast(nm, S.self ? null : S.tile === 'open' ? { x: X, y: Y + 3 } : e); ok(nm + ' does something', b4 !== JSON.stringify([e.hp, o.hp, G.x + G.y - Y, G.fx, TRAPS.length, e.stunnedT, G.lifeWard, G.hidden, G.hp])); ok(nm + ' is paid for', (S.bonus ? !FIGHT.bonus : !FIGHT.action || nm === 'Haste') && (S.limit ? usesLeft(nm) === S.limit - 1 : G.slots === 13 - S.cost)); { const t = document.createElement('i'); t.textContent = i.icon; iconize(t); ok('stray letters: ' + nm, !t.textContent.trim()); } if (SLOTS.length) ok(nm + ' on the bar', slots().some(s => s.name === nm)); } }
      base('wizard', { powers: ['Frost Nova'] }); e = mk(2); go(e); await cast('Frost Nova'); ok('nova holds', foeSpeed(e) === 0); await pass(); ok('and it stays put', e.x === X + 2);
      base('wizard', { powers: ['Haste'] }); e = mk(3); go(e); await cast('Haste'); ok('haste at once', FIGHT.action); await cast('Fire Bolt', e); ok('then done', !FIGHT.action); await pass(); await cast('Fire Bolt', e); ok('two a turn', FIGHT.action);
      base('wizard', { path: { wizard: 'abjurer' } }); e = mk(3); go(e); await cast('Magic Missile', e); ok('abjurer shield', G.tempHP === 17);
      base('wizard', { path: { wizard: 'evoker' }, powers: ['Wall of Fire'] }); e = mk(5); go(e); { const near = n => { setAim({ kind: 'spell', name: n }); const c = coverOf(intentAt(e.x, e.y, e)).length; AIM = null; return c; }; ok('previews show it all', near('Fireball') === 49 && near('Wall of Fire') === 5); await cast('Wall of Fire', e); ok('as drawn', Object.values(SURF).filter(s => s.k === 'fire').length === 5); } base('wizard', { path: { wizard: 'evoker' } }); SURF[K(X, Y)] = { k: 'fire', t: 9 }; h = G.hp; footing(G, true); ok('evoker walks in fire', G.hp === h);
      base('cleric', { path: { cleric: 'war' } }); e = mk(); go(e); await cast('Sacred Flame', e); h = e.hp; ok('war strike offered', !FIGHT.action && canStrike()); await bump(); ok('war strike', !FIGHT.bonus && !canStrike()); { G.warNow = true; const n = blowBonus(e, false); ok('it hits hard', n >= 4 && !G.warNow); }
      base('cleric', { path: { cleric: 'light' } }); e = mk(2, 0, 'vampire'); go(e); await cast('Sacred Flame', e); ok('light burns', e.lit === 3);
      base('cleric', { powers: ['Hold Foe', 'Spirit Guardians', 'Sanctuary'] }); e = mk(2); go(e); await cast('Hold Foe', e); ok('held', e.stunnedT === 2); FIGHT.action = true; await cast('Spirit Guardians'); h = e.hp; await pass(); ok('spirits bite', e.hp < h);
      base('cleric', { powers: ['Life Ward'] }); e = mk(9); go(e); await cast('Life Ward'); damagePlayer(5000); ok('life ward', G.hp === 300 && !G.lifeWard);
      base('paladin', { path: { paladin: 'vengeance' } }); e = mk(7); go(e); const I = intentAt(e.x, e.y, e); ok('can charge', I && I.ok && I.charge); I.go(); for (let i = 0; i < 90 && (WALK || busy); i++) { if (WALK && !busy) walkTick(); await settled(); } ok('charged', dist(e, G) === 1 && e.hp < 4000);
      base('paladin', { path: { paladin: 'devotion' } }); e = mk(); ok('devotion', soften(100, e) === 75); G.classLevels.paladin = 16; ok('perfected', soften(100, e) === 50);
      base('paladin', { powers: ['Thunder Smite', 'Second Smite'], smiteArmed: 2 }); e = mk(); o = mk(1, 1); go(e); await bump(); ok('two smites', G.slots === 11 && o.hp < 4000 && e.x > X + 1 || G.slots <= 12 && o.hp < 4000);
      base('fighter', { path: { fighter: 'battlemaster' } }); e = mk(); go(e); await bump(); ok('trips', e.prone); base('fighter', { powers: ['Unbroken'] }); damagePlayer(5000); ok('unbroken', G.hp === 225); damagePlayer(100); G.unbroken = G.floor + '/0'; ok('once a floor', !cheatDeath());
      base('fighter', { powers: ['Shield Wall', 'Parry', 'Precise Strike'] }); e = mk(); e.atk = -99; go(e); ok('precise', advantageOn(e, true)); h = e.hp; e.plan = { k: 'melee' }; await pass(); ok('parry', e.hp < h); G.braced = true; ok('braced', soften(100, e) === 75);
      base('barbarian', { path: { barbarian: 'berserker' }, raging: true, rageTurns: 9 }); e = mk(); go(e); ok('one more swing', readyStrike(e) === 2); base('barbarian', { path: { barbarian: 'titan' } }); e = mk(1, 0, 'reddragon'); e.big = true; go(e); tryShove(1, 0); await settled(); ok('shoves a dragon', e.x > X + 2);
      base('barbarian', { powers: ['Cleave', 'Roar'] }); e = mk(); e.hp = 1; mk(1, 1); go(e); FIGHT.strikes = 1; FIGHT.action = false; await bump(); ok('cleave', FIGHT && FIGHT.strikes >= 1 && pTurn().cleave === true);
      base('rogue', { path: { rogue: 'assassin' }, powers: ['Poisoned Blade'] }); e = mk(); e.aware = false; readyStrike(e); ok('assassin', sureCrit(e)); base('rogue', { path: { rogue: 'trickster' }, powers: ['Poisoned Blade', 'Lay Trap'] }); e = mk(3); go(e); throwItem("Alchemist's Fire", e); await settled(); ok('trickster', FIGHT.action && !FIGHT.bonus);
      e = mk(1, 1); TRAPS = [{ x: e.x, y: e.y, type: 'spike', mine: '5d8', disarmed: false }]; h = e.hp; enemyTrapCheck(e); ok('trap', e.hp <= h - 18); base('rogue', { powers: ['Poisoned Blade'] }); e = mk(); go(e); await bump(); h = e.hp; ok('venom', e.venom === 3); await pass(); ok('it bites', e.hp < h);
      base('ranger', { path: { ranger: 'hunter' }, powers: ['Fire Arrows', 'Eagle Eye'] }); e = mk(4); o = mk(6); go(e); ok('eagle eye', advantageOn(e, false)); arrowHit(e); ok('pierces', e.hp < 4000 && o.hp < 4000);
      base('ranger', {}); takePath('ranger', 'beastmaster'); ok('wolf', PET && PET.maxHp === 116); e = mk(); go(e); PET.hp = 0; PET.downed = true; endFight(); ok('gets up', !PET.downed && PET.hp > 80); PET = null; done(); return n;
    }); if (errs.length) throw new Error(errs.join('; ')); return n + ' powers';
  },
  async 'a hero can be made and grown by keyboard'({ open }) {
    const p = await open('v2.html'), key = async (...K) => { for (const k of K) { await p.keyboard.press(k); await p.waitForTimeout(25); } };
    await p.focus('#btn-begin'); await key('Enter'); await p.waitForTimeout(200);
    const to = async (grid, i) => { for (let n = 0; n < 40; n++) { if (await p.evaluate(([g, i]) => document.activeElement === document.getElementById(g).children[i], [grid, i])) return; await key('ArrowDown'); } throw new Error('never reached ' + grid); };
    await to('gender-grid', 1); await key('Enter'); await to('race-grid', 2); await key('Space'); await to('class-grid', 5); await key('Enter');
    assert(await p.evaluate(() => document.activeElement.parentElement.id === 'class-grid'), 'keeps its place'); assert.deepStrictEqual(await p.evaluate(() => [sel.gender, sel.race.id, sel.cls.id]), ['f', 'dwarf', 'cleric']);
    await p.focus('#btn-start'); await key('Enter'); await p.waitForTimeout(400); await p.evaluate(() => { while (DLG) endDialogue(); ENEMIES = []; busy = false; G.level = 2; G.classLevels = { cleric: 2 }; G.xp = lvlXP(2); checkLevelUp(); }); await p.waitForTimeout(400);
    const [x, y] = await p.evaluate(() => [G.x, G.y]); await key('1'); await p.waitForTimeout(500); assert(await p.$('[data-path="war"]'), 'path offered'); await key('ArrowDown', 'ArrowDown', 'Enter'); await p.waitForTimeout(300);
    assert.deepStrictEqual(await p.evaluate(() => [G.path.cleric, overlayOpen(), busy, G.x, G.y]), ['war', false, false, x, y]);
  },
  async 'saved heroes catch up on what they missed'({ open }) {
    const p = await arena(open, 6); await p.evaluate(() => { ENEMIES = []; G.level = 11; G.classLevels = { paladin: 11 }; delete G.path; delete G.powers; delete G.used; delete G.fx; saveGame(); }); await p.reload(); await p.waitForTimeout(400); await p.evaluate(() => loadGame());
    for (const s of ['[data-path="devotion"]', '[data-power="Banner"]', '[data-power="Second Smite"]']) { await p.waitForSelector(s); await p.click(s); await p.waitForTimeout(80); }
    assert.deepStrictEqual(await p.evaluate(() => [overlayOpen(), busy, G.powers.length, owed().length]), [false, false, 2, 0]);
  },
  async 'New Game+ begins on floor 6, for a price'({ open }) {
    const p = await arena(open, 0); await p.evaluate(() => { G.level = 17; G.classLevels = { fighter: 17 }; G.path = { fighter: 'champion' }; G.powers = ['Parry', 'Unbroken', 'Whirlwind']; recalcFeats(); ENEMIES = []; victory(); });
    await p.click('#vic-ng'); assert.strictEqual(await p.locator('[data-curse]').count(), 3); const c = await p.getAttribute('[data-curse]', 'data-curse'); await p.keyboard.press('1'); await p.waitForTimeout(200);
    assert.deepStrictEqual(await p.evaluate(() => [G.floor, G.ng, G.curses.length, G.curses[0], gameOver, busy, overlayOpen()]), [6, 1, 1, c, false, false, false]);
    await p.evaluate(() => { ENEMIES = []; G.level = 19; G.classLevels.fighter = 19; askOwed(); }); await p.waitForSelector('[data-power]'); assert.strictEqual(await p.locator('[data-power]').count(), 2); await p.click('[data-power]');
    await p.evaluate(() => { saveGame(); }); await p.reload(); await p.waitForTimeout(400); assert.deepStrictEqual(await p.evaluate(() => { loadGame(); return [G.ng, G.curses[0], G.powers.length]; }), [1, c, 4]);
    await p.evaluate(() => { G.curses = Object.keys(CURSES); busy = false; gameOver = false; closeGeneric(); startNewGamePlus(); }); assert.deepStrictEqual(await p.evaluate(() => [G.ng, G.floor, overlayOpen()]), [2, 6, false]);
  },
  async 'a hero who has won is never lost'({ open }) {
    const p = await arena(open, 0), back = async () => { await p.reload(); await p.waitForTimeout(400); }, seen = id => p.evaluate(i => document.getElementById(i).offsetParent !== null, id);
    assert.strictEqual(await seen('btn-winner'), false); await p.evaluate(() => { while (DLG) endDialogue(); G.name = 'Mira'; G.level = 17; G.classLevels = { fighter: 17 }; G.path = { fighter: 'champion' }; G.powers = ['Parry', 'Unbroken', 'Whirlwind']; G.gold = 777; victory(); });
    await back(); assert.deepStrictEqual([await seen('btn-winner'), await seen('btn-continue')], [true, false]); assert.match(await p.textContent('#btn-winner'), /New Game\+1 with Mira/);
    await newHero(p, 4); await p.evaluate(() => { while (DLG) endDialogue(); saveGame(); }); await back(); assert.deepStrictEqual([await seen('btn-winner'), await seen('btn-continue')], [true, true], 'another hero does not push the winner out');
    await p.click('#btn-winner'); await p.click('#run-close'); assert.strictEqual(await p.evaluate(() => JSON.parse(localStorage.getItem(SAVE_KEY)).g.cls), 'wizard', 'and going again asks first');
    const offer = async () => { await p.click('#btn-winner'); await p.click('[data-run="new"]'); await p.waitForSelector('[data-curse]'); return p.evaluate(() => [...document.querySelectorAll('[data-curse]')].map(e => e.dataset.curse).join()); };
    const first = await offer(); await back(); assert.strictEqual(await offer(), first, 'the same curses'); await p.click('[data-curse]'); await p.waitForTimeout(300);
    assert.deepStrictEqual(await p.evaluate(() => [G.name, G.floor, G.ng, G.gold, G.curses.length, busy, !!winner()]), ['Mira', 6, 1, 777, 1, false, false]); await back(); await p.click('#btn-continue'); assert.deepStrictEqual(await p.evaluate(() => [G.name, G.floor, G.ng]), ['Mira', 6, 1]);
    await p.evaluate(() => { while (DLG) endDialogue(); G.floor = 10; ENEMIES = []; FIGHT = null; saveGame(); }); await back(); await p.click('#btn-continue'); await p.waitForSelector('#vic-ng'); assert(await p.evaluate(() => !!winner()), 'closed in the last second');
  },
  async 'every relic does what it says'({ open }) {
    const p = await arena(open, 0);
    await p.evaluate(async () => {
      const { ok, done, settled, foe } = kit(), wait = t => new Promise(r => setTimeout(r, t)), wear = (...L) => { G.relics = [...new Set([...(G.relics || []), ...L])]; G.relicsOn = L; }, clear = () => { ENEMIES = []; FIGHT = null; SURF = {}; BOMBS = []; WALK = null; AIM = null; busy = false; TURN_PENDING = false; G.x = G.rx = 24; G.y = G.ry = 16; G.hp = G.maxHp; G.stunnedT = 0; VIS = computeFOV(G.x, G.y); };
      G.ng = 1; G.level = 17; G.tools = { lantern: 1, bombs: 1, hook: 1 };
      // crown
      G.gold = 1600; wear(); const w0 = weaponSpan({ hp: 9, maxHp: 9, aware: true }, true)[0], s0 = spellPower(); wear('crown'); ok('crown hits', weaponSpan({ hp: 9, maxHp: 9, aware: true }, true)[0] === w0 + 6 && spellPower() === s0 + 6); G.gold = 99999; ok('crown stops', crownBonus() === 20);
      // ember heart
      wear('ember'); SURF[K(G.x, G.y)] = { k: 'fire', t: 5 }; G.hp = 500; footing(G, true); ok('fire does not burn', G.hp === 500); footing(G, false); ok('fire mends', G.hp === 554); G.relicsOn = []; footing(G, false); ok('without it, fire burns', G.hp < 554); clear();
      // boots
      wear('boots'); let e = foe('orc', 1, 0); foe('orc', 1, 1); foe('orc', 1, -1); beginFight(false, e); ok('boots move', FIGHT.move === 10); refreshView(); ok('through', VIEW.reach.get(K(26, 16)) && VIEW.reach.get(K(26, 16)).r === 2); ok('never a place to stop', [...VIEW.reach].filter(([k, v]) => v.thru).every(([k]) => enemyAt(...XY(k))));
      const hp = G.hp; WALK = { path: routeTo(VIEW.reach, K(26, 16)) }; for (let i = 0; i < 40 && WALK; i++) { if (!busy) walkTick(); await wait(30); } ok('came out the far side unhurt', G.x === 26 && G.y === 16 && G.hp === hp); fightRound(); ok('one turn only', FIGHT.move <= 8 && !ghosting()); clear();
      // satchel
      wear('satchel'); G.bombs = 0; e = foe('orc', 3, 0); beginFight(false, e); ok('bombs back', G.bombs === 3); G.hp = 500; blowUp({ x: G.x, y: G.y }); ok('no harm from bombs', G.hp === 500); clear();
      // bell
      wear('bell'); e = foe('orc', 3, 0); const near = foe('orc', 4, 0), far = foe('orc', 8, 0); beginFight(false, e); damageEnemy(e, 9999, 'physical'); ok('bell', near.hp < 400 && far.hp === 400); clear();
      // chain
      wear('chain'); e = foe('orc', 9, 0); e.hp = e.maxHp = 4000; beginFight(false, e); AIM = { kind: 'tool', name: 'hook' }; let I = toolIntent({ x: e.x, y: e.y }, e, { ok: true, notes: [] }); ok('reaches nine', I.ok); G.relicsOn = []; ok('not without', !toolIntent({ x: e.x, y: e.y }, e, { ok: true, notes: [] }).ok); wear('chain'); useTool('hook', { x: e.x, y: e.y }, e); ok('strikes', e.hp < 4000 && dist(e, G) === 1); await wait(400); clear();
      // mirror
      wear('mirror'); const r = rollSavePlayer; rollSavePlayer = () => false; e = foe('reddragon', 3, 0); e.hp = e.maxHp = 9000; e.fireResist = false; beginFight(false, e); const go = () => new Promise(res => areaAttack(e, { k: 'breath', el: 'acid', dmg: '0d6+100', tiles: [K(G.x, G.y)] }, res));
      const roll0 = roll; roll = d => d === '0d6+100' ? 100 : roll0(d); G.hp = G.maxHp = 900; e.bonusDmg = 0; await go(); const first = 900 - G.hp; ok('sent back in full: ' + e.hp, e.hp <= 8900); const left = e.hp; G.hp = 900; await go(); ok('half, once a fight: ' + first + ' of ' + (900 - G.hp), Math.abs((900 - G.hp) / 2 - first) <= 1 && e.hp === left); roll = roll0; rollSavePlayer = r; clear();
      done();
    });
  },
  async 'an awakened relic does more, and only while it is worn'({ open }) {
    const p = await arena(open, 0); await p.evaluate(async () => {
      const { ok, done, settled, foe } = kit(), clear = () => { ENEMIES = []; FIGHT = null; SURF = {}; BOMBS = []; WALK = AIM = null; busy = TURN_PENDING = false; G.x = G.rx = 24; G.y = G.ry = 16; G.hp = G.maxHp = 900; G.stunnedT = 0; G.xp = -1e9; VIS = computeFOV(24, 16); };
      G.ng = 1; G.level = 17; G.tools = { lantern: 1, bombs: 1, hook: 1 }; G.relics = Object.keys(RELICS); const T = async (id, fn) => { clear(); G.relicsOn = [id]; G.awake = []; const a = await fn(); clear(); G.awake = [id]; const b = await fn(); clear(); G.relicsOn = []; const c = await fn(); return [a, b, c]; }, is = (n, got, want) => ok(n + ' ' + JSON.stringify(got), JSON.stringify(got) === JSON.stringify(want));
      G.gold = 12000; is('crown', await T('crown', () => crownBonus()), [20, 40, 0]); G.gold = 0;
      is('mirror', await T('mirror', () => { const e = foe('orc', 3, 0); beginFight(false, e); return [1, 2, 3].map(() => mirror(e, 40, 80)); }), [[20, 40, 40], [20, 20, 40], [40, 40, 40]]);
      is('boots', await T('boots', () => { const e = foe('orc', 6, 0); beginFight(false, e); const a = FIGHT.move; fightRound(); const b = FIGHT.move; fightRound(); return [a, b, FIGHT.move]; }), [[10, 5, 5], [10, 10, 5], [5, 5, 5]]);
      is('bell', await T('bell', () => { const e = foe('orc', 1, 0), near = foe('orc', 2, 0), far = foe('orc', 3, 0); beginFight(false, e); damageEnemy(e, 9999, 'physical'); return [near.hp < 400, far.hp < 400]; }), [[true, false], [true, true], [false, false]]);
      is('ember', await T('ember', () => { const e = foe('orc', 1, 0); beginFight(false, e); afterHit(e, false, false); return surfAt(e.x, e.y) || 0; }), [0, 'fire', 0]);
      is('satchel', await T('satchel', async () => { G.bombs = 3; const e = foe('orc', 4, 0); e.hp = 400; beginFight(false, e); useTool('bombs', { x: e.x, y: e.y }, e); for (let i = 0; i < 100 && !BOMBS.length && e.hp === 400; i++) await new Promise(r => setTimeout(r, 20)); return [e.hp < 400, BOMBS.length]; }), [[false, 1], [true, 0], [false, 1]]);
      is('chain', await T('chain', async () => { const e = foe('orc', 5, 0), o = foe('orc', 5, 3); beginFight(false, e); useTool('hook', { x: e.x, y: e.y }, e); const free = FIGHT.bonus; await new Promise(r => setTimeout(r, 400)); return [free, toolCost('hook')]; }), [[false, 'bonus'], [true, 'bonus'], [false, 'bonus']]);
      is('hourglass', await T('hourglass', async () => { G.glassAt = null; G.glassN = 0; let n = 0; const e = foe('orc', 5, 0); beginFight(false, e); for (let i = 0; i < 3; i++) { if (!PAST.length) markTurn(); turnGlass(); busy = false; } return glassTurns(); }), [1, 2, 0]); done();
    });
  },
  async 'relics are awakened at the merchant, and by the Shade'({ open }) {
    const p = await open('v2.html', { ...devices['iPhone 13'], defaultBrowserType: undefined }); await newHero(p); await p.evaluate(() => { while (DLG) endDialogue(); ENEMIES = []; G.metMerchant = true; G.ng = 1; G.floor = 6; G.gold = 16000; G.relics = ['ember', 'bell']; G.relicsOn = ['ember']; G.relicOffer = { ng: 1, L: ['crown', 'boots', 'mirror'] }; busy = false; showShop(() => {}); });
    await p.tap('[data-tab="relics"]'); assert.deepStrictEqual(await p.$$eval('[data-relic]', E => E.map(e => e.dataset.relic)), ['crown', 'boots', 'mirror', 'ember', 'bell']); await p.tap('[data-relic="ember"]'); await p.waitForTimeout(450); assert(/Awaken/.test(await p.innerText('#pk-do'))); await p.tap('#pk-do'); await p.waitForTimeout(60);
    assert.deepStrictEqual(await p.evaluate(() => [G.awake, G.gold, awake('ember'), awake('bell'), !!document.querySelector('[data-relic="ember"][data-awake]'), document.getElementById('pk-do').style.visibility]), [['ember'], 11000, true, false, true, 'hidden']);
    const r = await p.evaluate(() => { closeGeneric(); G.relics = Object.keys(RELICS); G.relicsOn = ['ember', 'mirror']; const g = G.gold; shadeFalls({ shade: {} }); const a = [...G.awake]; G.awake = Object.keys(RELICS); shadeFalls({ shade: {} }); saveGame(); return [a, G.gold - g]; }); assert.deepStrictEqual(r, [['ember', 'mirror'], 2500]);
    await p.reload(); await p.waitForTimeout(400); assert.strictEqual(await p.evaluate(() => { loadGame(); beginAgain(); return G.awake.length; }), 8, 'kept for the next run');
  },
  async 'text can be made bigger, and everything still fits'({ open }) {
    const p = await open('v2.html', { ...devices['iPhone SE'], defaultBrowserType: undefined }); await newHero(p, 4); await p.evaluate(() => { while (DLG) endDialogue(); ENEMIES = []; busy = false; openSettings(); });
    await p.tap('[data-text="1.3"]'); assert.deepStrictEqual(await p.evaluate(() => [OPTS.text, Math.round(parseFloat(getComputedStyle(document.documentElement).fontSize)), document.querySelector('[data-text="1.3"]').getAttribute('aria-pressed')]), [1.3, 21, 'true']);
    await p.reload(); await p.waitForTimeout(500); assert.strictEqual(await p.evaluate(() => Math.round(parseFloat(getComputedStyle(document.documentElement).fontSize))), 21, 'not remembered'); await p.evaluate(() => localStorage.removeItem(SAVE_KEY)); await newHero(p, 4); const bad = [];
    for (const [w, h] of [[390, 664], [375, 667], [320, 568], [750, 342], [1080, 810], [810, 1080]]) { await p.setViewportSize({ width: w, height: h }); await p.evaluate(() => { while (DLG) endDialogue(); G.level = 9; for (const n of ['Dragonbone Helm', 'Ring of Protection', 'Scroll of Fireball']) G.inv[n] = 1; ENEMIES = []; spawnMonster('orc', G.x, G.y); FIGHT = null; beginFight(false, ENEMIES[0]); updateSidebar(); });
      await p.waitForTimeout(150); bad.push(...await p.evaluate(() => { const out = [], t = innerWidth + 'x' + innerHeight + ' '; for (const e of document.querySelectorAll('#hud button,#hud-hp')) { const r = e.getBoundingClientRect(); if (r.width && (r.left < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1)) out.push(t + (e.id || e.innerText)); } if (document.documentElement.scrollWidth > innerWidth) out.push(t + 'page too wide'); return out; }));
      for (const f of ['openInventory()', 'G.metMerchant=true;showShop(()=>{})', 'openSettings()', 'openCharSheet()']) bad.push(...await p.evaluate(f => { FIGHT = null; ENEMIES = []; closeGeneric(); busy = false; eval(f); const q = document.getElementById('generic-panel'), out = q.scrollWidth > q.clientWidth + 1 ? [innerWidth + 'x' + innerHeight + ' ' + f] : []; closeGeneric(); busy = false; return out; }, f)); }
    assert.deepStrictEqual(bad, []);
  },
  async 'a tablet on its side keeps its buttons in one row'({ open }) {
    for (const [width, height] of [[1024, 768], [1080, 810], [1180, 820], [1366, 1024]]) { const p = await arena(open, 4, { viewport: { width, height }, hasTouch: true, isMobile: true }); const r = await p.evaluate(() => { const { foe } = kit(); beginFight(false, foe('orc', 3, 0)); updateSidebar(); const b = i => document.getElementById(i).getBoundingClientRect(), a = b('hud-acts'), e = b('btn-end'), h = b('hud'); return [e.left - a.right, Math.abs((e.top + e.bottom) / 2 - (a.top + a.bottom) / 2), innerWidth - e.right, h.height]; }); assert(r[0] >= -4 && r[0] < 40 && r[1] < 12 && r[2] < 40 && r[3] < 130, width + ': ' + r.map(Math.round)); }
  },
  async 'a face is painted without the body, and looks the same'({ open }) {
    const p = await open('v2.html'); const r = await p.evaluate(() => {
      const out = []; for (const [race, cls] of [['human', 'fighter'], ['elf', 'ranger'], ['dwarf', 'cleric'], ['dragonborn', 'wizard']]) {
        const D = heroFigure({ race, cls, sex: 'f', weapon: 'none' }), [x, y, v] = faceSpot(D, 'hero'), s = snap(3), px = Math.floor(v * s), near = closeUp(D, x, y, v), draw = q => { const b = stillOf(q, undefined, 'rest', s), c = newCanvas(px, px), g = c.getContext('2d'); g.drawImage(b.c, -(b.ox + x) * s + px / 2, -(b.oy + y) * s + px / 2); return [g.getImageData(0, 0, px, px).data, b.c.width * b.c.height]; };
        const [a, A] = draw(D), [b, B] = draw(near); let d = 0; for (let i = 0; i < a.length; i++) d += Math.abs(a[i] - b[i]); out.push([race, +(d / a.length).toFixed(2), +(B / A).toFixed(2)]); } return out; });
    for (const [n, off, size] of r) { assert(off < 1.5, `${n} looks different: ${off}`); assert(size < .75, `${n} is hardly smaller: ${size}`); }
    assert.deepStrictEqual(await p.evaluate(() => { const g = GAP, o = [16, 100, 900].map(v => { GAP = v; return Math.round(timeFor(9, .5)); }); GAP = g; return o; }), [9, 50, 70]); return r.map(q => q.join(' ')).join(', ');
  },
  async 'the first screen says it is loading, and remembers an early tap'({ open }) {
    const html = fs.readFileSync(path.join(ROOT, 'v2.html'), 'utf8'); assert.strictEqual(+html.match(/parts = (\d+)/)[1], (html.match(/<script src="/g) || []).length, 'the bar counts the scripts: put the new number in v2.html');
    const p = await open('v2.html', { ...devices['iPhone 13'], defaultBrowserType: undefined }), look = () => p.evaluate(() => ({ loading: document.body.classList.contains('loading'), bar: !!document.getElementById('loading'), hero: getComputedStyle(document.getElementById('s-create')).display !== 'none', small: getComputedStyle(document.getElementById('btn-daily')).visibility, words: (document.getElementById('loading') || { innerText: '' }).innerText }));
    assert.deepStrictEqual(await look(), { loading: false, bar: false, hero: false, small: 'visible', words: '' }); let go; const held = new Promise(r => go = r); await p.route('**/v2/shop.js', async r => { await held; await r.continue(); });
    p.goto(p.url()).catch(() => {}); await p.waitForFunction(() => document.body && document.body.classList.contains('loading') && parseFloat(document.querySelector('#loading b').style.width) > 20); let s = await look(); assert(s.bar && s.small === 'hidden' && !s.hero); await p.tap('#btn-begin'); s = await look(); assert(!s.hero && /moment/.test(s.words), s.words);
    go(); await p.waitForFunction(() => getComputedStyle(document.getElementById('s-create')).display !== 'none', null, { timeout: 20000 }); assert.strictEqual((await look()).loading, false);
    await p.unroute('**/v2/shop.js'); await p.route('**/v2/shop.js', r => r.abort()); await p.goto(p.url()).catch(() => {}); await p.waitForSelector('#load-again'); assert(!(await p.isVisible('#btn-begin')), 'a button that cannot work'); await p.unroute('**/v2/shop.js'); await p.tap('#load-again'); await p.waitForFunction(() => typeof goAfter === 'function' && !document.body.classList.contains('loading'), null, { timeout: 20000 });
    return 'ready, slow, and broken';
  },
  async 'two who speak at once take turns'({ open }) {
    const p = await open('v2.html'); await newHero(p); const r = await p.evaluate(async () => {
      while (DLG) endDialogue(); const done = [], wait = t => new Promise(r => setTimeout(r, t)), el = document.getElementById('dlg-text');
      const said = async () => { for (let i = 0; i < 200 && el.textContent !== DLG.lines[DLG.i][2]; i++) await wait(30); return el.textContent; }; // typed out to the end
      startDialogue([['A', '📜', 'First words, long enough to still be typing.']], () => done.push('a')); await wait(60); startDialogue([['B', '📜', 'Second.'], ['B', '📜', 'Third.']], () => done.push('b'));
      const one = await said(); advanceDialogue(); const two = await said(); advanceDialogue(); const three = await said(), early = done.length; advanceDialogue(); await wait(100); return [one, two, three, early, done.join(), !!DLG];
    }); assert.deepStrictEqual(r, ['First words, long enough to still be typing.', 'Second.', 'Third.', 0, 'a,b', false]);
  },
  async 'a chest left in New Game+ is found by the next new hero, once'({ open }) {
    const p = await open('v2.html'); await newHero(p); const chest = () => p.evaluate(() => DECOR.filter(d => d.interact === 'gift').length); assert.strictEqual(await chest(), 0);
    const left = await p.evaluate(() => { while (DLG) endDialogue(); G.name = 'Mira'; G.ng = 5; G.gold = 21000; const w = () => giftWare(), a = w(); a.run(); const b = w(); b.run(); const none = G.gold; loadFloor(6); const deep = DECOR.some(d => d.interact === 'gift'); G.ng = 0; G.daily = 20260101; loadFloor(1); const daily = DECOR.some(d => d.interact === 'gift'); G.daily = false; return [a.can, b.can, b.cost, none, deep, daily]; });
    assert.deepStrictEqual(left, [true, false, 'waiting', 11000, false, false]);
    await p.evaluate(() => localStorage.removeItem(SAVE_KEY)); await p.reload(); await p.waitForTimeout(400); await newHero(p); await p.evaluate(() => { while (DLG) endDialogue(); ENEMIES = []; }); assert.strictEqual(await chest(), 1);
    const got = await p.evaluate(() => { const d = DECOR.find(d => d.interact === 'gift'), v = G.inv['Vial of Revive'] || 0, near = mdist(d, G) <= 8 && VIS[d.y][d.x]; interactDecor(d); const rare = Object.keys(G.inv).filter(n => /^Rare /.test(n)); return [near, rare.length, ITEMS[rare[0]].rarity, G.inv['Vial of Revive'] - v, giftWaiting(), busy, !!DLG && JSON.stringify(DLG).includes('Mira')]; });
    assert.deepStrictEqual(got, [true, 1, 'rare', 1, null, false, true]); assert.strictEqual(await p.evaluate(() => { while (DLG) endDialogue(); loadFloor(1); return DECOR.some(d => d.interact === 'gift'); }), false);
    await p.evaluate(() => { localStorage.setItem(GIFT_KEY, '{"base":"<img>","from":"x"}'); loadFloor(1); }); assert.strictEqual(await chest(), 0, 'a broken note is ignored'); await p.evaluate(() => { G.name = 'M'; leaveGift(); G.diff = 'hard'; loadFloor(1); interactDecor(DECOR.find(d => d.interact === 'gift')); }); assert(await p.evaluate(() => document.getElementById('msg-log').innerText.includes('Health Potion')));
  },
  async 'the hourglass takes back a whole turn'({ open }) {
    const p = await arena(open, 0);
    await p.evaluate(async () => {
      const { ok, done, settled, foe } = kit(); G.ng = 1; G.floor = 6; G.relics = G.relicsOn = ['hourglass']; G.inv['Health Potion'] = 2; const e = foe('orc', 2, 0), o = foe('orc', 6, 3); e.atk = o.atk = 40; e.hp = 300; beginFight(false, e); await settled();
      ok('ready', PAST.length === 1); const look = () => JSON.stringify([G.hp, G.x, G.y, G.gold, G.xp, G.inv['Health Potion'], FIGHT.round, FIGHT.move, FIGHT.action, FIGHT.bonus, ENEMIES.map(e => [e.id, e.x, e.y, e.hp, e.aware]), Object.keys(SURF).length, EXPLORED.flat().filter(Boolean).length]), was = look();
      tryMove(0, 1); await settled(); SURF[K(20, 12)] = { k: 'oil' }; damageEnemy(e, 9999, 'physical'); G.hp -= 100; useItem('Health Potion'); await settled(); endTurn(); for (let i = 0; i < 100 && (FIGHT.round < 2 || busy); i++) await new Promise(r => setTimeout(r, 40));
      ok('things changed', look() !== was && G.hp < 900); SLOTS = slots(); const s = SLOTS.find(s => s.id === 'rl-glass'); ok('on the bar', s && !s.off); s.run(); ok('all as it was:\n' + was + '\n' + look(), look() === was); ok('and you can act', !busy && !FIGHT.over && G.race.id && G.cls.id && VIEW.reach.size > 5);
      ok('spent', slots().find(s => s.id === 'rl-glass').off); const x = G.x; tryMove(-1, 0); await settled(); ok('the fight goes on', G.x === x - 1); G.floor = 7; ok('a new floor fills it', !glassSpent()); done();
    });
    await p.evaluate(() => { G.floor = 6; saveGame(); loadGame(); }); assert.deepStrictEqual(await p.evaluate(() => [G.relicsOn[0], glassSpent(), PAST.length]), ['hourglass', true, 0]);
  },
  async 'relics are bought once, worn two at a time, and kept'({ open }) {
    const p = await open('v2.html', { ...devices['iPhone 13'], defaultBrowserType: undefined }); await newHero(p); await p.evaluate(() => { while (DLG) endDialogue(); ENEMIES = []; G.metMerchant = true; G.gold = 9000; busy = false; showShop(() => {}); });
    assert.strictEqual(await p.locator('[data-tab="relics"]').count(), 0, 'not the first time round'); await p.evaluate(() => { closeGeneric(); G.ng = 1; G.floor = 6; G.tools = { lantern: 1, bombs: 1, hook: 1 }; G.curses = ['blood']; showShop(() => {}); });
    await p.tap('[data-tab="relics"]'); const L = await p.$$eval('[data-relic]', E => E.map(e => e.dataset.relic)); assert.strictEqual(L.length, 3); assert.deepStrictEqual(await p.evaluate(L => L.map(relicPrice), L), [1500, 2500, 4000]);
    for (const id of L) { await p.tap(`[data-relic="${id}"]`); await p.waitForTimeout(450); await p.tap('#pk-do'); await p.waitForTimeout(60); }
    assert.deepStrictEqual(await p.evaluate(() => [G.relics, G.relicsOn.length, G.gold, G.hp === G.maxHp]), [L, 2, 1000, true]); assert.strictEqual(await p.evaluate(() => { const q = document.querySelector('#generic-panel'); return q.scrollWidth <= q.clientWidth && [...q.querySelectorAll('.pk-tab')].every(t => t.scrollWidth <= t.clientWidth + 1); }), true, 'too wide');
    await p.evaluate(() => { closeGeneric(); busy = false; showShop(() => {}); }); await p.tap('[data-tab="relics"]'); assert.deepStrictEqual(await p.$$eval('[data-relic]', E => E.map(e => e.dataset.relic)), L, 'the same three');
    await p.evaluate(() => { closeGeneric(); busy = false; openInventory(); }); await p.tap('[data-tab="relics"]'); await p.tap(`[data-relic="${L[2]}"]`); assert(await p.isDisabled('#pk-do')); await p.tap(`[data-relic="${L[0]}"]`); await p.tap('#pk-do'); await p.tap(`[data-relic="${L[2]}"]`); await p.tap('#pk-do');
    assert.deepStrictEqual(await p.evaluate(() => [...G.relicsOn].sort()), [L[1], L[2]].sort()); await p.evaluate(() => { closeGeneric(); saveGame(); }); await p.reload(); await p.waitForTimeout(400);
    const next = await p.evaluate(() => { loadGame(); const kept = G.relics.length; G.ng = 2; return [kept, relicOffer()]; }); assert.strictEqual(next[0], 3); assert.strictEqual(next[1].length, 3); assert(!next[1].some(id => L.includes(id)), 'offered again');
  },
  async 'in New Game+ he shows his relics from the first floor, and the same ones after'({ open }) {
    const p = await open('v2.html'); await newHero(p); const r = await p.evaluate(() => {
      while (DLG) endDialogue(); G.metMerchant = true; G.tools = { lantern: 1, bombs: 1, hook: 1 }; G.gold = 5000; G.level = 17; G.classLevels = { [G.cls.id]: 17 }; G.curses = ['famine']; beginAgain(); while (DLG) endDialogue();
      const see = () => { document.querySelector('[data-tab="relics"]').click(); return [...document.querySelectorAll('[data-relic]')].map(e => e.dataset.relic); };
      const here = DECOR.some(d => d.type === 'merchant'); visitMerchant(); const a = see(); shopRelics()[0].run(); closeGeneric(); busy = false; showShop(() => {}); const b = see(); closeGeneric(); busy = false; loadFloor(7); while (DLG) endDialogue(); visitMerchant(); const c = see(); return [here, a, b, c, G.relics];
    });
    assert(r[0], 'he is not there'); assert.strictEqual(r[1].length, 3); assert.deepStrictEqual([r[2], r[3], r[4]], [r[1], r[1], [r[1][0]]]);
  },
  async 'each New Game+ adds its threat, and none before its time'({ open }) {
    const p = await open('v2.html'); await newHero(p); const r = await p.evaluate(() => {
      while (DLG) endDialogue(); G.metMerchant = true; G.tools = { lantern: 1, bombs: 1, hook: 1 }; G.level = 17; G.classLevels = { [G.cls.id]: 17 }; G.hp = G.maxHp = 300; G.curses = Object.keys(CURSES).slice(0, 4); G.relics = ['mirror', 'bell', 'ember']; G.relicsOn = ['mirror', 'ember']; const out = {}, shade = () => ENEMIES.find(e => e.shade), hp = () => { ENEMIES = []; const r0 = roll; roll = () => 100; spawnMonster('troll', G.x, G.y); toughen(ENEMIES[0]); roll = r0; const v = ENEMIES[0].hp; ENEMIES = []; return v; };
      for (const ng of [0, 1, 2, 4, 5, 6]) { G.ng = ng; const news = newsHTML(); beginAgain(); while (DLG) endDialogue(); loadFloor(8); while (DLG) endDialogue(); const s = shade(); out[G.ng] = { rules: G.rules, shade: s ? [s.guardian, s.shade.relics.join(), s.hp > G.maxHp, dist(s, (() => { for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) if (MAP[y][x] === T.STAIR) return { x, y }; })()) <= 2] : null, news: news.split('<p>').length - 1, max: relicsMax(), hp: hp() }; }
      G.rules = undefined; G.ng = 3; loadFloor(8); out.old = [!!shade(), harder(3), relicsMax(), newsHTML().split('<p>').length - 1]; return out;
    });
    assert.strictEqual(r[1].shade, null); assert.deepStrictEqual(r[2].shade, [true, 'mirror,ember', true, true]); assert.deepStrictEqual([r[1].news, r[2].news, r[3].news, r[5].news, r[6].news], [0, 1, 1, 2, 0]) /* from 3 straight to 5: two at once */; assert.deepStrictEqual([r[1].max, r[3].max, r[5].max], [2, 2, 3]);
    assert(r[1].hp < r[2].hp && r[2].hp < r[3].hp && r[3].hp < r[5].hp && r[5].hp === r[6].hp && r[6].hp === r[7].hp, 'the climb: ' + [1, 2, 3, 5, 6, 7].map(n => r[n].hp)); assert.deepStrictEqual(r.old, [false, false, 2, 3], 'a run already begun changed');
  },
  async 'the Shade fights with what is yours, and leaves a relic'({ open }) {
    for (const cls of [0, 3, 4]) {
      const p = await arena(open, cls); await p.evaluate(async () => {
        const { ok, done, settled } = kit(); G.ng = 2; G.rules = 2; G.floor = 8; G.level = 20; G.tools = { lantern: 1, bombs: 1, hook: 1 }; G.relics = ['mirror', 'hourglass']; G.relicsOn = []; G.past = { h: heroNow(), cls: G.cls.id, ranged: !!G.weapon.ranged, relics: ['mirror', 'hourglass'] };
        const r0 = ROOMS; ROOMS = [{ x: 15, y: 10, w: 20, h: 13, cx: 25, cy: 16 }]; MAP[16][30] = T.STAIR; placeShade(); ROOMS = r0; const e = ENEMIES[0]; ok('placed', e && e.shade && dist(e, { x: 30, y: 16 }) === 1); while (DLG) endDialogue(); e.speech = null; e.introShown = true;
        beginFight(false, e); const hp0 = G.hp; const seen = new Set(); for (let i = 0; i < 7; i++) { seen.add(e.plan && e.plan.k); G.hp = 900; endTurn(); for (let j = 0; j < 200 && (busy || TURN_PENDING); j++) { while (DLG) endDialogue(); await new Promise(r => setTimeout(r, 25)); } } ok('its own trick: ' + [...seen], seen.has('smash') || seen.has('blast'));
        G.hp = 900; const h = e.hp; damageEnemy(e, 40, 'arcane'); ok('mirrored once', h - e.hp === 20); await new Promise(r => setTimeout(r, 200)); ok('and it hurt', G.hp < 900); damageEnemy(e, 40, 'arcane'); ok('only once', h - e.hp === 60);
        e.wasHp = 200; e.maxHp = 400; e.hp = 100; e.stunnedT = 0; await new Promise(r => shadeAct(e, { k: 'melee' }, r)); ok('turned the glass', e.hp === 200 && e.glass);
        const n = G.relics.length; damageEnemy(e, 9999, 'physical'); ok('a relic', G.relics.length === n + 1 && !ENEMIES.includes(e)); done();
      });
    }
  },
  async 'a long fight draws a pack, and the lich steals a relic'({ open }) {
    const p = await arena(open, 0); await p.evaluate(async () => {
      const { ok, done, settled, foe } = kit(); G.ng = 4; G.rules = 4; G.floor = 7; for (let x = 36; x < 60; x++) for (let y = 14; y < 18; y++) MAP[y][x] = T.FLOOR; for (let y = 10; y < 24; y++) if (y !== 15) MAP[y][36] = T.WALL;
      const a = foe('orc', 2, 0); foe('troll', 33, -1); foe('wraith', 32, 0); const [, t, w] = ENEMIES; t.aware = w.aware = a.aware = false; t.gold = [10, 20]; VIS = computeFOV(G.x, G.y); beginFight(false, a);
      const step = () => { G.hp = 900; FIGHT.round--; fightRound(); }; FIGHT.round = 3; fightRound(); ok('footsteps first', FIGHT.pack === 1 && t.coming && !t.aware); fightRound(); ok('then they come', FIGHT.pack === 2 && t.aware && w.aware && t.gold[1] === 40 && dist(t, G) < 33); fightRound(); ok('once a fight', FIGHT.pack === 2);
      ENEMIES = []; FIGHT = null; G.rules = 2; const b = foe('orc', 2, 0), c = foe('troll', 33, -1); c.aware = false; beginFight(false, b); FIGHT.round = 6; fightRound(); fightRound(); ok('not before its time', !c.aware && !FIGHT.pack);
      ENEMIES = []; FIGHT = null; busy = false; G.rules = 4; G.floor = 10; G.relics = ['crown', 'mirror', 'boots']; G.relicsOn = ['crown', 'mirror', 'boots']; for (const x of [20, 21]) DECOR.push({ x, y: 11, type: 'jar', jar: true, soul: true, solid: true }); const L = foe('lich', 3, 0); beginFight(false, L); ok('stolen', G.stolen && !relic(G.stolen) && relicAction(G.stolen).note.includes('jar')); const s = G.stolen; planFor(L); ok('only one', G.stolen === s);
      saveGame(); ok('saved', JSON.parse(localStorage.getItem(SAVE_KEY)).g.stolen === s); breakJar(souls()[0]); ok('given back', !G.stolen && relic(s));
      ENEMIES = []; FIGHT = null; DECOR = []; const M = foe('lich', 3, 0); beginFight(false, M); ok('no jars, no theft', !G.stolen); G.rules = 5; G.ng = 5; localStorage.removeItem('dnd_achv'); climbed(); ok('the deed', achvLoad().circle && statsLoad().ngWon === 5); done();
    });
  },
  async 'every curse bites, and pays'({ open }) {
    const p = await arena(open, 0);
    return p.evaluate(async () => {
      const { ok, done, settled, foe } = kit(), M = MAP.map(r => [...r]), base = c => { closeGeneric(); while (DLG) endDialogue(); FIGHT && endFight(); MAP = M.map(r => [...r]); ENEMIES = []; DECOR = []; ITEMS_ON = []; DOORS = []; PITS = new Set(); PZ = []; SURF = {}; TRAPS = []; busy = TURN_PENDING = false; Object.assign(G, { ng: 1, curses: [c], floor: 7, x: 24, y: 16, hp: 900, maxHp: 900, xp: -1e9, gold: 5000, inv: {}, fx: {}, turnT: {}, soulPower: 0 }); VIS = computeFOV(24, 16); };
      base('sleepless'); ok('sleepless', restsPerFloor() === 1 && maxPotions() === 8); base('dark'); let e = foe('ogre', 8, 0); ok('dark', !inView(e) && sees(e)); beginFight(false, e); ok('first blow', firstBlow()); e.ac = 99; e.x = 25; arrowHit(e); ok('lands, once', e.hp < 400 && !firstBlow());
      base('restless'); e = foe('orc', 1, 0); const o = foe('orc', 2, 1); beginFight(false, e); damageEnemy(e, 9999, 'physical'); ok('rises', !e.dead && e.hp === 200); damageEnemy(e, 9999, 'physical'); damageEnemy(o, 9999, 'physical'); ok('one a fight', e.dead && o.dead);
      base('famine'); dropItem(20, 16, 'Health Potion'); ok('no drops', !ITEMS_ON.length); G.hp = 1; G.inv['Greater Potion'] = 1; useItem('Greater Potion'); ok('strong potions', G.hp >= 17); await settled();
      base('blood'); G.metMerchant = true; showShop(() => {}); const q = [...document.querySelectorAll('#generic-panel [data-buy]')]; ok('no rest sold', q.length > 5 && !q.some(b => b.dataset.buy === '__rest')); ok('only fine gear', q.slice(2).every(b => /Rare|Legendary/.test(b.getAttribute('aria-label')))); q[2].click(); ok('a look costs nothing', G.hp === 900); document.getElementById('pk-do').click(); ok('paid in blood', G.hp < 900 && G.hp > 400 && G.gold === 5000 && Object.keys(G.inv).length === 1); G.hp = 5; ok('never to death', !canPay(10)); closeGeneric();
      base('fourth'); prop([26, 16], 'jar', { ...JAR, jar: true, soul: true }); G.floor = 10; foe('lich', 6, 0); G.hp = 100; breakJar(souls()[0]); ok('jar strength', G.soulPower === 1 && G.hp > 300);
      base('champions'); e = foe('ogre', 1, 0); makeElite(e); ok('two traits', e.elite && e.elite2 && e.elite !== e.elite2); killEnemy(e); ok('legendary', ITEMS_ON.some(i => (ITEMS[i.name] || {}).rarity === 'legendary'));
      base('hunted'); G.powers = []; G.path = { fighter: 'champion' }; G.classLevels = { fighter: 13 }; G.powers = ['Parry', 'Cleave', 'Unbroken'].filter(n => POWERS.fighter[n]).concat('Whirlwind'); e = foe('ogre', 8, 4); Object.assign(e, { hunter: true, mini: 'bombs', roam: true, aware: false }); const d = mdist(e, G); await new Promise(r => stalk(e, r)); ok('it comes', mdist(e, G) === d - 1); killEnemy(e); ok('a power', owed().length === 1);
      return done();
    });
  },
  async 'the lich is three, and only one is real'({ open }) {
    const p = await arena(open, 0);
    return p.evaluate(async () => {
      const { ok, done, settled, foe } = kit(), start = () => { ENEMIES = []; FIGHT = null; DECOR = []; Object.assign(G, { floor: 10, ng: 1, curses: [], hp: 9000, maxHp: 9000, x: 24, y: 16, tools: { lantern: true } }); VIS = computeFOV(24, 16); const e = foe('lich', 4, 0); beginFight(false, e); damageEnemy(e, 210, 'physical'); return e; }; let won = 0; victory = () => won++;
      let L = start(); ok('three', copies().length === 2 && ENEMIES.length === 3 && ENEMIES.every(e => planTag(e)[1] === planTag(L)[1])); G.known = { jars: true, lit: true, split: true }; prop([16, 11], 'jar', { ...JAR, jar: true, soul: true }); ENEMIES.forEach((e, i) => { [e.x, e.y] = [27, 14 + i * 2]; }); for (const aim of [null, { kind: 'tool', name: 'lantern' }, { kind: 'shove', name: 'shove' }]) { AIM = aim; const names = ENEMIES.map(e => { const I = intentAt(e.x, e.y, e); if (!I) throw new Error('unseen'); return [I.notes.join(), I.why, I.pct, e.hp, e.name].join('|'); }); ok('alike to look at: ' + names.join(' / '), new Set(names).size === 1); } AIM = null; DECOR = [];
      const h = L.hp; damageEnemy(copies()[0], 5, 'physical'); ok('a copy bursts, and mends him', copies().length === 1 && L.hp > h); endTurn(); await settled(); ok('the fight goes on', FIGHT && !won); damageEnemy(L, 9999, 'physical'); ok('all gone with him', L.dead && !copies().length);
      L = start(); useTool('lantern', copies()[0], copies()[0]); await settled(); ok('lantern', !copies().length && !L.dead); damageEnemy(L, 10, 'physical'); ok('once only', !copies().length); G.ng = 0; L = start.call(null); G.ng = 0; return done();
    });
  },
  async 'each tip comes at its moment, and only then'({ open }) {
    const p = await arena(open, 0);
    const n = await p.evaluate(async () => {
      const { ok, done, settled, foe } = kit(), shown = [], real = drawTip; drawTip = () => {}; let now = 1e6; const FLASK = "Alchemist's Fire";
      const base = (o = {}) => { closeGeneric(); while (DLG) endDialogue(); FIGHT && endFight(); hideTip(); ENEMIES = []; DECOR = []; DOORS = []; SURF = {}; PITS = new Set(); busy = TURN_PENDING = false; AIM = null; Object.assign(G, { x: 24, y: 16, hp: 900, maxHp: 900, inv: {}, floor: 5, rests: 2, disengaged: false, powers: [], turnT: {}, xp: -1e9 }, o); VIS = computeFOV(24, 16); OPTS.tips = undefined; OPTS.tipsDone = {}; tipLast = -99; tipTurnN = 50; tipFloor = { f: 0, n: 0 }; };
      const see = (id, why) => { for (const t of TIPS) if (t.id !== id) OPTS.tipsDone[t.id] = 2; tipCheck(now += 300); ok(`${id}: ${why || 'shown'}`, TIP && TIP.id === id && document.getElementById('tip-note').textContent.length > 12 && !/undefined|null/.test(document.getElementById('tip-note').textContent)); shown.push(id); }, not = (id, why) => { hideTip(); tipLast = -99; tipCheck(now += 300); ok(`${id}: ${why}`, !TIP); }, gone2 = id => ok(id + ': learned by doing', !TIP && tipSeen(id) === 2);
      const fight = (id, dx, dy) => { const e = foe(id, dx, dy); beginFight(false, e); e.plan = { k: 'melee' }; refreshView(); return e; }; let e;
      base({ floor: 1 }); DOORS = [{ x: 26, y: 16, open: false }]; see('door'); ok('beside the door', TIP.at === DOORS[0]); tryMove(1, 0); await settled(); tryMove(1, 0); await settled(); gone2('door');
      base(); e = foe('ogre', 5, 0); see('ambush'); beginFight(true, e); gone2('ambush'); base(); foe('ogre', 9, 0); for (const t of TIPS) if (t.id !== 'ambush') OPTS.tipsDone[t.id] = 2; not('ambush', 'too far to matter');
      base(); fight('ogre', 4, 0); see('plan'); base(); e = fight('ogre', 2, 0); e.plan = { k: 'smash', dmg: '3d8+6', tiles: around(G, 1) }; refreshView(); see('step'); tryMove(-1, 0); await settled(); tryMove(-1, 0); await settled(); gone2('step');
      base({ inv: { 'Health Potion': 1 }, hp: 300 }); fight('ogre', 4, 0); see('potion'); useItem('Health Potion'); await settled(); gone2('potion'); base({ hp: 300 }); fight('ogre', 4, 0); for (const t of TIPS) if (t.id !== 'potion') OPTS.tipsDone[t.id] = 2; not('potion', 'none to drink');
      base(); e = fight('orc', 1, 0); SURF[K(26, 16)] = { k: 'fire', t: 9 }; see('shove'); tryShove(1, 0); await settled(); gone2('shove'); base(); fight('orc', 1, 0); for (const t of TIPS) if (t.id !== 'shove') OPTS.tipsDone[t.id] = 2; not('shove', 'nothing behind it');
      base({ inv: { [FLASK]: 1 } }); e = fight('orc', 4, 0); foe('orc', 5, 0).aware = true; see('flask'); throwItem(FLASK, e); await settled(); gone2('flask'); base(); fight('orc', 4, 0); foe('orc', 5, 0).aware = true; for (const t of TIPS) if (t.id !== 'flask') OPTS.tipsDone[t.id] = 2; not('flask', 'none to throw');
      base({ inv: { [FLASK]: 1 } }); e = fight('orc', 4, 0); SURF[K(28, 16)] = { k: 'oil' }; see('oil'); elementAt(28, 16, 'fire'); gone2('oil'); base({ inv: { [FLASK]: 1 } }); fight('orc', 4, 0); SURF[K(28, 16)] = SURF[K(24, 16)] = { k: 'oil' }; for (const t of TIPS) if (t.id !== 'oil') OPTS.tipsDone[t.id] = 2; not('oil', 'not while you stand in it');
      base({ inv: { 'Scroll of Lightning': 1 } }); fight('orc', 4, 0); SURF[K(28, 16)] = { k: 'water' }; see('water'); elementAt(28, 16, 'lightning'); gone2('water');
      base(); e = fight('orc', 1, 0); FIGHT.action = false; see('leave'); e.asleep = true; not('leave', 'not from the helpless'); base(); fight('orc', 4, 0); FIGHT.action = false; see('spare'); base({ hp: 300 }); see('rest'); shortRest(); await settled(); gone2('rest');
      ok('all twelve: ' + TIPS.map(t => t.id).filter(i => !shown.includes(i)), TIPS.every(t => shown.includes(t.id)));
      base({ hp: 300 }); const only = () => TIPS.forEach(t => { if (t.id !== 'rest') OPTS.tipsDone[t.id] = 2; }); only(); tipCheck(now += 300); tipCheck(now += 9000); ok('stays two turns', TIP); tipTurnN += 2; tipCheck(now += 300); ok('then goes', !TIP && tipSeen('rest') === 1); tipCheck(now += 300); ok('with room between', !TIP); tipTurnN += 19; tipCheck(now += 300); ok('and comes back once', TIP); tipTurnN += 2; tipCheck(now += 9000); tipTurnN += 19; tipCheck(now += 300); ok('no nagging', !TIP && tipSeen('rest') === 2);
      base({ hp: 300 }); only(); tipFloor = { f: '5/0', n: 2 }; tipCheck(now += 300); ok('two plain ones a floor', !TIP); G.floor = 6; tipCheck(now += 300); ok('and more on the next', TIP);
      base({ hp: 300 }); localStorage.setItem('dnd_achv', JSON.stringify({ lichslayer: 'x' })); tipCheck(now += 300); ok('none for a winner', !TIP); resetTips(); tipCheck(now += 300); ok('unless asked for', TIP); OPTS.tips = false; tipCheck(now += 300); ok('off is off', !TIP); localStorage.removeItem('dnd_achv'); drawTip = real; done(); return shown.length;
    }); assert(await p.evaluate(() => getComputedStyle(document.getElementById('tip-note')).pointerEvents === 'none' && document.getElementById('hint-box').classList.contains('hidden'))); return n + ' moments';
  },
  async 'safe and dangerous floor differ, whatever colours you see'({ open }) {
    const p = await arena(open, 0, { viewport: { width: 1000, height: 700 }, reducedMotion: 'reduce' }), cdp = await p.context().newCDPSession(p), out = [];
    const spots = await p.evaluate(() => { while (DLG) endDialogue(); OPTS.tips = false; OPTS.fought = true; const { foe } = kit(); beginFight(false, foe('orc', 6, 2)); ENEMIES[0].plan = { k: 'melee' }; refreshView(); updateCamera(); camX = tCamX; camY = tCamY; const o = { safe: [], bad: [] }; for (const k of VIEW.reach.keys()) { const [x, y] = XY(k); if (dist({ x, y }, G) > 1) (VIEW.danger.has(k) ? o.bad : o.safe).push([(x * TS - camX) * ZOOM, (y * TS - camY) * ZOOM, TS * ZOOM]); } return o; });
    assert(spots.safe.length > 5 && spots.bad.length > 5); await p.waitForTimeout(1800);
    for (const [type, least] of [['none', 28], ['deuteranopia', 24], ['protanopia', 22], ['tritanopia', 20], ['achromatopsia', 6]]) {
      await cdp.send('Emulation.setEmulatedVisionDeficiency', { type }); await p.waitForTimeout(100); const png = (await p.screenshot()).toString('base64');
      const d = await p.evaluate(async ([png, spots]) => { const im = new Image(); im.src = 'data:image/png;base64,' + png; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0);
        const lab = L => { const t = [0, 0, 0]; let n = 0; for (const [X, Y, s] of L) { if (X < 0 || Y < 0 || X + s > c.width || Y + s > c.height - 170) continue; const q = x.getImageData(X + 4, Y + 4, s - 8, s - 8).data; for (let i = 0; i < q.length; i += 4) { n++; for (let j = 0; j < 3; j++) t[j] += q[i + j]; } } const [r, g, b] = t.map(v => { v = v / n / 255; return v > .04045 ? ((v + .055) / 1.055) ** 2.4 : v / 12.92; }), f = v => v > .008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116, X = f((.4124 * r + .3576 * g + .1805 * b) / .95047), Y = f(.2126 * r + .7152 * g + .0722 * b), Z = f((.0193 * r + .1192 * g + .9505 * b) / 1.08883); return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)]; };
        const a = lab(spots.safe), b = lab(spots.bad); return Math.hypot(...a.map((v, i) => v - b[i])); }, [png, spots]); out.push(type + ' ' + d.toFixed(0)); assert(d >= least, `${type}: only ${d.toFixed(1)} apart`);
    } return out.join(', ');
  },
  async 'the bar holds ten, and the rest is one click away'({ open }) {
    const p = await arena(open, 5, { viewport: { width: 1366, height: 768 } }), bar = () => p.evaluate(() => BAR.map(i => SLOTS[i].name)), key = async k => { await p.keyboard.press(k); await p.waitForTimeout(60); };
    assert.strictEqual(await p.evaluate(() => { const c = G.cls; G.cls = CLASS_BY_ID.fighter; const sp = G.spells; G.spells = null; updateSidebar(); const n = document.querySelectorAll('[data-more]').length; G.cls = c; G.spells = sp; updateSidebar(); return n; }), 0, 'no tray while everything fits');
    const twins = await p.evaluate(() => { const bad = [], G0 = { ...G }; for (const c of CLASSES) { Object.assign(G, { cls: c, level: 17, classLevels: { [c.id]: 17 }, weapon: { ...c.weapon }, spells: c.spells ? [...c.spells] : null, powers: Object.keys(POWERS[c.id]), tools: { lantern: 1, bombs: 1, hook: 1 }, inv: { 'Health Potion': 1 } }); recalcFeats(); const seenIcons = {}; for (const s of slots()) { const u = iconURL(s.icon.replace(/\ufe0f/g, '')); if (!u) bad.push('no icon: ' + s.name); if (seenIcons[u]) bad.push(`${c.id}: ${seenIcons[u]} = ${s.name}`); seenIcons[u] = s.name; } } for (const k in ABIL_LABEL) if (/^(🪓|🏹|⚔ |🗡)/u.test(ABIL_LABEL[k])) bad.push(k + ' looks like a weapon'); Object.assign(G, G0); recalcFeats(); return bad; }); assert.deepStrictEqual(twins, [], 'no two alike');
    await p.evaluate(() => { const { foe } = kit(); OPTS.tips = false; G.level = 17; G.classLevels = { cleric: 17 }; G.path = { cleric: 'war' }; G.powers = ['Flame Strike', 'Spirit Guardians', 'Life Ward']; recalcFeats(); G.slots = G.maxSlots = 13; G.tools = { lantern: true, bombs: true, hook: true }; Object.keys(ITEMS).filter(k => /throw|scroll/.test(ITEMS[k].use)).slice(0, 5).forEach(k => G.inv[k] = 1); beginFight(false, foe('ogre', 4, 0)); updateSidebar(); });
    const first = await bar(), all = await p.evaluate(() => SLOTS.map(s => s.name)); assert.strictEqual(first.length, 10); assert(all.length > 20); for (const n of ['Sacred Flame', 'Health Potion', 'Guiding Bolt', 'Healing Word', 'Flame Strike', 'Spirit Guardians', 'Life Ward']) assert(first.includes(n), n + ' belongs on the bar');
    const rows = await p.evaluate(() => new Set([...document.querySelectorAll('#hud-acts .slot2')].map(b => b.offsetTop)).size); assert.strictEqual(rows, 1, 'one row');
    await key('v'); assert.deepStrictEqual((await p.locator('#hud-tray .tn').allTextContents()).sort(), all.filter(n => n !== 'Pack').sort(), 'the tray has everything but the pack, which is always on the bar'); assert(await p.evaluate(() => { const r = document.getElementById('hud-tray').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.top >= 0; }));
    await p.locator('.trw', { hasText: 'Hookshot' }).locator('.pin').click(); let now = await bar(); assert(now.includes('Hookshot') && now.length === 10, 'pinned'); await p.locator('.trw', { hasText: 'Flame Strike' }).locator('.pin').click(); assert(!(await bar()).includes('Flame Strike'), 'sent away'); assert.strictEqual(await p.evaluate(() => TRAY), 'all', 'and it stays open');
    now = await bar(); await key('Escape'); assert.strictEqual(await p.evaluate(() => TRAY), null); await key(String((now.indexOf('Hookshot') + 1) % 10)); assert.strictEqual(await p.evaluate(() => AIM && AIM.name), 'hook', 'number keys follow the bar'); await key('Escape');
    await key('v'); await p.locator('.tr', { hasText: 'Flame Strike' }).click(); assert.deepStrictEqual(await p.evaluate(() => [AIM.name, TRAY, document.querySelector('[data-more]').classList.contains('on')]), ['Flame Strike', null, true]); await key('Escape');
    await p.evaluate(() => saveGame()); await p.reload(); await p.waitForTimeout(400); await p.evaluate(() => { loadGame(); }); assert.deepStrictEqual(await bar(), now, 'remembered'); await p.evaluate(() => { while (DLG) endDialogue(); busy = false; }); await key('v'); await p.click('[data-unpin]'); assert.deepStrictEqual(await bar(), first, 'back to the usual');
    await key('Escape'); await p.evaluate(() => { OPTS.tips = false; ENEMIES = []; endFight(); }); assert.strictEqual(await p.locator('#hud-acts .slot2', { has: p.locator('.sn2') }).count() > 0, true); assert.strictEqual(await p.evaluate(() => document.querySelector(`[data-i="${SLOTS.findIndex(s => s.id === 'rest')}"]`) !== null), true, 'rest has its own place'); return `${all.length} things, 10 on the bar`;
  },
  async 'the More tray never sticks, and the pack stays on the bar'({ open }) {
    const p = await arena(open, 5, { viewport: { width: 1366, height: 768 } }), key = async k => { await p.keyboard.press(k); await p.waitForTimeout(60); }, bad = [], ok = (n, v) => { if (!v) bad.push(n); };
    const shown = () => p.evaluate(() => getComputedStyle(document.getElementById('hud-tray')).display !== 'none'), pack = () => p.locator('#hud-acts [aria-label^="Pack"]').count(), resize = async (width, height) => { await p.setViewportSize({ width, height }); await p.waitForTimeout(150); };
    await p.evaluate(() => { OPTS.tips = false; G.level = 17; G.classLevels = { cleric: 17 }; G.path = { cleric: 'war' }; G.powers = ['Flame Strike', 'Spirit Guardians', 'Life Ward']; recalcFeats(); G.slots = G.maxSlots = 13; G.tools = { lantern: true, bombs: true, hook: true }; Object.keys(ITEMS).filter(k => /throw|scroll/.test(ITEMS[k].use)).slice(0, 5).forEach(k => G.inv[k] = 1); G.bar = { pack: false }; updateSidebar(); });
    ok('the pack is on the bar, even if once sent away', await pack() === 1); ok('beside ten others', await p.evaluate(() => BAR.length === 10 && !BAR.some(i => SLOTS[i].id === 'pack')));
    ok('one row', await p.evaluate(() => new Set([...document.querySelectorAll('#hud-acts .slot2')].map(b => b.offsetTop)).size) === 1);
    await p.click('[data-more]'); ok('opens', await shown()); await p.locator('.tr', { hasText: 'Flame Strike' }).click(); ok('picking puts it away', !await shown()); await key('Escape');
    await p.click('[data-more]'); ok('opens again', await shown()); await p.click('[data-more]'); ok('More shuts it', !await shown());
    await key('v'); await p.mouse.click(300, 300); ok('a click outside shuts it', !await shown());
    await key('v'); await resize(700, 800); ok('shut on a small window', !await shown()); await p.click('[data-g="Items"]'); ok('a group opens', await shown()); ok('as a group, not as More', await p.evaluate(() => !document.getElementById('hud-tray').classList.contains('all'))); await resize(1366, 768); ok('shut on a large window', !await shown());
    await key('v'); await p.evaluate(() => { G.inv = {}; G.tools = {}; G.powers = []; G.spells = []; G.bar = null; updateSidebar(); }); ok('nothing left for More', await p.locator('[data-more]').count() === 0); ok('so its tray goes too', !await shown());
    ok('the pack is still there', await pack() === 1); await p.click('#hud-acts [aria-label^="Pack"]'); ok('and opens', await p.evaluate(() => overlayOpen()));
    assert.deepStrictEqual(bad, []);
  },
  async 'the daily is one dungeon, however you play it'({ open }) {
    const play = async (o = {}) => {
      const p = await open('v2.html', o.view); await newHero(p, o.cls || 0, o.race || 0, '#btn-daily');
      const all = await p.evaluate(async o => {
        const shot = () => JSON.stringify([MAP, ENEMIES.filter(e => !e.mini).map(e => [e.id, e.x, e.y, e.name, o.hard ? 0 : e.maxHp]), DOORS.filter(d => !d.pz).map(d => [d.x, d.y]), ITEMS_ON.filter(i => i.name !== 'Small Key').map(i => [i.name, i.x, i.y, i.amt]), TRAPS.map(t => [t.x, t.y, t.type]), DECOR.filter(d => !d.pz && !/wolfcage|pz/.test(d.type)).map(d => [d.type, d.x, d.y]), SECRETS.map(s => [s.x, s.y, s.kind]), [...PITS]]), shop = () => { G.metMerchant = true; G.gold = 0; showShop(() => {}); const t = [...document.querySelectorAll('#generic-panel [data-buy]:not([data-buy="__rest"])')].map(h => h.getAttribute('aria-label').replace(', upgrade', '')).join(); closeGeneric(); busy = false; return t; };
        while (DLG) endDialogue(); layPuzzles = () => {}; const out = []; for (let f = 1; f <= 10; f++) { for (let i = 0; i < (o.dice || 0) + f * (o.dice ? 1 : 0); i++) RAND(); if (o.wolf && f === 3) PET = { name: 'Ash', hp: 9, maxHp: 9, ac: 9, atk: 1, dmg: '1d4', x: G.x, y: G.y }; if (o.hard) G.diff = 'hard'; loadFloor(f); while (DLG) endDialogue(); out.push(shot()); if (f < 10 && !o.hard) out.push(shop()); }
        return out;
      }, o); await p.context().close(); return all;
    };
    const [base, dice, other, hard] = await Promise.all([play(), play({ dice: 7 }), play({ cls: 4, race: 2, wolf: true, dice: 3, view: { viewport: { width: 700, height: 500 } } }), play({ hard: true, dice: 1 })]);
    base.forEach((s, i) => { const where = i % 2 ? `the shop after floor ${(i + 1) / 2}` : `floor ${i / 2 + 1}`; assert(s === dice[i], where + ' changes with the dice'); assert(s === other[i], where + ' changes with the hero'); });
    const strip = s => JSON.stringify(JSON.parse(s).map((v, i) => i === 1 ? v.map(e => e.slice(0, 4)) : v)).replace(/Vial of Revive/g, 'Greater Potion'); /* Hardcore has no revives */ base.filter((s, i) => i % 2 === 0).forEach((s, i) => assert(strip(s) === strip(hard[i]), `floor ${i + 1} differs on Hardcore`)); assert(new Set(base).size === base.length, 'floors differ from one another');
    const p = await open('v2.html'); await newHero(p, 0, 0, '#btn-daily'); const r = await p.evaluate(async () => { while (DLG) endDialogue(); const day = todaySeed, real = Date; const map = () => { loadFloor(5); return JSON.stringify([MAP, ENEMIES.map(e => [e.id, e.x])]); }, a = map(), n = runShareText('died').split('\n')[0]; todaySeed = () => day() + 1; const b = map(), n2 = runShareText('died').split('\n')[0]; G.daily = todaySeed(); const c = map(); G.daily = day(); saveGame(); todaySeed = day; const x = [RAND(), RAND()]; loadFloor(5); const y = [RAND(), RAND()]; return [a === b, n === n2, a !== c, x.join() !== y.join()]; });
    assert.deepStrictEqual(r, [true, true, true, true], 'keeps its day past midnight; another day is another dungeon; the dice stay free'); await p.reload(); await p.waitForTimeout(400); assert.strictEqual(await p.evaluate(() => { loadGame(DAILY_KEY); const a = JSON.stringify(MAP); loadFloor(5); return a === JSON.stringify(MAP); }), true, 'and after coming back'); return '10 floors and 9 shops, four ways';
  },
  async 'a crowd walks together, along the floor'({ open }) {
    const p = await arena(open, 0);
    const r = await p.evaluate(async () => {
      const { ok, done, foe } = kit(); G.x = G.rx = 16; G.y = G.ry = 16; VIS = Array.from({ length: MH }, () => Array(MW).fill(true)); const L = [0, 1, 2, 3, 4, 5].map(i => foe('orc', 17, i - 3)); MAP[14][30] = MAP[15][30] = MAP[16][30] = T.WALL; beginFight(false, L[0]); L.forEach(e => { e.aware = true; e.plan = { k: 'melee' }; e.rx = e.x; e.ry = e.y; }); const from = L.map(e => [e.x, e.y]);
      const t0 = performance.now(); endTurn(); let off = 0, moving = 0, most = 0; while ((busy || TURN_PENDING) && performance.now() - t0 < 9000) { await new Promise(requestAnimationFrame); const M = L.filter(e => e.trail && e.trail.length); most = Math.max(most, M.length); for (const e of M) { moving++; if (Math.min(Math.abs(e.rx - Math.round(e.rx)), Math.abs(e.ry - Math.round(e.ry))) > .02) off++; } } const t = performance.now() - t0;
      const steps = L.reduce((s, e, i) => s + mdist(e, { x: from[i][0], y: from[i][1] }), 0); ok('they walked: ' + steps, steps >= 18); ok('together: ' + most, most >= 4); ok('along the floor, not across it: ' + off + ' of ' + moving, moving > 5 && off === 0); ok(`sooner than one by one: ${Math.round(t)} ms for ${steps} steps`, t < steps * TILE_MS * .8); ok('and all are where they should be', L.every(e => !e.trail && lag(e) === 0));
      // a blow never lands before the one who strikes it has arrived
      ENEMIES = []; FIGHT = null; G.hp = G.maxHp = 9000; const o = foe('orc', 5, 0); o.atk = 99; o.rx = o.x; o.ry = o.y; beginFight(false, o); o.plan = { k: 'melee' }; let gap = null; const dp = damagePlayer; damagePlayer = d => { gap = gap ?? Math.max(Math.abs(o.rx - o.x), Math.abs(o.ry - o.y)); dp(d); }; endTurn(); for (let i = 0; i < 300 && (busy || TURN_PENDING); i++) await new Promise(r => setTimeout(r, 10)); damagePlayer = dp; ok('arrives, then strikes: ' + gap, gap !== null && gap <= 1); done(); return `${steps} steps in ${Math.round(t)} ms`;
    }); return r;
  },
  async 'every deed says what it asks, on a phone too'({ open }) {
    const p = await open('v2.html', { ...devices['iPhone 13'], defaultBrowserType: undefined }); await p.evaluate(() => { localStorage.setItem('dnd_achv', JSON.stringify({ first_blood: '2026-01-01' })); localStorage.setItem('dnd_stats', JSON.stringify({ goblinKills: 7, dragonKills: 99 })); document.getElementById('btn-hall').click(); }); await p.waitForTimeout(200);
    const r = await p.evaluate(() => { const D = [...document.querySelectorAll('.deed')]; return { n: D.length, all: ACHV.length, missing: ACHV.filter(a => !D.some(d => d.innerText.includes(a.desc))).map(a => a.id), small: D.filter(d => [...d.querySelectorAll('b,p')].some(e => parseFloat(getComputedStyle(e).fontSize) < 14)).length, first: D[0].innerText, wide: document.documentElement.scrollWidth <= innerWidth && D.every(d => d.getBoundingClientRect().right <= innerWidth), text: document.getElementById('generic-panel').innerText }; });
    assert.deepStrictEqual([r.n, r.missing, r.small, r.wide], [r.all, [], 0, true]); assert.match(r.first, /First Blood/); assert.match(r.text, /7 of 25/); assert.match(r.text, /5 of 5/);
  },
  async 'no run is lost without asking'({ open }) {
    const p = await open('v2.html'), back = async () => { await p.reload(); await p.waitForTimeout(400); }, held = k => p.evaluate(k => { const r = runIn(k === 'daily' ? DAILY_KEY : SAVE_KEY); return r && r.name; }, k), make = async (name, start = '#btn-begin') => { await p.click(start); await p.waitForTimeout(100); if (await p.$('#generic-overlay.open [data-run="new"]')) await p.click('[data-run="new"]'); await p.evaluate(n => { const pick = (g, i) => document.querySelectorAll(`#${g}-grid .pcard`)[i].click(); pick('gender', 0); pick('race', 0); pick('class', 0); document.getElementById('hero-name').value = n; document.getElementById('btn-start').click(); while (DLG) endDialogue(); }, name); await p.waitForTimeout(150); };
    await make('Mira'); await p.evaluate(() => { G.level = 12; loadFloor(8); while (DLG) endDialogue(); saveGame(); }); await back();
    await p.click('#btn-begin'); assert.match(await p.textContent('#generic-panel'), /Continue with Mira.*Level 12 Fighter, on floor 8.*ends Mira's run for good/s); await p.click('#run-close'); assert.strictEqual(await p.evaluate(() => getComputedStyle(document.getElementById('s-title')).display !== 'none' && !overlayOpen()), true, 'back means back');
    await p.click('#btn-begin'); await p.click('[data-run="new"]'); await p.waitForTimeout(100); assert.strictEqual(await held(), 'Mira', 'still there while you choose'); await back(); assert.strictEqual(await held(), 'Mira');
    await p.click('#btn-begin'); await p.keyboard.press('1'); await p.waitForTimeout(400); assert.deepStrictEqual(await p.evaluate(() => [G.name, G.floor, G.level]), ['Mira', 8, 12], 'continue continues'); await back();
    await make('Dale', '#btn-daily'); assert.deepStrictEqual([await held(), await held('daily')], ['Mira', 'Dale'], 'a daily has its own place'); await back(); assert.match(await p.textContent('#btn-daily'), /Continue daily/); await p.click('#btn-daily'); await p.click('[data-run="on"]'); await p.waitForTimeout(300); assert.deepStrictEqual(await p.evaluate(() => [G.name, !!G.daily]), ['Dale', true]);
    await p.evaluate(() => { G.hp = 0; doom(); }); await p.waitForTimeout(100); assert.deepStrictEqual([await held(), await held('daily')], ['Mira', null], 'and dying in it ends only it'); await back();
    await make('Bram'); assert.strictEqual(await held(), 'Bram', 'said yes, so replaced'); await back();
    // an unfinished daily from before the two were parted
    await p.evaluate(() => { const d = JSON.parse(localStorage.getItem(SAVE_KEY)); d.g.daily = true; localStorage.setItem(SAVE_KEY, JSON.stringify(d)); }); await back(); assert.deepStrictEqual([await held(), await held('daily')], [null, 'Bram']);
    for (const bad of ['{not json', '{"v":1,"g":{}}', '{"v":1,"g":{"name":"X","cls":"fighter","floor":3}}']) { await p.evaluate(b => { localStorage.setItem(SAVE_KEY, b); }, bad); await back(); assert.strictEqual(await p.evaluate(() => document.getElementById('btn-continue').offsetParent), null, 'a broken save offers nothing'); }
  },
  async 'where nothing can be saved, it says so'({ open }) {
    for (const [how, code] of [['refuses to store', () => { Storage.prototype.setItem = () => { throw new DOMException('no', 'QuotaExceededError'); }; }], ['refuses any access', () => { Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('no', 'SecurityError'); } }); }]]) {
      const c = await open('v2.html'), p = await c.context().newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); await p.addInitScript(code); await p.goto(c.url()); await p.waitForTimeout(400);
      assert.match(await p.innerText('#save-note'), /not letting the game save/, how); await newHero(p); await p.evaluate(() => { while (DLG) endDialogue(); ENEMIES = []; saveGame(); saveGame(); });
      assert.strictEqual(await p.evaluate(() => [...document.querySelectorAll('.msg')].filter(m => /not letting the game save/.test(m.textContent)).length), 1, how + ': said once in the dungeon'); await p.evaluate(() => { tryMove(1, 0); openInventory(); closeGeneric(); openSettings(); closeGeneric(); });
      assert.strictEqual(await p.evaluate(() => { const e = new Event('beforeunload', { cancelable: true }); dispatchEvent(e); return e.defaultPrevented; }), true, how + ': asks before you leave'); assert.deepStrictEqual(errs, [], how); await p.close({ runBeforeUnload: false });
    }
    const p = await open('v2.html'); assert.strictEqual(await p.evaluate(() => getComputedStyle(document.getElementById('save-note')).display), 'none'); await newHero(p); assert.deepStrictEqual(await p.evaluate(() => { const e = new Event('beforeunload', { cancelable: true }); dispatchEvent(e); return [e.defaultPrevented, SAVES]; }), [false, true], 'and otherwise keeps quiet');
    await p.evaluate(() => { while (DLG) endDialogue(); Storage.prototype.setItem = () => { throw new Error('full'); }; saveGame(); }); assert.match(await p.innerText('#msg-log'), /not letting the game save/, 'also when the room runs out midway');
  },
  async 'two tabs cannot quietly undo each other'({ open }) {
    const p = await open('v2.html'); await newHero(p); await p.evaluate(() => { while (DLG) endDialogue(); G.name = 'Mira'; G.level = 9; ENEMIES = []; saveGame(); }); const q = await p.context().newPage(); await q.goto(p.url()); await q.waitForTimeout(400); const note = t => t.evaluate(() => getComputedStyle(document.getElementById('tab-note')).display !== 'none'), kept = () => p.evaluate(() => runIn(SAVE_KEY));
    await q.click('#btn-continue'); await q.waitForTimeout(300); await q.evaluate(() => { while (DLG) endDialogue(); ENEMIES = []; G.gold = 555; saveGame(); }); for (let i = 0; i < 40 && !(await note(p)); i++) await p.waitForTimeout(100); assert.deepStrictEqual([await note(p), await note(q)], [true, false], 'the older tab is told');
    await p.evaluate(() => { G.gold = 1; saveGame(); clearSave(); }); assert.strictEqual((await kept()).gold, 555, 'and saves nothing'); const at = await p.evaluate(() => [G.x, G.y]); for (const k of 'wasd') await p.keyboard.press(k); await p.waitForTimeout(150); assert.deepStrictEqual(await p.evaluate(() => [G.x, G.y]), at, 'nor plays on');
    await p.click('#tab-here'); for (let i = 0; i < 40 && !(await note(q)); i++) await q.waitForTimeout(100); assert.deepStrictEqual([await note(p), await note(q), (await kept()).gold], [false, true, 1], 'unless you take it back');
    await p.evaluate(() => { doom(); }); await q.waitForTimeout(150); await q.click('#tab-here'); await q.waitForTimeout(200); await q.evaluate(() => { gameOver = false; }); assert.strictEqual((await kept()).name, 'Mira');
  },
  async 'a phone on its side keeps its view'({ open }) {
    const out = []; for (const d of ['iPhone 13', 'iPhone SE', 'Pixel 5']) {
      const t = await open('v2.html', { ...devices[d + ' landscape'], defaultBrowserType: undefined }); assert.deepStrictEqual(await t.evaluate(() => { for (const [i, w] of [['btn-continue', '▶ Continue — Mira · Floor 8 · Lv 12'], ['btn-winner', 'New Game+2 with Mira']]) { const b = document.getElementById(i); b.style.display = ''; b.textContent = w; } SAVES = false; showSaving(); return [...document.querySelectorAll('#s-title h1,#s-title .btn,#save-note')].filter(e => { const r = e.getBoundingClientRect(); return r.top < 0 || r.bottom > innerHeight || r.left < 0 || r.right > innerWidth; }).map(e => e.id || e.tagName); }), [], d + ': the title screen');
      const p = await arena(open, 5, { ...devices[d + ' landscape'], defaultBrowserType: undefined }); await p.evaluate(() => { const { foe } = kit(); OPTS.tips = false; G.level = 17; G.classLevels = { cleric: 17 }; G.path = { cleric: 'light' }; G.powers = ['Flame Strike', 'Hold Foe', 'Life Ward']; recalcFeats(); G.slots = G.maxSlots = 13; G.tools = { lantern: true, bombs: true, hook: true }; Object.keys(ITEMS).filter(k => /throw|scroll/.test(ITEMS[k].use)).forEach(k => G.inv[k] = 1); beginFight(false, foe('ogre', 3, 0)); updateSidebar(); }); await p.waitForTimeout(150);
      const m = await p.evaluate(() => { const box = e => e.getBoundingClientRect(), hud = box(document.getElementById('hud')), B = [...document.querySelectorAll('#hud-face,#hud-hp,#hud-res>div,#hud-acts button,#btn-end')].map(e => [e.id || e.textContent, box(e)]), bad = []; for (const [n, r] of B) { if (r.left < 0 || r.right > innerWidth || r.bottom > innerHeight) bad.push(n + ' off screen'); for (const [k, s] of B) if (k !== n && r.left < s.right - 1 && s.left < r.right - 1 && r.top < s.bottom - 1 && s.top < r.bottom - 1) bad.push(n + ' over ' + k); } return { bad, bar: hud.height, of: innerHeight, tall: Math.min(...[...document.querySelectorAll('#hud-acts button,#btn-end')].map(e => box(e).height)) }; });
      assert.deepStrictEqual(m.bad, [], d); assert(m.bar < m.of * .28, `${d}: the bar takes ${m.bar} of ${m.of}`); assert(m.tall >= 44, d + ': buttons too low to tap'); out.push(`${d} ${Math.round(m.bar)}/${m.of}`);
      for (const g of ['Spells', 'Skills', 'Items']) { await p.click(`[data-g="${g}"]`); await p.waitForTimeout(60); assert(await p.evaluate(() => { const t = document.getElementById('hud-tray').getBoundingClientRect(); return t.top >= 0 && t.left >= 0 && t.right <= innerWidth && t.bottom <= document.querySelector('#hud-acts button').getBoundingClientRect().top + 1; }), `${d}: ${g} tray`); await p.click(`[data-g="${g}"]`); }
    } return out.join(', ');
  },
  async 'panels own the keyboard'({ open }) {
    const p = await open('v2.html'); await newHero(p); await p.keyboard.press('e');
    const at = await p.evaluate(() => [G.x, G.y]); for (const k of 'wasd') await p.keyboard.press(k); await p.waitForTimeout(150);
    assert.deepStrictEqual(await p.evaluate(() => [G.x, G.y]), at); await p.keyboard.press('Escape'); assert.strictEqual(await p.evaluate(() => overlayOpen()), false);
  },
  async 'taps land on the right tile, on phone and desktop'({ open }) {
    for (const o of [{}, { ...devices['iPhone 13'], defaultBrowserType: undefined }, { viewport: { width: 2200, height: 1300 } }]) {
      const p = await open('v2.html', o); await newHero(p);
      const t = await p.evaluate(() => { ENEMIES = []; TRAPS = []; ITEMS_ON = []; DECOR = []; DOORS = []; SURF = {}; camX = tCamX; camY = tCamY; const [a, b] = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([a, b]) => passable(G.x + a, G.y + b)); const r = canvas.getBoundingClientRect(); return { x: G.x + a, y: G.y + b, px: r.left + ((G.x + a + .5) * TS - camX) * ZOOM, py: r.top + ((G.y + b + .5) * TS - camY) * ZOOM }; });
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
  async 'quick start rolls a random hero and goes straight in'({ open }) {
    const p = await open('v2.html'), seen = new Set();
    const quick = (start, setup = '') => p.evaluate(([s, code]) => {
      document.querySelector(s).click(); eval(code); document.getElementById('btn-quick').click();
      const out = { inGame: getComputedStyle(document.getElementById('s-game')).display !== 'none' && getComputedStyle(document.getElementById('s-create')).display === 'none', name: G.name, kind: [G.race.id, G.cls.id, G.gender].join(), diff: G.diff, daily: G.daily, floor: G.floor, map: JSON.stringify(MAP) };
      return out;
    }, [start, setup]);
    await p.addInitScript(() => { for (const k of ['dreadlich_v2_save', 'dreadlich_v2_daily']) localStorage.removeItem(k); });
    for (let i = 0; i < 12; i++) {
      const h = await quick('#btn-begin'); seen.add(h.kind);
      assert(h.inGame && h.floor === 1 && h.name && h.name !== 'Adventurer', JSON.stringify({ ...h, map: 0 })); assert.strictEqual(h.diff, 'normal');
      await p.reload(); await p.waitForTimeout(200);
    }
    assert(seen.size > 3, 'heroes barely vary: ' + [...seen].join(' '));
    // a name or difficulty already chosen is kept
    const mine = await quick('#btn-begin', "document.getElementById('hero-name').value='Bram';document.querySelectorAll('#diff-grid .pcard')[2].click()");
    assert.deepStrictEqual([mine.name, mine.diff], ['Bram', 'hard']);
    // the daily dungeon stays the same for everyone, whoever the dice pick
    await p.reload(); await p.waitForTimeout(200); const a = await quick('#btn-daily'); await p.reload(); await p.waitForTimeout(200); const b = await quick('#btn-daily');
    assert(a.daily && a.map === b.map, 'the daily dungeon changed');
    return seen.size + ' different heroes in 12';
  },
  async 'the main link opens v2'({ open }) {
    const p = await open(''); await p.waitForURL('**/v2.html');
  },
  async 'every sound the game asks for exists'() {
    const { fx } = new Function(fs.readFileSync(path.join(ROOT, 'v2/sounds.js'), 'utf8') + ';return SOUNDS')(), src = fs.readdirSync(path.join(ROOT, 'v2')).filter(f => f.endsWith('.js') && !/^sounds?\.js$/.test(f)).map(f => fs.readFileSync(path.join(ROOT, 'v2', f), 'utf8')).join('\n');
    const ids = [...src.matchAll(/hear\('([\w-]+)'/g), ...src.matchAll(/sfx\([^;\n]*?\{id:'([\w-]+)'/g)].map(m => m[1]), v = fs.readFileSync(path.join(ROOT, 'v2/voices.js'), 'utf8'), beasts = [...new Set([...v.match(/BEAST=\{(.*?)\}/)[1].matchAll(/:'(\w+)'/g)].map(m => m[1])), 'dragon'];
    ids.push(...[...v.match(/HEARD=\{([\s\S]*?)\}/)[1].matchAll(/:'([\w-]+)'/g)].map(m => m[1]), ...[...v.match(/BLOWS=\{(.*?)\}/)[1].matchAll(/:'(\w+)'/g)].map(m => m[1]));
    beasts.forEach(b => ids.push(...['notice', 'attack', 'hurt', 'die'].map(a => `${b}-${a}`))); ['fire', 'frost', 'lightning', 'acid', 'poison', 'necrotic', 'arcane', 'holy'].forEach(e => ids.push(e + '-cast', e + '-hit'));
    assert.deepStrictEqual([...new Set(ids)].filter(i => !fx[i]), []); assert(!/\b(RAND|rnd|R0)\(/.test(v.replace(/\/\/.*/g, '') + fs.readFileSync(path.join(ROOT, 'v2/sound.js'), 'utf8')), 'sound draws from the seeded numbers');
    return new Set(ids).size + ' sounds';
  },
  async 'a fight is heard: weapon, foe, spell, place and music'({ open }) {
    const p = await arena(open, 0); await p.mouse.click(5, 5);
    await p.waitForFunction(() => SND.on && SND.state().ready > 200, null, { timeout: 30000 });
    const r = await p.evaluate(async () => {
      const { ok, done, settled, foe } = kit(), heard = [], play = SND.play; SND.play = (id, o) => { heard.push([id, o || {}]); return play(id, o); };
      const got = id => heard.find(h => h[0] === id), wait = t => new Promise(r => setTimeout(r, t));
      WALK = null; await settled(); G.x = G.rx = 24; G.y = G.ry = 16; VIS = computeFOV(24, 16); // the click that woke the sound also sent the hero walking
      soundtrack(); ok('explore: ' + SND.state().theme, SND.state().theme === 'stone' && SND.state().bed === 'stone');
      const real = rnd; tryMove(1, 0); await settled(); ok('step', got('step-stone'));
      G.stats.dex = 10; const e = foe('skeleton', -4, 0); e.aware = false; noticeCheck(); await wait(50); ok('notice', got('skeleton-notice') && got('skeleton-notice')[1].pan < 0); ok('alarm', got('alarm'));
      soundtrack(); ok('combat: ' + SND.state().theme, SND.state().theme === 'combat');
      G.weapon = { name: 'Greataxe', dmg: '1d12', abil: 'str' }; strikeSound(e, true, G.weapon); ok('axe and crit', got('axe') && got('crit')); damageEnemy(e, 1, 'physical'); ok('hurt', got('skeleton-hurt'));
      heard.length = 0; busy = false; G.hp = G.maxHp; await new Promise(r => enemyAttack(e, r)); ok('its attack', got('skeleton-attack'));
      heard.length = 0; damagePlayer(3); ok('you are hurt', heard.some(h => /^hero-[mf]-hurt$/.test(h[0])));
      landSpell('Fireball', SPELLS.Fireball, e); ok('fireball', got('explosion')); damageEnemy(e, 9999, 'fire'); ok('death', got('skeleton-die'));
      FIGHT = null; SURF[G.x + ',' + G.y] = { k: 'water' }; ok('water', stepOn() === 'step-water'); SURF = {};
      const d = foe('reddragon', 3, 0); d.aware = true; heard.length = 0; FIGHT = { move: 5 }; d.plan = { k: 'breath' }; breathIn(d); ok('breath', got('dragon-inhale')); soundtrack(); ok('boss', SND.state().theme === 'boss');
      ENEMIES = []; const l = foe('lich', 3, 0); l.aware = true; soundtrack(); ok('lich', SND.state().theme === 'lich'); ENEMIES = []; FIGHT = null;
      soundtrack(); ok('and back', SND.state().theme === 'stone'); G.metMerchant = true; busy = false; showShop(() => {}); soundtrack(); ok('merchant ' + SND.state().theme, SND.state().theme === 'shop'); closeGeneric();
      gameOver = true; soundtrack(); ok('silence', SND.state().theme === null); done(); return SND.state().failed;
    }); assert.deepStrictEqual(r, []);
  },
  async 'mute and the three sliders are remembered'({ open }) {
    const p = await open('v2.html'); await p.click('#btn-opts');
    await p.evaluate(() => { const set = (i, v) => { const e = document.getElementById(i); e.value = v; e.oninput({ target: e }); }; set('opt-music', 80); set('opt-bed', 20); set('opt-sfx', 25); document.getElementById('opt-mute').click(); });
    const s = await p.evaluate(() => SND.state()); assert(s.muted); assert.deepStrictEqual(Object.values(s.level).map(v => +v.toFixed(2)), [.8, .5, .2]);
    await p.reload(); await p.waitForTimeout(300); await p.mouse.click(5, 5); const t = await p.evaluate(() => [soundOn, SND.state().muted, OPTS.bed, Math.round(OPTS.music * 100)]); assert.deepStrictEqual(t, [false, true, .2, 32]);
    await p.evaluate(() => setSound(true)); assert.strictEqual(await p.evaluate(() => SND.state().muted), false);
  },
  async 'music that has stopped is let go, and the way back is kept'({ open }) {
    const p = await open('v2.html'); await p.mouse.click(5, 5); await p.waitForFunction(() => SND.on);
    const r = await p.evaluate(async () => {
      const out = []; for (const [m, b] of [['title', null], ['stone', 'stone'], ['combat', 'stone'], ['stone', 'stone'], ['shop', 'stone'], ['fungal', 'fungal'], ['boss', 'fungal'], ['ember', 'ember'], ['lich', 'sanctum']]) {
        SND.music(m); SND.bed(b); for (let i = 0; i < 100 && !SND.state().themePlaying; i++) await new Promise(r => setTimeout(r, 50)); const s = SND.state(); out.push([m, s.themePlaying, s.themesHeld <= 2, s.bedsHeld <= 1]); } return out; });
    assert.deepStrictEqual(r.filter(q => !(q[1] && q[2] && q[3])), []);
  },
  async 'the makers of the sounds are credited in the game'({ open }) {
    const p = await open('v2.html', { ...devices['iPhone SE'], defaultBrowserType: undefined }); await p.evaluate(() => openSettings()); await p.tap('#opt-credits');
    const t = await p.evaluate(() => { const q = document.getElementById('generic-panel'); return [q.innerText, [...q.querySelectorAll('a')].map(a => a.href), q.scrollWidth <= q.clientWidth]; });
    for (const w of ['Brandon Morris', 'Justin Jacobs', 'rubberduck', 'Holly Daniel', 'remaxim', 'Clint Bellanger', 'cynicmusic', 'Kenney', 'Freedoom']) assert(t[0].includes(w), w + ' is not credited');
    assert(t[1].includes('https://creativecommons.org/licenses/by-sa/3.0/')); assert(t[2], 'too wide'); await p.tap('#cr-back'); assert(await p.isVisible('#opt-close'));
  },
  async 'portraits stop being painted once their screen is left'({ open }) {
    const p = await open('v2.html'); await newHero(p); await p.evaluate(() => { while (DLG) endDialogue(); ENEMIES = []; WARM = []; });
    await p.waitForFunction(() => !SITTERS.some(sitting)); const n = await p.evaluate(() => SITTERS.length); await p.waitForTimeout(1200);
    assert.strictEqual(await p.evaluate(() => SITTERS.length), n); assert.deepStrictEqual(await p.evaluate(() => [...JOBS.values()].filter(j => j.q && /^hero/.test(j.k)).map(j => j.k)), [], 'a half-painted portrait is still held');
  },
  async 'without the recordings, the old sounds still play'({ open }) {
    const p = await open('v2.html'); await p.route('**/v2/audio/**', r => r.abort()); await p.mouse.click(5, 5); await p.waitForTimeout(600);
    const n = await p.evaluate(() => { let n = 0; const t = tone; tone = (...a) => { n++; return t(...a); }; sfx('click'); sfx('spell', { id: 'frost-cast' }); hear('kill'); return n; }); assert(n >= 2, 'beeps: ' + n);
  },
  // ── THE FALLEN ──
  async 'fallen: a death is kept with its gear'({ open }) {
    const p = await open('v2.html'); await newHero(p, 1, 2);
    const r = await p.evaluate(CLEAR).then(() => p.evaluate(() => {
      const sh = makeVariant('Tower Shield', 'legendary'), start = G.weapon.name; G.name = 'Bram'; G.floor = 4; G.equip.helm = 'Iron Helm'; G.equip.shield = sh; LAST_HIT = 'an Ogre'; doom();
      const f = fallenOn(4); return { f, sh, start, race: G.race.id, cls: G.cls.id, sex: G.gender, diff: G.diff };
    }));
    assert(r.f); const f = r.f; assert.deepStrictEqual([f.name, f.race, f.cls, f.sex, f.diff, f.floor, f.by], ['Bram', r.race, r.cls, r.sex, r.diff, 4, 'an Ogre']);
    assert.deepStrictEqual(f.prizes, [r.sh, 'Iron Helm']); assert.strictEqual(f.look.shield, r.sh); assert.strictEqual(f.look.helm, 'Iron Helm'); assert.strictEqual(f.look.weapon, r.start);
    assert.strictEqual(f.items[r.sh].rarity, 'legendary'); assert.strictEqual(f.items['Iron Helm'].slot, 'helm');
  },
  async 'fallen: floor 10 waits on 9'({ open }) {
    const p = await open('v2.html'); await newHero(p);
    assert.deepStrictEqual(await p.evaluate(() => { while (DLG) endDialogue(); G.floor = 10; doom(); return [!!fallenOn(9), fallenOn(9).floor, fallenOn(10)]; }), [true, 9, null]);
  },
  async 'fallen: a newer death takes over'({ open }) {
    const p = await open('v2.html'); await newHero(p);
    const f = await p.evaluate(() => {
      while (DLG) endDialogue(); const die = (n, eq) => { gameOver = false; G.name = n; G.floor = 3; G.equip = { weapon: G.weapon.name, ...eq }; doom(); };
      die('First', { helm: makeVariant('Iron Helm', 'legendary'), shield: 'Wooden Shield' }); die('Second', { boots: makeVariant('Elven Boots', 'rare'), shield: upgradedName('Wooden Shield') }); return fallenOn(3);
    });
    assert.strictEqual(f.name, 'Second'); assert.deepStrictEqual(f.prizes, ['Legendary Iron Helm', 'Rare Elven Boots', 'Wooden Shield +1']); assert.deepStrictEqual(Object.keys(f.items).sort(), [...f.prizes].sort());
  },
  async 'fallen: bad records do no harm'({ open }) {
    const p = await open('v2.html');
    for (const bad of ['{', '[]', 'null', '7', '{"3":{}}', '{"3":{"cls":"nobody"}}', '{"3":{"id":"a","name":"X","race":"human","cls":"fighter","floor":3,"look":{},"prizes":["Nothing Real"],"items":{}}}', '{"3":{"id":"a","name":"X","race":"human","cls":"fighter","floor":3,"look":{"helm":5},"prizes":[],"items":{}}}']) {
      await p.evaluate(b => localStorage.setItem('dreadlich_v2_fallen', b), bad); await p.reload(); await p.waitForTimeout(300); await newHero(p);
      assert.deepStrictEqual(await p.evaluate(() => { while (DLG) endDialogue(); const was = fallenOn(3); G.floor = 3; doom(); return [was, G.floor, !!fallenOn(3)]; }), [null, 3, true], bad); await p.evaluate(() => localStorage.clear());
    }
  },
  async 'fallen: not from an overtaken tab'({ open }) {
    const p = await open('v2.html'); await newHero(p);
    assert.deepStrictEqual(await p.evaluate(() => { while (DLG) endDialogue(); STALE = { name: 'x' }; doom(); return [localStorage.getItem('dreadlich_v2_fallen'), rememberFallen()]; }), [null, null]);
  },
  async 'fallen: waits on the right floor'({ open }) {
    const p = await open('v2.html'); await newHero(p); await p.evaluate(CLEAR); await p.evaluate(FELL, 4);
    assert.deepStrictEqual(await p.evaluate(() => { const n = f => { const S = new Set(); for (let i = 0; i < 20; i++) { loadFloor(f); while (DLG) endDialogue(); S.add(ENEMIES.filter(e => e.risen).length); } return [...S]; }; return [3, 4, 5].map(n); }), [[0], [1], [0]]);
  },
  async 'fallen: never in a daily'({ open }) {
    const p = await open('v2.html'); await newHero(p, 0, 0, '#btn-daily'); await p.evaluate(CLEAR);
    await p.evaluate('window.shot=()=>{const o=[];for(let f=1;f<10;f++){loadFloor(f);while(DLG)endDialogue();o.push(JSON.stringify([MAP,ENEMIES.map(e=>[e.id,e.x,e.y,e.name]),ITEMS_ON,DOORS,DECOR.map(d=>[d.type,d.x,d.y])]));}return o;}');
    const a = await p.evaluate(() => shot()); for (let f = 1; f < 10; f++) await p.evaluate(FELL, f); const b = await p.evaluate(() => shot());
    assert.strictEqual(await p.evaluate(() => Object.keys(fallenAll()).length), 9); a.forEach((s, i) => assert(s === b[i], 'floor ' + (i + 1)));
  },
  async 'fallen: always there, never in the way'({ open }) {
    const p = await open('v2.html'); await newHero(p); await p.evaluate(CLEAR); for (let f = 1; f < 10; f++) await p.evaluate(FELL, f);
    const r = await p.evaluate(() => {
      const bad = [], real = carveRoom; let rooms = 0;
      for (const cramped of [false, true]) for (let f = 1; f < 10; f++) for (let i = 0; i < 40; i++) {
        carveRoom = cramped ? () => null : real; loadFloor(f); while (DLG) endDialogue(); const L = ENEMIES.filter(e => e.risen), e = L[0], tag = `floor ${f}${cramped ? ', cramped' : ''}`;
        if (L.length !== 1) { bad.push(tag + ': ' + L.length + ' of them'); continue; } if (!cramped && roomOf(e.x, e.y)) rooms++;
        if (!floorTile(e.x, e.y) || pitAt(e.x, e.y) || decorAt(e.x, e.y) || dist(e, G) < 3) bad.push(tag + ': a bad spot');
        const S = new Set([K(G.x, G.y)]), q = [[G.x, G.y]]; let out = false, met = false; while (q.length) { const [x, y] = q.pop(); if (MAP[y][x] === T.STAIR) out = true; for (const [a, b] of N4) { const X = x + a, Y = y + b, k = K(X, Y), d = decorAt(X, Y); if (X === e.x && Y === e.y) { met = true; continue; } if (S.has(k) || MAP[Y][X] === T.WALL || PITS.has(k) || (d && d.solid && !/barrel|crate|coffin/.test(d.type))) continue; S.add(k); q.push([X, Y]); } }
        if (!out) bad.push(tag + ': in the way of the stairs'); if (!met) bad.push(tag + ': out of reach');
      }
      carveRoom = real; return { bad: [...new Set(bad)], rooms };
    });
    assert.deepStrictEqual(r.bad, []); assert(r.rooms > 300, 'a room of their own: ' + r.rooms + ' of 360'); return r.rooms + ' of 360 in a room of their own';
  },
  async 'fallen: strength is this run\'s'({ open }) {
    const p = await open('v2.html'); await newHero(p); await p.evaluate(CLEAR); const look = () => p.evaluate(() => { loadFloor(6); while (DLG) endDialogue(); const e = ENEMIES.find(e => e.risen); return [e.maxHp, e.ac, e.atk, e.dmg, e.bonusDmg]; });
    await p.evaluate(FELL, 6); const a = await look(); await p.evaluate(() => { const all = fallenAll(); Object.assign(all[6], { level: 17, maxHp: 400, cls: 'wizard', diff: 'hard' }); keepFallen(all); }); assert.deepStrictEqual(await look(), a);
    await p.evaluate(() => { G.diff = 'hard'; }); const h = await look(); assert.strictEqual(h[0], Math.floor(a[0] * 1.2)); await p.evaluate(() => { G.diff = 'normal'; G.ng = 1; }); assert((await look())[0] > a[0] * 1.4);
  },
  async 'fallen: kneels until you come close'({ open }) {
    const p = await arena(open, 0); await p.evaluate(FELL, 1); await p.evaluate(async () => {
      const { ok, done, settled } = kit(), put = d => { ENEMIES = []; FIGHT = null; busy = false; G.x = G.rx = 20; G.y = 16; spawnRisen(fallenOn(1), 20 + d, 16); VIS = computeFOV(G.x, G.y); return ENEMIES[0]; };
      let e = put(4); ok('named', e.name === 'Risen Bram'); tryMove(1, 0); await settled(); ok('at 3 tiles, still kneeling', dist(e, G) === 3 && e.asleep && !FIGHT); tryMove(1, 0); await settled(); ok('at 2 tiles, up', !e.asleep && e.aware && !!FIGHT); ok('no surprise', !e.surprised);
      e = put(6); damageEnemy(e, 1, 'fire'); ok('struck from afar', !e.asleep && e.aware && !!FIGHT);
      e = put(6); beginFight(true, e); damageEnemy(e, 1, 'physical'); ok('an arrow is no ambush', !e.surprised && !!e.plan); e = put(3); MAP[16][22] = T.WALL; buildWallDeco(); G.x = 21; VIS = computeFOV(21, 16); noticeCheck(); ok('not through a wall', e.asleep); done();
    });
  },
  async 'fallen: survives a save'({ open }) {
    const p = await open('v2.html'); await newHero(p); await p.evaluate(CLEAR); await p.evaluate(FELL, 2); const look = () => p.evaluate(() => { const e = ENEMIES.find(e => e.risen); return e && [e.kneel, e.asleep, e.name, heroKey(monArt(e)[1].look), e.risen.prizes.map(n => !!(ITEMS[n] && ITEMS[n].slot && ITEMS[n].rarity))]; });
    await p.evaluate(() => { loadFloor(2); while (DLG) endDialogue(); saveGame(); }); const a = await look(); assert.deepStrictEqual([a[0], a[1], a[4]], [true, true, [true, true]]); assert(a[3].includes('dwarf|fighter|m|') && a[3].includes('Tower Shield'));
    await p.evaluate(() => localStorage.removeItem('dreadlich_v2_fallen')); await p.reload(); await p.waitForTimeout(400); await p.evaluate(() => loadGame()); assert.deepStrictEqual(await look(), a);
  },
  async 'fallen: every trick shows first, and lands on those who stand still'({ open }) {
    const p = await tricks(open); await p.evaluate(async () => {
      const { ok, done, settled } = kit();
      for (const [cls, d, words, tiles] of [['fighter', 1, 'twice', 8], ['barbarian', 1, 'sweep', 8], ['rogue', 3, 'vanish', 0], ['ranger', 4, 'volley', 8], ['wizard', 4, 'fire', 9], ['cleric', 1, 'pray', 0], ['paladin', 1, 'smite', 8]]) {
        let e = ready(cls, d); ok(cls + ' says so: ' + planTag(e)[1], planTag(e)[1].includes(words)); ok(cls + ' stripes: ' + VIEW.tele.size, VIEW.tele.size === tiles); if (tiles) ok(cls + ' marks you', VIEW.tele.has(K(G.x, G.y)));
        if (cls === 'rogue') { endTurn(); await settled(); ok('rogue ambush: ' + (e.plan && e.plan.k), e.veiled && e.plan.k === 'ambush' && VIEW.tele.size === 9 && VIEW.tele.has(K(G.x, G.y))); }
        const hp = G.hp, was = e.hp; let blows = 0; const dp = damagePlayer; damagePlayer = n => { blows++; dp(n); }; endTurn(); await settled(); damagePlayer = dp;
        if (cls === 'cleric') ok('the prayer heals: ' + (e.hp - was), e.hp - was === Math.ceil(e.maxHp * .2)); else ok(cls + ' lands', G.hp < hp); if (cls === 'fighter') ok('two blows: ' + blows, blows === 2); if (cls === 'wizard') {
          ok('no fire is left to burn a new hero', !surfAt(20, 16)); const f = G.floor; G.floor = 4; const tiles = block({ x: 20, y: 16 }); await new Promise(r => risenAct(e, { k: 'blaze', el: 'fire', dmg: '1d4', tiles }, r)); ok('deeper down, fire stays', surfAt(20, 16) === 'fire'); G.floor = f;
        }
      } done();
    });
  },
  async 'fallen: a smite lands double'({ open }) {
    const p = await tricks(open); await p.evaluate(async () => {
      const { ok, done, settled } = kit(), rn = rnd, one = async k => { const e = ready('paladin', 1); e.dmg = '0d1+10'; e.bonusDmg = 3; e.plan = { k }; const hp = G.hp; rnd = n => n === 20 ? 10 : rn(n); endTurn(); await settled(); rnd = rn; return hp - G.hp; };
      const a = await one('melee'), b = await one('smite'); ok(a + ' then ' + b, a > 0 && b === a * 2); done();
    });
  },
  async 'fallen: every trick can be beaten'({ open }) {
    const p = await tricks(open); await p.evaluate(async () => {
      const { ok, done, settled } = kit();
      for (const [cls, d, dx, dy] of [['fighter', 1, -2, 0], ['barbarian', 1, -2, 0], ['paladin', 1, -2, 0], ['ranger', 4, 0, 1], ['wizard', 4, -2, 0], ['rogue', 3, -2, 0]]) {
        const e = ready(cls, d); if (cls === 'rogue') { endTurn(); await settled(); } const hp = G.hp; G.x += dx; G.y += dy; G.rx = G.x; G.ry = G.y; refreshView(); endTurn(); await settled(); ok(cls + ' can be dodged: ' + (hp - G.hp), G.hp === hp); ok(cls + ' is still there', ENEMIES.includes(e) && floorTile(e.x, e.y));
      }
      const e = ready('cleric', 1); damageEnemy(e, 1, 'fire'); const was = e.hp, hp = G.hp; ok('it shows: ' + planTag(e)[1], /broken/.test(planTag(e)[1])); endTurn(); await settled(); ok('no healing', e.hp === was); ok('and the turn is lost', G.hp === hp);
      const f = ready('cleric', 1); f.hp = f.maxHp; f.planned = 1; f.prayWait = 0; planFor(f); ok('no prayer when hale', f.plan.k !== 'pray'); f.hp = 1; const seen = []; for (let i = 0; i < 6; i++) { planFor(f); seen.push(f.plan.k === 'pray' ? 1 : 0); } ok('one turn in three at most: ' + seen, seen.join('') === '100100'); done();
    });
  },
  async 'fallen: stepping away from a wind-up is free'({ open }) {
    const p = await tricks(open); await p.evaluate(async () => {
      const { ok, done } = kit(); const leave = async k => { const e = ready('fighter', 1); e.plan = { k, ...(/twice|smite|melee/.test(k) ? {} : { dmg: '1d6', tiles: around(e, 1) }) }; refreshView(); let n = 0; const ea = enemyAttack; enemyAttack = (q, cb) => { n++; cb(); }; const I = findIntent(18, 16, null); const w = !!(I.warn && /free hit/.test(I.warn)); tryMove(-1, 0); await new Promise(r => setTimeout(r, 200)); enemyAttack = ea; return [n, w]; };
      for (const k of ['twice', 'sweep', 'smite', 'blaze', 'volley']) { const [n, w] = await leave(k); ok(k + ': ' + n + w, n === 0 && !w); } const [n, w] = await leave('melee'); ok('melee: ' + n + w, n === 1 && w); done();
    });
  },
  async 'fallen: the rogue comes back'({ open }) {
    const p = await tricks(open); await p.evaluate(async () => {
      const { ok, done, settled } = kit(); let e = ready('rogue', 3); const [ex, ey] = [e.x, e.y]; endTurn(); await settled(); ok('nobody to click', e.veiled && !enemyAt(ex, ey) && !(findIntent(ex, ey, null) || {}).foe); const hp = e.hp; damageEnemy(e, 50, 'fire'); ok('nor to burn', e.hp === hp);
      endTurn(); await settled(); ok('back beside the marks', !e.veiled && passable(e.x, e.y) && !(e.x === G.x && e.y === G.y) && dist(e, G) <= 2 && inView(e));
      e = ready('rogue', 3); endTurn(); await settled(); for (const [a, b] of [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]]) MAP[G.y + b][G.x + a] = T.WALL; endTurn(); await settled(); ok('even hemmed in', !e.veiled && passable(e.x, e.y) && !(e.x === G.x && e.y === G.y));
      for (let y = 10; y < 24; y++) for (let x = 15; x < 36; x++) MAP[y][x] = T.FLOOR; e = ready('rogue', 3); endTurn(); await settled(); endFight(); ok('and when the fight ends', !e.veiled && passable(e.x, e.y)); done();
    });
  },
  async 'fallen: a win gives one piece, once'({ open }) {
    const p = await felled(open, ['Legendary Tower Shield', 'Rare Iron Helm', 'Rare Elven Boots']); await p.evaluate(() => { G.xp = -9999; damageEnemy(ENEMIES[0], 9999, 'fire'); });
    await p.waitForSelector('[data-spoil]'); assert.strictEqual(await p.locator('[data-spoil]').count(), 3); assert(await p.evaluate(() => overlayOpen() && fallenOn(1) === null)); await p.locator('[data-spoil]').nth(1).click(); await p.waitForTimeout(200);
    const has = () => p.evaluate(() => [G.inv['Rare Iron Helm'] || 0, G.inv['Legendary Tower Shield'] || 0, G.inv['Rare Elven Boots'] || 0, ENEMIES.filter(e => e.risen).length, overlayOpen(), busy, G.spoils || null]);
    assert.deepStrictEqual(await has(), [1, 0, 0, 0, false, false, null]); await p.reload(); await p.waitForTimeout(400); await p.evaluate(() => loadGame()); await p.waitForTimeout(1200); assert.deepStrictEqual(await has(), [1, 0, 0, 0, false, false, null]);
  },
  async 'fallen: the choice survives a closed page'({ open }) {
    const p = await felled(open); await p.evaluate(() => { G.xp = -9999; damageEnemy(ENEMIES[0], 9999, 'fire'); }); await p.waitForSelector('[data-spoil]'); await p.keyboard.press('Escape'); assert(await p.isVisible('[data-spoil]'), 'Escape gives it up');
    await p.reload(); await p.waitForTimeout(400); await p.evaluate(() => loadGame()); await p.waitForSelector('[data-spoil]'); await p.locator('[data-spoil]').first().click(); assert.strictEqual(await p.evaluate(() => G.inv['Legendary Tower Shield']), 1);
  },
  async 'fallen: level-up and spoils both appear'({ open }) {
    const p = await felled(open); await p.evaluate(() => { ENEMIES[0].xp = 400; G.xp = 0; damageEnemy(ENEMIES[0], 9999, 'fire'); }); let spoils = 0, others = 0;
    for (let i = 0; i < 60; i++) { await p.waitForTimeout(250); const k = await p.evaluate(() => { if (!overlayOpen()) return !G.spoils && !busy ? 'done' : ''; const s = document.querySelector('[data-spoil]'), c = s || document.querySelector('#generic-panel .choice, #generic-panel .btn'); if (c) c.click(); return s ? 'spoils' : 'other'; }); if (k === 'spoils') spoils++; else if (k === 'other') others++; else if (k === 'done' && spoils && others) break; }
    assert(spoils >= 1); assert(others >= 1, 'no level-up'); assert.deepStrictEqual(await p.evaluate(() => [busy, G.level > 1, G.inv['Legendary Tower Shield']]), [false, true, 1]);
  },
  async 'fallen: nothing worn leaves something rare'({ open }) {
    const p = await felled(open, []); const n = await p.evaluate(async () => { G.xp = -9999; const c = () => Object.keys(G.inv).filter(n => ITEMS[n] && ITEMS[n].rarity === 'rare').reduce((s, n) => s + G.inv[n], 0), a = c(); damageEnemy(ENEMIES[0], 9999, 'fire'); await new Promise(r => setTimeout(r, 1500)); return [c() - a, overlayOpen(), G.spoils]; }); assert.deepStrictEqual(n, [1, false, null]);
  },
  async 'fallen: one tap to go after them'({ open }) {
    const p = await open('v2.html'); await newHero(p, 4, 1); await p.evaluate(() => { while (DLG) endDialogue(); G.name = 'Yarrow'; G.gender = 'f'; G.diff = 'hard'; G.floor = 2; doom(); });
    const t = await p.innerText('#generic-panel'); assert(/Yarrow will not lie still\. They wait on floor 2\./.test(t), t); await p.click('#dm-after'); await p.waitForFunction(() => typeof G !== 'undefined' && G.cls && MAP.length && !gameOver && G.level === 1 && document.getElementById('s-game').style.display === 'flex');
    const h = () => p.evaluate(() => [G.race.id, G.cls.id, G.gender, G.diff, G.level, G.floor, !!G.daily, G.name !== 'Yarrow' && QUICK_NAMES.includes(G.name), location.hash, !!fallenOn(2)]); const [r, c] = await p.evaluate(() => [RACES[1].id, CLASSES[4].id]); assert.deepStrictEqual(await h(), [r, c, 'f', 'hard', 1, 1, false, true, '', true]);
    // after a daily, the ordinary run is asked about and not lost
    const name = await p.evaluate(() => { while (DLG) endDialogue(); saveGame(); return G.name; }); await p.reload(); await p.waitForTimeout(400); await newHero(p, 0, 0, '#btn-daily'); await p.evaluate(() => { while (DLG) endDialogue(); doom(); }); await p.click('#dm-after'); await p.waitForSelector('[data-run="on"]'); assert((await p.innerText('#generic-panel')).includes(name)); await p.click('[data-run="on"]'); await p.waitForTimeout(400); assert.deepStrictEqual(await p.evaluate(() => [G.name, !!G.daily]), [name, false]);
  },
  async 'fallen: someone new goes straight to making a hero'({ open }) {
    const p = await open('v2.html'); await newHero(p); await p.evaluate(() => { while (DLG) endDialogue(); doom(); }); await p.click('#dm-new'); await p.waitForFunction(() => document.getElementById('s-create').style.display === 'block'); assert.strictEqual(await p.evaluate(() => location.hash), '');
  },
  async 'fallen: no promise without saving'({ open }) {
    const p = await open('v2.html'); await newHero(p, 2); await p.evaluate(() => { while (DLG) endDialogue(); Storage.prototype.setItem = () => { throw new Error('full'); }; doom(); }); const t = await p.innerText('#generic-panel'); assert(!/lie still/.test(t)); assert.strictEqual(await p.innerText('#dm-after'), 'Go again');
    await p.click('#dm-after'); await p.waitForFunction(() => typeof G !== 'undefined' && G.cls && !gameOver && G.level === 1 && document.getElementById('s-game').style.display === 'flex'); assert.strictEqual(await p.evaluate(() => G.cls.id === CLASSES[2].id), true);
  },
  async 'fallen: the death screen fits'({ open }) {
    for (const d of ['iPhone SE', 'iPhone 13', 'iPhone SE landscape', 'iPhone 13 landscape']) {
      const p = await open('v2.html', { ...devices[d], defaultBrowserType: undefined }); await newHero(p, 0, 6); await p.evaluate(() => { while (DLG) endDialogue(); localStorage.setItem('dnd_runs', JSON.stringify([{ floor: 10, kills: 222, gold: 4444, result: 'died' }])); G.name = 'Wwwwwwwwwwwwwwwwwwwwww'; G.floor = 9; G.gold = 4321; G.kills = 199; G.xp = 88888; G.equip.ring = makeVariant('Ring of Regeneration', 'legendary') ; G.diedTo = "the Risen Mmmmmmmmmmmmmmmmmmmmmm's ambush"; doom(); }); await p.waitForTimeout(250);
      const r = await p.evaluate(() => { const P = document.getElementById('generic-panel'); return [P.scrollHeight <= P.clientHeight + 1, P.scrollWidth <= P.clientWidth + 1, ...['dm-after', 'dm-new', 'dm-share'].map(i => { const b = document.getElementById(i).getBoundingClientRect(); return b.top >= 0 && b.left >= 0 && b.right <= innerWidth && b.bottom <= innerHeight; })]; }); assert.deepStrictEqual(r, [true, true, true, true, true], d);
    }
  },
  async 'fallen: names are not markup'({ open }) {
    const p = await open('v2.html'); await p.evaluate(() => { document.querySelector('#btn-begin').click(); document.getElementById('hero-name').value = '<img src=x>'; document.getElementById('btn-quick').click(); }); await p.waitForTimeout(300);
    const imgs = () => p.evaluate(() => document.querySelectorAll('img[src="x"]').length); assert.strictEqual(await imgs(), 0, 'on starting'); await p.evaluate(() => { while (DLG) endDialogue(); G.name = '<img src=x>'; doom(); }); assert.strictEqual(await imgs(), 0, 'on dying');
    const q = await felled(open, undefined, { name: '<img src=x>' }); await q.evaluate(() => { G.xp = -9999; damageEnemy(ENEMIES[0], 9999, 'fire'); }); await q.waitForSelector('[data-spoil]'); assert.strictEqual(await q.evaluate(() => document.querySelectorAll('img[src="x"]').length), 0, 'on winning');
  },
  async 'fallen: you can blink about their room'({ open }) {
    const p = await open('v2.html'); await newHero(p); await p.evaluate(CLEAR); await p.evaluate(FELL, 2);
    assert.deepStrictEqual(await p.evaluate(() => { loadFloor(2); while (DLG) endDialogue(); const r = PZ.find(r => r.kind === 'risen'); if (!r) return 'no room'; [G.x, G.y] = r.inside[0]; VIS = computeFOV(G.x, G.y); const why = new Set(); for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) if (passable(x, y) && !enemyAt(x, y) && dist({ x, y }, G) > 0) why.add(landing({ x, y }) || ''); return [...why]; }), ['']);
  },
  async 'fallen: a kneeler turned by a cleric still kneels'({ open }) {
    const p = await tricks(open); await p.evaluate(async () => { const { ok, done, settled } = kit(); ENEMIES = []; FIGHT = null; const e = spawnRisen(fallenOn(1), G.x + 4, G.y); e.sleepTurns = 2; for (let i = 0; i < 5; i++) { waitTurn(); await settled(); } ok('still kneeling', e.kneel && e.asleep && !FIGHT); done(); });
  },
  async 'fallen: striking first is no ambush, and brings no early trick'({ open }) {
    const p = await tricks(open); await p.evaluate(async () => {
      const { ok, done } = kit(), said = [], m = msg; msg = (t, c) => { said.push(t); m(t, c); };
      for (const c of ['wizard', 'ranger', 'rogue']) { ENEMIES = []; FIGHT = null; said.length = 0; const e = spawnRisen({ ...fallenOn(1), cls: c }, G.x + 4, G.y); readyStrike(e); damageEnemy(e, 1, 'physical'); ok(c + ' opens plainly: ' + e.plan.k, /melee|shoot/.test(e.plan.k)); ok('no false promise', !said.some(t => /lose their first turn/.test(t))); }
      done();
    });
  },
  async 'fallen: what was won but not yet chosen is not lost'({ open }) {
    const p = await felled(open); const f = await p.evaluate(() => { G.xp = -9999; damageEnemy(ENEMIES[0], 9999, 'fire'); G.hp = 0; doom(); return fallenOn(1); }); assert.deepStrictEqual(f.prizes, ['Legendary Tower Shield', 'Rare Iron Helm']); assert(f.items['Legendary Tower Shield'].slot);
  },
  async 'fallen: a number pressed in the heat of it chooses nothing'({ open }) {
    const p = await felled(open); await p.evaluate(() => { G.xp = -9999; damageEnemy(ENEMIES[0], 9999, 'fire'); return new Promise(r => { const i = setInterval(() => { if (document.querySelector('[data-spoil]')) { clearInterval(i); dispatchEvent(new KeyboardEvent('keydown', { key: '2', bubbles: true })); document.dispatchEvent(new KeyboardEvent('keydown', { key: '2', bubbles: true })); r(); } }, 5); }); });
    assert(await p.isVisible('[data-spoil]'), 'it chose'); await p.waitForTimeout(700); await p.keyboard.press('2'); await p.waitForTimeout(100); assert.strictEqual(await p.evaluate(() => G.inv['Rare Iron Helm']), 1);
  },
  async 'fallen: they stop growing where all else does, and share floor 8 with the Shade'({ open }) {
    const p = await open('v2.html'); await newHero(p); await p.evaluate(CLEAR); await p.evaluate(FELL, 8);
    const at = ng => p.evaluate(ng => { G.ng = ng; setRules(); G.hp = G.maxHp = 200; loadFloor(8); while (DLG) endDialogue(); const e = ENEMIES.find(e => e.risen); return [e.maxHp, e.atk, ENEMIES.filter(e => e.shade).length]; }, ng);
    const [one, five, nine] = [await at(1), await at(5), await at(9)]; assert(five[0] > one[0] && five[1] > one[1]); assert.deepStrictEqual(nine, five); assert.deepStrictEqual([one[2], five[2]], [0, 1]);
  },
  async 'fallen: the Mirror Shield sends a risen wizard\'s fire back'({ open }) {
    const p = await tricks(open); await p.evaluate(async () => { const { ok, done, settled } = kit(), e = ready('wizard', 4), hp = e.hp; ok('fire comes', e.plan.k === 'blaze'); G.relics = G.relicsOn = ['mirror']; endTurn(); await settled(); ok('and goes back: ' + (hp - e.hp), e.hp < hp); done(); });
  },
  async 'fallen: the hourglass brings back a vanished rogue, and a fallen one'({ open }) {
    const p = await tricks(open); await p.evaluate(async () => {
      const { ok, done, settled } = kit(); let e = ready('rogue', 3); G.xp = -9999; G.relics = G.relicsOn = ['hourglass']; PAST = []; markTurn(); const [x, y] = [e.x, e.y]; endTurn(); await settled(); ok('gone', ENEMIES[0].veiled); PAST = PAST.filter(q => q.round === 1 || PAST.length === 1).slice(0, 1); turnGlass(); e = ENEMIES[0]; ok('here again', !e.veiled && e.x === x && e.y === y && e.risen.cls === 'rogue');
      e = ready('fighter', 2); G.glassAt = null; spawnMonster('orc', G.x + 1, G.y + 1); const o = ENEMIES.at(-1); o.aware = true; o.hp = o.maxHp = 400; planFor(o); PAST = []; markTurn(); damageEnemy(e, 9999, 'fire'); ok('won', !!G.spoils); turnGlass(); ok('not won after all', !G.spoils && ENEMIES.some(q => q.risen)); await new Promise(r => setTimeout(r, 900)); ok('nothing to choose', !document.querySelector('[data-spoil]') && !overlayOpen());
      damageEnemy(ENEMIES.find(q => q.risen), 9999, 'fire'); await new Promise(r => setTimeout(r, 1200)); ok('won again, once', document.querySelectorAll('[data-spoil]').length === 2); done();
    });
  },
  async 'plays offline'({ open }) {
    const p = await open('v2.html', { serviceWorkers: 'allow' }); await p.evaluate(() => navigator.serviceWorker.ready); await p.reload(); await p.waitForTimeout(500);
    await p.context().setOffline(true); await p.reload(); await p.waitForTimeout(500); await newHero(p);
    assert.strictEqual(await p.evaluate(() => G.floor), 1);
    // the recordings are kept too, once the game has been touched
    await p.context().setOffline(false); await p.reload(); await p.waitForTimeout(400); await p.mouse.click(5, 5);
    const n = await p.evaluate(() => Object.values(SOUNDS.fx).reduce((a, b) => a + b, 0) + SOUNDS.beds.length + SOUNDS.music.length);
    assert(await p.evaluate(async n => { const c = await caches.open('dreadlich-audio-1'); for (let i = 0; i < 80; i++) { if ((await c.keys()).length === n) return true; await new Promise(r => setTimeout(r, 500)); } }, n), 'the recordings were not kept');
    await p.context().setOffline(true); await p.reload(); await p.waitForTimeout(400); await p.mouse.click(5, 5);
    await p.waitForFunction(() => SND.state().ready > 200 && SND.state().themePlaying, null, { timeout: 30000 }); assert.deepStrictEqual(await p.evaluate(() => SND.state().failed), []);
  },
};

if (require.main === module) (async () => {
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPES[f.split('.').pop()] || 'text/plain' }); r.end(d); }); }).listen(0);
  const base = `http://localhost:${srv.address().port}/`, args = process.argv.slice(2), opt = k => (args.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1], b = await playwright[opt('engine') || 'chromium'].launch(); let failed = 0;
  const only = args.find(a => !a.startsWith('--'));
  const [part, parts] = (opt('part') || '1/1').split('/').map(Number), atOnce = +opt('at-once') || 4; assert(part >= 1 && part <= parts, 'no such part: ' + opt('part'));
  const queue = Object.entries(checks).filter(([n]) => !only || n.includes(only)).filter((_, i) => i % parts === part - 1); assert(queue.length, 'no check has that name');
  const again = []; // a check that fails gets one more try at the end, with the machine to itself
  const run = async ([name, fn], last) => {
    const errs = [], ctxs = [];
    const open = async (f, o = {}) => { const c = await b.newContext({ viewport: { width: 1200, height: 800 }, serviceWorkers: 'block', ...o }); ctxs.push(c); const p = await c.newPage(); p.on('pageerror', e => errs.push(e.stack)); if (opt('slow')) await (await c.newCDPSession(p)).send('Emulation.setCPUThrottlingRate', { rate: +opt('slow') }); await p.goto(base + f, { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(400); return p; };
    try { const note = await Promise.race([fn({ open }), new Promise((_, no) => setTimeout(no, 100000, new Error('timed out')))]); assert.deepStrictEqual(errs, []); console.log('ok   ' + name + (note ? ' (' + note + ')' : '')); }
    catch (e) {
      const why = (e.message + '\n' + errs.join('\n')).slice(0, 900);
      if (/CDP session is only available/.test(why)) { console.log('skip ' + name + ' (needs a tool only Chrome has)'); await Promise.all(ctxs.map(c => c.close())); return true; }
      if (last) { failed++; console.log('FAIL ' + name + '\n     ' + why); } else { again.push([name, fn]); console.log('...  ' + name + ' failed, and will be tried again\n     ' + why); }
      await Promise.all(ctxs.map(c => c.close())); return false;
    }
    await Promise.all(ctxs.map(c => c.close())); return true;
  };
  const timed = queue.findIndex(([n]) => n.includes('under a second')); if (timed >= 0) await run(queue.splice(timed, 1)[0]); // timing needs a quiet machine
  await Promise.all(Array.from({ length: atOnce }, async () => { while (queue.length) await run(queue.shift()); }));
  for (const q of [...again]) if (await run(q, true) && process.env.GITHUB_ACTIONS) console.log(`::warning title=Passed only on the second try::${q[0]}`);
  await b.close(); srv.close(); process.exit(failed ? 1 : 0);
})();
