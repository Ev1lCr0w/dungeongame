// Checks for v2's sound engine. Run: node tests/v2-sound.js   (needs Playwright with Chromium)
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');
const ROOT = path.join(__dirname, '..'), TYPES = { html: 'text/html', js: 'text/javascript', mp3: 'audio/mpeg' };
(async () => {
  const srv = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split('?')[0]);
    if (u === '/blank.html') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end('<script src="v2/sounds.js"></script><script src="v2/sound.js"></script>'); }
    if (u.endsWith('/gold-0.mp3')) { r.writeHead(200); return r.end('not a sound'); }          // broken
    if (/\/(rat-die-0|music-ember)\.mp3$/.test(u)) { r.writeHead(404); return r.end(); }          // missing
    fs.readFile(path.join(ROOT, u), (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPES[u.split('.').pop()] || 'text/plain' }); r.end(b); });
  }).listen(0);
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }), errs = [];
  const open = async () => { const p = await b.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.goto(`http://localhost:${srv.address().port}/blank.html`); return p; };
  const T = {
    async 'before it starts, nothing sounds and nothing breaks'(p) {
      assert.deepEqual(await p.evaluate(() => [SND.play('blade'), (SND.music('stone'), SND.bed('stone'), SND.state().on)]), [false, false]);
      await p.evaluate(() => SND.start()); await p.waitForFunction(() => SND.state().themePlaying);           // what was asked for early now plays
    },
    async 'every listed file loads, except the two broken on purpose'(p) {
      await p.evaluate(async () => { SND.start(); await SND.loaded(); });
      const [s, n] = await p.evaluate(() => [SND.state(), Object.values(SOUNDS.fx).reduce((a, b) => a + b, 0)]);
      assert.deepEqual(s.failed.sort(), ['gold-0', 'rat-die-0']); assert.equal(s.ready, n - 2);
      assert.deepEqual(await p.evaluate(() => [SND.play('rat-die'), SND.play('gold'), SND.play('nonsense')]), [false, true, false]);
      await p.evaluate(() => SND.music('ember')); await p.waitForTimeout(300); assert.equal((await p.evaluate(() => SND.state())).themePlaying, false);
    },
    async 'forty sounds at once are capped, do not clip, and all end'(p) {
      const r = await p.evaluate(async () => {
        SND.start(); await SND.loaded(); SND.level({ fx: 1, music: 1, bed: 1 }); SND.music('boss');
        const a = SND.ctx.createAnalyser(); a.fftSize = 32768; SND.tap(a); let peak = 0;
        const d = new Float32Array(a.fftSize), h = setInterval(() => { a.getFloatTimeDomainData(d); for (const v of d) peak = Math.max(peak, Math.abs(v)); }, 200);
        for (let i = 0; i < 40; i++) SND.play(['crit', 'explosion', 'dragon-notice', 'lightning-hit'][i % 4]);
        const live = SND.state().live; await new Promise(r => setTimeout(r, 6000)); clearInterval(h); return [live, SND.state().live, peak];
      }); assert.deepEqual(r.slice(0, 2), [24, 0]); assert.ok(r[2] > .3 && r[2] < 1, 'peak ' + r[2]);
    },
    async 'the same recording never plays twice running'(p) {
      const seen = await p.evaluate(async () => {
        SND.start(); await SND.loaded(); const P = AudioContext.prototype.createBufferSource, out = [];
        AudioContext.prototype.createBufferSource = function () { const s = P.call(this), st = s.start; s.start = function (t) { out.push(s.buffer.length); return st.call(s, t); }; return s; };
        for (let i = 0; i < 20; i++) SND.play('step-stone'); return out;
      }); seen.forEach((v, i) => i && assert.notEqual(v, seen[i - 1]));
    },
    async 'a fight that ends at once leaves one theme, and few in memory'(p) {
      const s = await p.evaluate(async () => {
        SND.start(); SND.music('stone'); await new Promise(r => setTimeout(r, 900));
        for (const m of ['combat', 'stone', 'combat', 'boss', 'stone', 'shop', 'fungal', 'title', 'stone']) SND.music(m);
        for (let i = 0; i < 100 && !SND.state().themePlaying; i++) await new Promise(r => setTimeout(r, 100)); await new Promise(r => setTimeout(r, 300)); return SND.state();
      }); assert.equal(s.theme, 'stone'); assert.ok(s.themePlaying); assert.ok(s.themesHeld <= 3, 'held ' + s.themesHeld);
    },
    async 'mute silences everything, before and after the start'(p) {
      const quiet = await p.evaluate(async () => {
        SND.mute(true); SND.start(); SND.music('boss'); await SND.loaded(); const a = SND.ctx.createAnalyser(); SND.tap(a); SND.play('crit'); await new Promise(r => setTimeout(r, 1200));
        const peak = () => { const d = new Float32Array(a.fftSize); a.getFloatTimeDomainData(d); return Math.max(...d.map(Math.abs)); };
        const before = peak(); SND.mute(false); await new Promise(r => setTimeout(r, 1500)); let on = 0; for (let i = 0; i < 10; i++) { on = Math.max(on, peak()); await new Promise(r => setTimeout(r, 60)); } return [before, on];
      }); assert.equal(quiet[0], 0); assert.ok(quiet[1] > .01, 'after unmuting: ' + quiet[1]);
    },
    async 'sound comes back after the phone suspends it'(p) {
      assert.equal(await p.evaluate(async () => { SND.start(); await SND.ctx.suspend(); SND.start(); await new Promise(r => setTimeout(r, 300)); return SND.state().running; }), true);
    },
  };
  let bad = 0;
  const again = [], run = async ([n, f], last) => {
    const p = await open(); let ok = true;
    try { await f(p); console.log('ok  ', n); } catch (e) { ok = false; if (last) bad++; else again.push([n, f]); console.log(last ? 'FAIL' : '... ', n, last ? '' : 'failed, and will be tried again', '\n    ', e.message.slice(0, 400)); }
    await p.close(); return ok;
  };
  await Promise.all(Object.entries(T).map(q => run(q)));
  for (const q of [...again]) if (await run(q, true) && process.env.GITHUB_ACTIONS) console.log(`::warning title=Passed only on the second try::${q[0]}`); // on its own, once
  if (errs.length) { bad++; console.log('FAIL page errors', errs); }
  await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})();
