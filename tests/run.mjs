// End-to-end checks for the standalone app. Run after `python3 src/build/build.py`:
//   npm test          (uses Playwright's Chromium; set CHROME_PATH to use another Chrome)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, devices } from 'playwright';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
let SWX = ''; // appended to sw.js to simulate a new deploy
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  // The audio lives in the sibling mandarin-reader-audio repository (checked out next to this one, or AUDIO_ROOT).
  const AR = process.env.AUDIO_ROOT || path.join(ROOT, '..', 'mandarin-reader-audio');
  const f = p.startsWith('/mandarin-reader-audio/') ? path.join(AR, p.slice('/mandarin-reader-audio'.length)) : path.join(ROOT, p);
  if (!(f.startsWith(ROOT) || f.startsWith(AR)) || !fs.existsSync(f) || p.includes('/src/') || p.includes('/tests/')) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
  if (p == '/sw.js' && SWX) { r.end(fs.readFileSync(f, 'utf8') + SWX); return; }
  fs.createReadStream(f).pipe(r);
});
await new Promise(res => server.listen(0, res));
const URL0 = `http://localhost:${server.address().port}/`;
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const phone = { ...devices['Pixel 7'] };
let failed = 0;
const ok = (name, cond, info = '') => { console.log(`${cond ? 'ok  ' : 'FAIL'} ${name}${info ? ' (' + info + ')' : ''}`); if (!cond) failed++; };

// A fake private gist shared by every "device" in a test.
function fakeGist(ctx, store, opts = {}) {
  return ctx.route('https://api.github.com/**', async r => {
    const req = r.request(), u = req.url(), m = req.method();
    if (opts.reject || req.headers()['authorization'] !== 'Bearer good') return r.fulfill({ status: 401, json: {} });
    if (u.includes('/gists?')) return r.fulfill({ json: store.c ? [{ id: 'g1', files: { 'reader-progress.json': {} } }] : [] });
    if (m === 'POST' || m === 'PATCH') { store.c = JSON.parse(req.postData()).files['reader-progress.json'].content; return r.fulfill({ json: { id: 'g1' } }); }
    return r.fulfill({ json: { files: { 'reader-progress.json': { content: store.c } } } });
  });
}
async function device(store, opts) {
  const ctx = await browser.newContext(phone);
  if (store) await fakeGist(ctx, store, opts);
  if (!opts?.tour) await ctx.addInitScript(() => { try { localStorage.mgr1tour = 1 } catch (e) {} });
  // Radicals join the daily review two a day; tests about other things start with none (opts.rad keeps them).
  if (!opts?.rad) await ctx.addInitScript(() => { try { const s = JSON.parse(localStorage.mgr1 || 'null'); if (s && s.set && s.set.rpd == null) { s.set.rpd = 0; localStorage.mgr1 = JSON.stringify(s) } } catch (e) {} });
  const p = await ctx.newPage();
  p.errs = []; p.on('pageerror', e => p.errs.push(e.message));
  await p.goto(URL0); await p.waitForSelector('#sgo', { state: 'visible' });
  return { ctx, p };
}
const setState = (p, fn, arg) => p.evaluate(([f, a]) => { const s = JSON.parse(localStorage.mgr1); new Function('s', 'a', f)(s, a); localStorage.mgr1 = JSON.stringify(s); }, [fn, arg]);
const cards = p => p.evaluate(() => Object.keys(JSON.parse(localStorage.mgr1).cards).sort().join(','));
const card = (w) => ({ ivl: 1, ease: 2.5, reps: 2, lapses: 0, due: Date.now() - 1000, add: Date.now(), m: Date.now(), zh: '', en: '' });

try {
  // 0. A new deploy reaches an open, installed app: it is fetched when the app comes back into view and applied on the next return.
  {
    const { ctx, p } = await device();
    await p.click('#sgo'); await p.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 15000 });
    await p.reload(); await p.waitForFunction(() => navigator.serviceWorker.controller); await p.waitForTimeout(21000);
    const vis = v => p.evaluate(v => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => v }); document.dispatchEvent(new Event('visibilitychange')); }, v);
    await vis('hidden'); const hid = await p.evaluate(() => document.visibilityState);
    await p.evaluate(() => caches.open('city-test').then(c => c.put('x', new Response('1'))));
    SWX = '\n// deploy ' + Date.now();
    await vis('visible'); await p.waitForTimeout(3000);
    const mid = await p.evaluate(() => [document.visibilityState, sessionStorage.mgrup || '']);
    await vis('hidden'); await vis('visible'); await p.waitForTimeout(3000);
    const after = await p.evaluate(() => sessionStorage.mgrup || '');
    const sw = await p.evaluate(async () => (await (await fetch('sw.js')).text()).includes('// deploy'));
    const keep = await p.evaluate(async () => (await caches.keys()).includes('city-test'));
    ok('a reader update keeps other apps\' caches on the same site', keep);
    SWX = '';
    ok('a new deploy reaches an open app', hid == 'hidden' && !mid[1] && !!after && sw, JSON.stringify([hid, mid, after, sw]));
    await ctx.close();
  }
  // 1. Offline: works after the first visit, with the bundled fonts.
  {
    const { ctx, p } = await device();
    await p.click('#sgo'); await p.waitForTimeout(800);
    await ctx.setOffline(true); await p.reload(); await p.waitForSelector('#txt .w');
    const n = await p.$$eval('#txt .w', x => x.length);
    const font = await p.evaluate(async () => { await document.fonts.ready; return document.fonts.check('500 20px "Noto Serif SC"', '我的家'); });
    ok('offline reload shows the text', n > 10, n + ' words');
    ok('bundled Chinese font available offline', font);
    ok('no page errors (offline)', !p.errs.length, p.errs.join('; '));
    // After one online opening, stroke data and the extra fonts are filled in the background and then work offline.
    await ctx.setOffline(false); await p.reload(); await p.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 15000 });
    await p.waitForFunction(() => offState() == 'ok', null, { timeout: 60000 }).catch(() => {});
    await ctx.setOffline(true); await p.reload(); await p.waitForSelector('#txt .w');
    const off = await p.evaluate(async () => { const s = await fetch('strokes/05.json').then(r => r.ok).catch(() => false); const k = await fetch('fonts/kai.woff2').then(r => r.ok).catch(() => false); return [s, k]; });
    await p.goto(URL0 + '#settings'); await p.waitForTimeout(6000); const st = await p.$eval('#offs', e => e.textContent);
    ok('strokes and extra fonts work offline after one opening', off.join() == 'true,true' && /Ready|Audio/.test(st), JSON.stringify([off, st]));
    await ctx.setOffline(false);
    await ctx.close();
  }
  // 2. Sync between two devices.
  {
    const store = {};
    const A = await device(store);
    await A.p.click('#sgo'); await A.p.waitForTimeout(300);
    await setState(A.p, "s.cards['朋友']=a;localStorage.mgr1tok='good'", card());
    await A.p.reload(); await A.p.waitForTimeout(2000);
    ok('first device uploads progress', !!store.c && JSON.parse(store.c).cards['朋友']);
    const B = await device(store);
    await B.p.fill('#stok', 'good'); await B.p.click('#stgo'); await B.p.waitForTimeout(2000);
    ok('second device gets progress from the start screen', await cards(B.p) === '朋友' && !(await B.p.isVisible('#setup.on')));
    await setState(B.p, "delete s.cards['朋友'];s.del={'朋友':Date.now()}"); await B.p.reload(); await B.p.waitForTimeout(2000);
    await A.p.reload(); await A.p.waitForTimeout(2000);
    ok('deleting a card syncs', await cards(A.p) === '');
    await setState(A.p, "s.cards['学生']=a", card()); await A.p.reload(); await A.p.waitForTimeout(2000);
    await A.p.goto(URL0 + '#settings'); await A.p.click('#reset'); await A.p.click('#reset'); await A.p.waitForTimeout(300);
    await A.p.click('#sgo'); await A.p.waitForTimeout(2500);
    await setState(B.p, "s.cards['医生']=a;s.m=1", { ...card(), m: 1 }); await B.p.reload(); await B.p.waitForTimeout(2500);
    ok('Start over reaches the other device', await cards(B.p) === '', await cards(B.p));
    ok('no page errors (sync)', !A.p.errs.length && !B.p.errs.length, [...A.p.errs, ...B.p.errs].join('; '));
    await A.ctx.close(); await B.ctx.close();
  }
  // 3. A rejected key shows the warning.
  {
    const store = { c: null };
    const { ctx, p } = await device(store, { reject: true });
    await p.click('#sgo'); await p.waitForTimeout(300);
    await setState(p, "localStorage.mgr1tok='old'"); await p.reload(); await p.waitForTimeout(2000);
    ok('expired key shows a warning', await p.isVisible('#syncwarn'));
    await ctx.close();
  }
  // 4. Flip cards: answer buttons stay in place; swipe grades.
  {
    const { ctx, p } = await device();
    await p.click('#sgo'); await p.waitForTimeout(300);
    await setState(p, "for(const w of ['意思','朋友','地方'])s.cards[w]=a;s.set.mode='mcm';s.set.ans='f';s.set.pyu='w'", card());
    await p.goto(URL0 + '#cards'); await p.reload(); await p.waitForSelector('#show');
    const y1 = (await (await p.$('#show')).boundingBox()).y;
    await p.click('#show');
    const y2 = (await (await p.$('.grades.yn')).boundingBox()).y;
    ok('✓/✕ in the same place as Show answer', Math.abs(y1 - y2) < 1, `${y1} vs ${y2}`);
    const before = await p.$eval('.cnt', e => e.textContent);
    const b = await (await p.$('.card.fx')).boundingBox();
    await p.mouse.move(b.x + 30, b.y + 30); await p.mouse.down();
    for (let k = 1; k <= 10; k++) await p.mouse.move(b.x + 30 + 15 * k, b.y + 32);
    await p.mouse.up(); await p.waitForTimeout(500);
    const after = await p.$eval('.cnt', e => e.textContent);
    ok('swipe right marks the card as known', parseInt(after) === parseInt(before) - 1, `${before} → ${after}`);
    ok('no page errors (cards)', !p.errs.length, p.errs.join('; '));
    await ctx.close();
  }
  // 5. Text size is remembered.
  {
    const { ctx, p } = await device();
    await p.click('#sgo'); await p.waitForTimeout(300);
    const fs0 = await p.$eval('#txt', e => parseFloat(getComputedStyle(e).fontSize));
    await p.goto(URL0 + '#settings'); await p.waitForTimeout(200); await p.click('#fsz [data-d="1"]');
    await p.click('#pyus [data-u="s"]'); await p.click('#anss [data-a="c"]'); await p.click('#ord [data-ord="fq"]');
    const set = await p.evaluate(() => { const s = JSON.parse(localStorage.mgr1).set; return [s.pyu, s.ans, s.ord].join() });
    await p.goto(URL0 + '#read'); await p.reload(); await p.waitForSelector('#txt .w');
    ok('reading and flashcard preferences live in Settings', set == 's,c,fq' && !(await p.$('#v-read #fnt, #v-read #fsz, #fc #pyu, #fc #ansm, #v-library #ord')), set);
    const fs1 = await p.$eval('#txt', e => parseFloat(getComputedStyle(e).fontSize));
    ok('text size control persists', fs1 > fs0, `${fs0} → ${fs1}`);
    await ctx.close();
  }
  // 6. Every flashcard mode renders and answers without errors.
  {
    const { ctx, p } = await device();
    await p.click('#sgo'); await p.waitForTimeout(300);
    let modes = [];
    const bad = [];
    for (const mode of ['mix', 'mcm', 'ear', 'py'])
      for (const ans of ['c', 'f']) for (const pyu of ['w', 's']) {
        await setState(p, "s.cards={};for(const w of ['朋友','学生','医生','喜欢','看'])s.cards[w]={...a.c,zh:a.zh,en:a.en};Object.assign(s.set,a.set)",
          { c: card(), zh: '他是我的好朋友。', en: 'He is my good friend.', set: { mode, ans, pyu } });
        await p.goto(URL0 + '#cards'); await p.reload(); await p.waitForTimeout(500);
        modes = await p.evaluate(() => [...document.querySelectorAll('#fmode option')].map(o => o.value));
        for (let i = 0; i < 4; i++) {
          if (await p.$('#show')) await p.click('#show');
          else if (await p.$('[data-o]:not([disabled])')) await p.click('[data-o]:not([disabled])');
          else if (await p.$('[data-bb]:not([disabled])')) { await p.click('[data-bb]:not([disabled])'); await p.click('#bchk'); }
          else if (await p.$('#ichk')) await p.click('#ichk');
          else if (await p.$('#hwx')) await p.click('#hwx');
          await p.waitForTimeout(80);
          const g = await p.$('[data-g]'); if (g) await g.click(); await p.waitForTimeout(80);
        }
        if (p.errs.length) { bad.push(`${mode}/${ans}/${pyu}: ${p.errs.join('; ')}`); p.errs = []; }
      }
    ok('all flashcard modes run without errors', !bad.length && modes.join() == 'mix,mcm,ear,py,write,listen', bad.join(' | ') || modes.join(' '));
    await ctx.close();
  }
  // 7. A removed mode saved on a device falls back to Mixed.
  {
    const { ctx, p } = await device();
    await p.click('#sgo'); await p.waitForTimeout(300);
    await setState(p, "s.set.mode='speed'");
    await p.goto(URL0 + '#cards'); await p.reload(); await p.waitForSelector('#fmode');
    const v = await p.$eval('#fmode', e => e.value);
    ok('removed modes fall back to Mixed', v == 'mix' && !(await p.$('#spgo')) && !p.errs.length, v + ' ' + p.errs.join('; '));
    await ctx.close();
  }
  // 8. Milestone toast every 50 characters.
  {
    const { ctx, p } = await device();
    await p.click('#sgo'); await p.waitForTimeout(500);
    const toastAtStart = await p.$eval('#toast', e => e.classList.contains('on'));
    await p.goto(URL0 + '#words'); await p.waitForTimeout(300);
    await p.evaluate(() => { for (const d of document.querySelectorAll('details')) d.open = true });
    const need = 50 - (await p.evaluate(() => JSON.parse(localStorage.mgr1).kc.length)) % 50;
    for (let i = 0; i < need; i++) await p.click('#cg [data-c]:not(.on)');
    const t = await p.$eval('#toast', e => e.classList.contains('on') ? e.textContent : '');
    ok('milestone toast every 50 characters', !toastAtStart && /\d+ characters known!/.test(t), t);
    await ctx.close();
  }
  // Drill: a text's cards repeat endlessly without touching their schedule; several texts can be picked.
  {
    const { ctx, p } = await device();
    await p.click('#sgo'); await p.waitForTimeout(300);
    const ws = ['学生', '医生', '爸爸', '妈妈', '朋友', '喜欢', '今天', '我们', '什么', '老师'];
    await setState(p, "s.cards={};for(const w of a.ws)s.cards[w]={...a.c,due:Date.now()+9e8};s.set.cur='t01';s.set.mode='mix';s.set.ans='f'", { ws, c: card() });
    await p.goto(URL0 + '#read'); await p.reload(); await p.waitForTimeout(500);
    const before = await p.evaluate(() => localStorage.mgr1);
    await p.click('#rmore'); await p.click('#drl'); await p.waitForTimeout(300);
    let seen = 0;
    for (let i = 0; i < 12; i++) {
      if (await p.$('#show')) await p.click('#show');
      else if (await p.$('[data-o]:not([disabled])')) await p.click('[data-o]:not([disabled])');
      else if (await p.$('[data-bb]:not([disabled])')) { await p.click('[data-bb]:not([disabled])'); await p.click('#bchk'); }
      else if (await p.$('#ichk')) await p.click('#ichk');
          else if (await p.$('#hwx')) await p.click('#hwx');
      await p.waitForTimeout(60);
      const g = await p.$('[data-g]'); if (g) { await g.click(); seen++; } await p.waitForTimeout(60);
    }
    const still = !!(await p.$('#drx')) && !(await p.textContent('#fc')).includes('Done for now');
    const sched = await p.evaluate(() => JSON.stringify(Object.values(JSON.parse(localStorage.mgr1).cards).map(c => c.due)));
    ok('drill keeps going and leaves the schedule alone', seen == 12 && !!still && sched == JSON.stringify(Object.values(JSON.parse(before).cards).map(c => c.due)), seen + ' graded');
    await p.click('#drx'); await p.waitForTimeout(200);
    await p.goto(URL0 + '#library'); await p.waitForTimeout(300);
    await p.click('#dsel');
    const tiles = await p.$$('#lib .tc:not([disabled])'); await tiles[0].click(); await tiles[1].click();
    const cnt = await p.textContent('#dcnt');
    await p.click('#dgo'); await p.waitForTimeout(300);
    const head = await p.textContent('#fc .mute');
    ok('drill several texts from the library', /^2 texts/.test(cnt) && /\+1/.test(head), cnt + ' / ' + head);
    ok('no page errors (drill)', !p.errs.length, p.errs.join('; '));
    await ctx.close();
  }
  // Hands-free: speaks a prompt, waits, says the answer; keys skip ahead; both directions work.
  {
    const { ctx, p } = await device();
    await p.click('#sgo'); await p.waitForTimeout(300);
    await setState(p, "s.cards={};for(const w of ['朋友','学生','医生'])s.cards[w]={...a.c,zh:'他是我的好朋友。',en:'He is my good friend.'};s.set.mode='listen';s.set.ld='e';s.set.pyu='w'", { c: card() });
    await p.addInitScript(() => { HTMLMediaElement.prototype.canPlayType = () => ''; });
    await p.addInitScript(() => { window.__said = []; speechSynthesis.speak = u => { window.__said.push(u.text); setTimeout(() => u.onend && u.onend(), 30); }; });
    await p.goto(URL0 + '#cards'); await p.reload(); await p.waitForTimeout(500);
    await p.click('#hfp'); await p.waitForTimeout(250);
    const q1 = await p.textContent('#hfc');
    await p.keyboard.press('ArrowRight'); await p.waitForTimeout(250);
    const a1 = await p.textContent('#hfc');
    const said = await p.evaluate(() => window.__said.join('|'));
    ok('hands-free asks in English, then answers in Chinese', /How would you say/.test(said) && !/[朋学医]/.test(q1) && /[朋学医]/.test(a1), said);
    await p.click('[data-ld="z"]'); await p.waitForTimeout(250);
    await p.keyboard.press('ArrowRight'); await p.waitForTimeout(250); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(250);
    const said2 = await p.evaluate(() => window.__said.slice(-4).join('|'));
    await p.click('#hfr'); await p.waitForTimeout(300);
    const replay = await p.evaluate(() => window.__said.at(-1));
    await p.keyboard.press(' '); await p.waitForTimeout(150);
    const playing = await p.textContent('#hfp');
    await p.keyboard.press(' '); await p.waitForTimeout(150);
    const paused = playing == 'Pause' && await p.textContent('#hfp');
    ok('hands-free 中 → EN, sentences, replay and pause', /[一-龥]/.test(replay) && replay != '比如说' && paused == 'Play', said2 + ' / ' + replay);
    ok('no page errors (hands-free)', !p.errs.length, p.errs.join('; '));
    await ctx.close();
  }
  // Welcome back: first open of a new day greets with the streak, once.
  {
    const { ctx, p } = await device();
    await p.click('#sgo'); await p.waitForTimeout(300);
    await setState(p, "const d=n=>{const x=new Date();x.setDate(x.getDate()-n);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};s.days={[d(1)]:5,[d(2)]:3}");
    await p.evaluate(() => localStorage.mgr1hi = '2000-01-01');
    await p.reload(); await p.waitForTimeout(600);
    const txt = await p.isVisible('#hi.on') ? await p.textContent('#hi') : '';
    await p.click('#hib'); await p.reload(); await p.waitForTimeout(600);
    ok('welcome back once a day with the streak', /Welcome back/.test(txt) && /2-day streak/.test(txt) && !(await p.isVisible('#hi.on')), txt);
    await ctx.close();
  }
  // Recorded audio: downloaded once in the background, then hands-free plays clips (also offline) instead of speech synthesis.
  {
    const { ctx, p } = await device();
    await p.addInitScript(() => { window.__plays = 0; window.__said = 0; const pl = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { if (/^blob:/.test(this.src)) window.__plays++; return pl.call(this); }; const st = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...x) { if (this.buffer && this.buffer.getChannelData(0).some(v => v)) window.__plays++; return st.apply(this, x); }; speechSynthesis.speak = u => { window.__said++; setTimeout(() => u.onend && u.onend(), 30); }; });
    await p.click('#sgo');
    const AR = process.env.AUDIO_ROOT || path.join(ROOT, '..', 'mandarin-reader-audio');
    const sib = fs.existsSync(path.join(AR, 'audio/index.json'));
    const packs = JSON.parse(fs.readFileSync(path.join(sib ? AR : ROOT, 'audio/index.json'))).packs.length;
    const fromSibling = [], fromOld = []; p.on('request', q => { const u = q.url(); if (u.includes('/mandarin-reader-audio/audio/p')) fromSibling.push(u); else if (/\/\/[^/]+\/audio\/p/.test(u)) fromOld.push(u); });
    let cached = 0;
    for (let i = 0; i < 60 && cached < packs + 1; i++) { await p.waitForTimeout(500); cached = await p.evaluate(async () => (await (await caches.open('mgr-audio')).keys()).length); }
    ok('audio downloads in the background from the audio site', cached == packs + 1 && (!sib || fromSibling.length > 0 && !fromOld.length), cached + ' of ' + (packs + 1) + ', ' + fromSibling.length + ' from the audio site, ' + fromOld.length + ' from the old place');
    await setState(p, "s.cards={};for(const w of ['学生'])s.cards[w]={...a.c,zh:'我是学生。',en:'I am a student.'};s.set.mode='listen';s.set.ld='z';s.set.pyu='w'", { c: card() });
    for (const off of [false, true]) {
      await ctx.setOffline(off);
      await p.goto(URL0 + '#cards'); await p.reload(); await p.waitForTimeout(800);
      await p.click('#hfp'); await p.waitForTimeout(1500);
      const r = await p.evaluate(() => [window.__plays, window.__said]);
      ok(`hands-free plays recorded clips${off ? ' offline' : ''}`, r[0] > 0 && r[1] == 0 && await p.isHidden('#hfau'), r.join(' plays, ') + ' spoken');
      await p.click('#hfp');
    }
    // Speed slider: slower Chinese clips play longer (time-stretched), the setting is saved, and the reader shares it.
    await ctx.setOffline(false);
    await p.evaluate(() => { const st = AudioBufferSourceNode.prototype.start; window.__dur = 0; AudioBufferSourceNode.prototype.start = function (...x) { if (this.buffer && this.buffer.getChannelData(0).some(v => v)) window.__dur = Math.max(window.__dur, this.buffer.duration); return st.apply(this, x); }; });
    const durAt = async r => { await p.evaluate(r => { const i = document.querySelector('#fc .spd input'); i.value = r; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); window.__dur = 0; }, r); await p.click('#hfr'); await p.waitForTimeout(2500); return p.evaluate(() => window.__dur); };
    const d1 = await durAt(1), d7 = await durAt(0.7);
    ok('speed slider slows recorded Chinese', d1 > 0 && d7 > d1 * 1.25, d1.toFixed(2) + 's at 1×, ' + d7.toFixed(2) + 's at 0.7×');
    ok('speed shows on the slider label', (await p.textContent('#fc .spd output')) == '0.70×');
    await p.click('#hfp').catch(() => {}); await p.goto(URL0 + '#read'); await p.reload(); await p.waitForTimeout(600);
    ok('reader keeps the same speed', (await p.inputValue('#rspd input')) == '0.7' && (await p.textContent('#rsb')) == '0.70×');
    await p.evaluate(() => { window.__plays = 0; window.__said = 0; }); await p.click('#lsn'); await p.waitForTimeout(1500);
    const lr = await p.evaluate(() => [window.__plays, window.__said, document.querySelector('#lsn').textContent]);
    await p.click('#lsn'); await p.waitForTimeout(300);
    ok('reader Listen uses the recorded voice, and Stop stops it', lr[0] > 0 && lr[1] == 0 && lr[2] == 'Stop' && (await p.textContent('#lsn')) == 'Listen', lr.join(', '));
    // Listen first: the card plays before any text shows, then reveals it.
    await setState(p, "s.set.mode='ear';s.set.pyu='s';for(const k in s.cards)s.cards[k].due=Date.now()-1000");
    await p.evaluate(() => { window.__plays = 0; window.__said = 0; });
    await p.goto(URL0 + '#cards'); await p.reload(); await p.waitForTimeout(1200);
    const ear0 = await p.evaluate(() => [!!document.querySelector('#fc .hz.ear'), !document.querySelector('#fc .card').textContent.includes('学生'), window.__plays + window.__said]);
    await p.click('#fc .icon[data-say]'); await p.waitForTimeout(800);
    ear0[2] = await p.evaluate(() => window.__plays + window.__said);
    await p.keyboard.press(' '); await p.waitForTimeout(300);
    const ear1 = await p.textContent('#fc .card');
    ok('listen first plays, then reveals', ear0[0] && ear0[1] && ear0[2] > 0 && ear1.includes('学生') && ear1.includes('student'), JSON.stringify(ear0) + ' ' + ear1.slice(0, 40));
    ok('no page errors (audio)', !p.errs.length, p.errs.join('; '));
    await ctx.close();
  }
  // Sentence mining: a reader sentence becomes its own card, reviewed as a whole sentence.
  {
    const { ctx, p } = await device();
    await p.click('#sgo'); await p.waitForTimeout(300); await p.evaluate(() => document.getElementById('hi')?.classList.remove('on'));
    await p.click('#txt .w'); await p.waitForTimeout(200);
    await p.click('#pop [data-act="scard"]'); await p.waitForTimeout(200);
    const lab = await p.textContent('#pop [data-act="sun"]');
    const st = await p.evaluate(() => Object.entries(JSON.parse(localStorage.mgr1).cards).filter(([k, c]) => c.s).map(([k, c]) => [k, c.en, c.tid]));
    await setState(p, "for(const k in s.cards)if(!s.cards[k].s)delete s.cards[k]");
    await p.goto(URL0 + '#cards'); await p.reload(); await p.waitForTimeout(600); await p.evaluate(() => document.getElementById('hi')?.classList.remove('on'));
    const front = await p.textContent('#fc .ctx.sc').catch(() => '');
    await p.click('#show'); await p.waitForTimeout(200);
    const back = await p.textContent('#fc .card');
    await p.click('[data-g="3"]'); await p.waitForTimeout(200);
    const after = await p.evaluate(() => Object.values(JSON.parse(localStorage.mgr1).cards).filter(c => c.s)[0]);
    ok('sentence mining: add a sentence card and review it', st.length == 1 && lab == 'Remove card' && front == st[0][0] && back.includes(st[0][1]) && after.reps == 1, JSON.stringify([st, lab, front]));
    await p.goto(URL0 + '#words'); await p.waitForTimeout(400);
    ok('sentence cards show in the card list', (await p.textContent('#ctab')).includes(st[0][1].slice(0, 20)));
    ok('no page errors (sentence cards)', !p.errs.length, p.errs.join('; '));
    await ctx.close();
  }
  // Today: reviews, then new words from a text, then that text; finishing it ends the session.
  {
    const { ctx, p } = await device();
    await p.click('#sgo'); await p.waitForTimeout(300);
    await setState(p, "s.cards['学生']={...a,zh:'我是学生。',en:'I am a student.'};s.set.mode='mcm'", card());
    await p.reload(); await p.waitForTimeout(600); await p.evaluate(() => document.getElementById('hi')?.classList.remove('on'));
    await p.click('#quest'); await p.click('[data-pm="5"]'); await p.waitForTimeout(400);
    const h0 = await p.evaluate(() => location.hash);
    await p.click('#show'); await p.click('[data-g="3"]'); await p.waitForTimeout(200);
    const next1 = await p.textContent('#fc [data-pgo]');
    await p.click('#fc [data-pgo]'); await p.waitForTimeout(300);
    const plan = await p.evaluate(() => JSON.parse(localStorage.mgr1plan));
    for (let i = 0; i < 20 && await p.$('#fc [data-g], #show'); i++) { await p.click('#show', { timeout: 300 }).catch(() => {}); await p.click('[data-g="3"]', { timeout: 300 }).catch(() => {}); await p.waitForTimeout(100); }
    await p.click('#fc [data-pgo]'); await p.waitForTimeout(400);
    const h2 = await p.evaluate(() => location.hash), title = await p.textContent('#rt');
    await p.click('#fin'); await p.waitForTimeout(300);
    for (let i = 0; i < 3 && await p.$('#fl [data-cq]'); i++) { await p.click('#fl [data-cq="0"]'); await p.waitForTimeout(1700); }
    await p.click('#fok'); await p.waitForTimeout(400);
    const fin = await p.evaluate(() => JSON.parse(localStorage.mgr1plan).done);
    ok('today: reviews, new words, then the text', h0 == '#cards' && /3 new words/.test(next1) && plan.nw.length == 3 && plan.step == 1 && h2 == '#read' && fin, JSON.stringify([h0, next1, plan.nw, h2, title, fin]));
    ok('no page errors (today)', !p.errs.length, p.errs.join('; '));
    await ctx.close();
  }
  // Comprehension: finishing a text asks up to 3 meaning questions; a miss becomes a sentence card.
  {
    const { ctx, p } = await device();
    await p.click('#sgo'); await p.waitForTimeout(300); await p.evaluate(() => document.getElementById('hi')?.classList.remove('on'));
    await p.click('#fin'); await p.waitForTimeout(200);
    const n = await p.$$eval('#fl [data-cq]', x => x.length), sub = await p.textContent('#fsub');
    await p.click('#fl [data-cq="0"]'); await p.waitForTimeout(100);
    const marked = await p.$$eval('#fl .ok', x => x.length);
    for (let i = 0; i < 2; i++) { await p.waitForTimeout(1700); await p.click('#fl [data-cq="1"]'); }
    await p.waitForTimeout(1700);
    const words = await p.$$eval('#fl .fin', x => x.length);
    const st = await p.evaluate(() => { const s = JSON.parse(localStorage.mgr1); return [s.cq?.t01, Object.values(s.cards).filter(c => c.s).length] });
    ok('comprehension questions after a text', n == 4 && sub == '1 / 3' && marked == 1 && words > 0 && st[0][1] == 3 && st[1] == 3 - st[0][0], JSON.stringify([n, sub, marked, words, st]));
    ok('no page errors (comprehension)', !p.errs.length, p.errs.join('; '));
    await ctx.close();
  }
  // Weak spots: wrong picks are remembered as pairs; the drill puts the confused word among the choices.
  {
    const { ctx, p } = await device();
    await p.click('#sgo'); await p.waitForTimeout(300);
    await setState(p, "for(const w of ['已','己','学生','医生'])s.cards[w]={...a,lapses:w=='学生'?2:0};s.cf={'已':{'己':3},'己':{'已':3},'医生':{'~t':2}};s.set.mode='mix'", card());
    await p.goto(URL0 + '#words'); await p.reload(); await p.waitForTimeout(500); await p.evaluate(() => document.getElementById('hi')?.classList.remove('on'));
    const sec = await p.textContent('#recap');
    await p.click('#wkd'); await p.waitForTimeout(500);
    const seen = [];
    // The drill order is random and wrong picks come back soon, so look at up to 20 cards for the pair.
    for (let i = 0; i < 20 && !seen.some(([, o]) => o.includes('已') && o.includes('己')); i++) { const t = await p.evaluate(() => [document.querySelector('#fc .card').textContent, [...document.querySelectorAll('#fc [data-o]')].map(b => b.textContent.slice(1)).join(',')]); seen.push(t); await p.click('#fc [data-o="0"]').catch(() => {}); await p.click('#fc [data-g]').catch(() => {}); await p.waitForTimeout(120); }
    const pair = seen.some(([, o]) => o.includes('已') && o.includes('己'));
    ok('weak spots list and contrast drill', sec.includes('Weak spots') && sec.includes('↔') && pair && seen[0][0].includes('Weak') === false, JSON.stringify(seen.slice(0, 3)));
    ok('no page errors (weak spots)', !p.errs.length, p.errs.join('; '));
    await ctx.close();
  }
  // Write: draw the character stroke by stroke; a clean drawing grades as correct.
  {
    const { ctx, p } = await device();
    await p.click('#sgo'); await p.waitForTimeout(300);
    await setState(p, "s.cards={'人':a};s.set.mode='write'", card());
    await p.goto(URL0 + '#cards'); await p.reload(); await p.waitForSelector('#hwb svg', { timeout: 10000 }).catch(() => {});
    await p.evaluate(() => document.getElementById('hi')?.classList.remove('on'));
    const md = JSON.parse(fs.readFileSync(path.join(ROOT, 'strokes', String('人'.codePointAt(0) % 64).padStart(2, '0') + '.json')))['人'][1];
    const bx = await (await p.$('#hwb svg')).boundingBox(), pad = 14, sc = (bx.width - 2 * pad) / 1024;
    for (const m of md) { const pts = m.map(([x, y]) => [bx.x + pad + x * sc, bx.y + pad + (900 - y) * sc]); await p.mouse.move(...pts[0]); await p.mouse.down(); for (const q of pts.slice(1)) await p.mouse.move(...q, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(250); }
    await p.waitForTimeout(900);
    const t = await p.textContent('#fc');
    await p.click('[data-g="3"]'); await p.waitForTimeout(200);
    const reps = await p.evaluate(() => JSON.parse(localStorage.mgr1).cards['人'].reps);
    ok('write: drawing the strokes grades the card', t.includes('Correct') && reps == 3, t.slice(-40) + ' reps ' + reps);
    ok('no page errors (write)', !p.errs.length, p.errs.join('; '));
    await ctx.close();
  }
  // Activity grid in My words; backup and sync live in Settings.
  {
    const { ctx, p } = await device();
    await p.click('#sgo'); await p.waitForTimeout(300);
    await setState(p, "const k=new Date();const d=k.getFullYear()+'-'+String(k.getMonth()+1).padStart(2,'0')+'-'+String(k.getDate()).padStart(2,'0');s.tm={[d]:{a:600,b:1300}};s.days[d]=3");
    await p.goto(URL0 + '#words'); await p.reload(); await p.waitForTimeout(500);
    const cols = await p.$$eval('#heat .hg>div', x => x.length), top = await p.$$eval('#heat .hg .l4', x => x.map(i => i.title));
    await p.click('#setb:visible, .navg:visible'); await p.waitForTimeout(300);
    ok('activity grid and settings page', cols == 53 && top.length == 1 && /32 min/.test(top[0]) && await p.isVisible('#cpy') && !(await p.isVisible('#heat')), cols + ' ' + top);
    ok('no page errors (activity)', !p.errs.length, p.errs.join('; '));
    await ctx.close();
  }
  // First-run tour: shows once after setup, steps through, and can be replayed from Settings.
  {
    const { ctx, p } = await device(null, { tour: true });
    await p.click('#sgo'); await p.waitForTimeout(600);
    const on = await p.isVisible('#tour'); const steps = [];
    for (let i = 0; i < 6; i++) { await p.waitForTimeout(450); const sp = await p.evaluate(() => { const r = document.getElementById('tspot').getBoundingClientRect(); return r.width > 0 && r.height > 0 }); steps.push(await p.textContent('#th') + '@' + (await p.evaluate(() => location.hash)) + (sp ? '' : '!')); await p.click('#tnext'); }
    const off = !(await p.isVisible('#tour'));
    await p.reload(); await p.waitForTimeout(600); const again = await p.isVisible('#tour');
    await p.goto(URL0 + '#settings'); await p.click('#tourb'); const re = await p.isVisible('#tour'); await p.click('#tskip');
    ok('first-run tour shows once and replays from Settings', on && off && !again && re && steps.length == 6 && !steps.join().includes('!') && steps[3].includes('#cards') && steps[4].includes('#words'), steps.join(' / '));
    ok('no page errors (tour)', !p.errs.length, p.errs.join('; '));
    await ctx.close();
  }
  // Flashcard sentences: words open the same pop-up as the reader; the tested word only after revealing.
  {
    const { ctx, p } = await device();
    await p.click('#sgo'); await p.waitForTimeout(300);
    await setState(p, "s.cards={'几':{...a,zh:'你好！你们几位？',en:'Hello! How many of you?'}};s.set.mode='mcm';s.set.ans='f';s.set.pyu='w'", card());
    await p.goto(URL0 + '#cards'); await p.reload(); await p.waitForTimeout(600);
    const before = await p.$$eval('#fc .w', x => x.map(e => e.dataset.w));
    await p.click('#show'); await p.waitForTimeout(200);
    const after = await p.$$eval('#fc .w', x => x.map(e => e.dataset.w));
    await p.click('#fc .w[data-w="位"]'); await p.waitForTimeout(200);
    const pop = await p.isVisible('#pop') && (await p.textContent('#pop .hz')) == '位';
    ok('flashcard sentence words open the pop-up', !before.includes('几') && after.includes('几') && after.includes('位') && pop, JSON.stringify([before, after, pop]));
    ok('no page errors (card words)', !p.errs.length, p.errs.join('; '));
    await ctx.close();
  }
  // Radicals: two new ones a day join the review, labelled 部首 Radical, with all forms; old parts progress carries over;
  // later reviews ask meaning, form or which radical a character has; My words lists all 214.
  {
    const { ctx, p } = await device(null, { rad: true });
    await p.click('#sgo'); await p.waitForTimeout(300);
    await setState(p, "s.cards={'爱好':{...a}};s.pk={'氵':3};s.set.mode='mcm';s.set.ans='f'", card());
    await p.goto(URL0 + '#cards'); await p.reload(); await p.waitForSelector('#fc .card');
    await p.evaluate(() => document.getElementById('hi')?.remove());
    const seen = [];
    for (let i = 0; i < 5 && await p.$('#show'); i++) {
      seen.push(await p.evaluate(() => [document.querySelector('#fc .rlab')?.textContent || '', document.querySelector('#fc .card .hz')?.textContent || '']));
      await p.click('#show'); await p.waitForTimeout(100);
      if (await p.$('#fc .rlab')) seen.push(await p.evaluate(() => document.querySelector('#fc .card').textContent.includes('Also a word')));
      await p.click('[data-g="3"]'); await p.waitForTimeout(100);
    }
    const rk = await p.evaluate(() => Object.keys(JSON.parse(localStorage.mgr1).rk || {}).sort().join(''));
    ok('two new radicals a day in the review, labelled, all forms, also-a-word note; parts progress kept', JSON.stringify(seen) == JSON.stringify([['', '爱好'], ['部首 Radical', '手 扌 龵'], true, ['部首 Radical', '口'], true]) && rk == '口手水', JSON.stringify(seen) + ' ' + rk);
    await setState(p, "s.cards={};s.set.rpd=0;s.rk={};for(const k of ['手','水','口','人','木','心'])s.rk[k]={ivl:3,ease:2.5,reps:2,lapses:0,due:0,add:1,m:1}");
    await p.goto(URL0 + '#cards'); await p.reload(); await p.waitForSelector('#fc .card'); await p.evaluate(() => document.getElementById('hi')?.remove());
    const asks = new Set(); let allRight = true;
    for (let i = 0; i < 6 && await p.$('#fc [data-o]'); i++) {
      asks.add(await p.textContent('#fc .card + .opts + p, #fc p.mute').catch(() => ''));
      const n = await p.$$eval('#fc [data-o]', x => x.length); if (n != 4) allRight = false;
      await p.click('#fc [data-o="0"]'); await p.waitForTimeout(80); await p.click('#fc [data-g]'); await p.waitForTimeout(80);
    }
    await p.goto(URL0 + '#words'); await p.waitForTimeout(500);
    const n = await p.$$eval('.pgrid span', x => x.length);
    await p.click('#pkd'); await p.waitForTimeout(500);
    const drill = await p.evaluate(() => !!document.querySelector('#fc .rlab'));
    ok('radical questions with 4 choices; My words lists 214; Practise radicals', allRight && asks.size >= 2 && n >= 214 && drill, [allRight, [...asks].join('/'), n, drill].join(' | '));
    ok('no page errors (radicals)', !p.errs.length, p.errs.join('; '));
    await ctx.close();
  }
  // Tone pairs: a 4x5 grid in My words and a listening drill that asks for the tone pattern.
  {
    const { ctx, p } = await device();
    await p.click('#sgo'); await p.waitForTimeout(300);
    await p.goto(URL0 + '#words'); await p.waitForTimeout(500);
    const n = await p.$$eval('.tpg span', x => x.length);
    await p.click('#tpd'); await p.waitForTimeout(500);
    const ear = await p.textContent('#fc .card .hz');
    const opts = await p.evaluate(() => [...document.querySelectorAll('#fc [data-o]')].map(b => b.textContent.slice(1)));
    await p.click('#fc [data-o="0"]'); await p.waitForTimeout(200);
    const w = await p.textContent('#fc .card .hz');
    const st = await p.evaluate(() => Object.values(JSON.parse(localStorage.mgr1).tp || {}).reduce((a, v) => a + v[1], 0));
    ok('tone pair grid and drill', n == 20 && ear == '听' && opts.length == 4 && new Set(opts).size == 4 && opts.every(o => /^m[aāáǎà] m[aāáǎà]$/.test(o)) && [...w].length == 2 && st == 1, [n, ear, opts.join('|'), w, st].join(' '));
    ok('no page errors (tone pairs)', !p.errs.length, p.errs.join('; '));
    await ctx.close();
  }
  // Measure words and grammar: blanks in sentences from texts, with a short note after answering.
  {
    const { ctx, p } = await device();
    await p.click('#sgo'); await p.waitForTimeout(300);
    await p.goto(URL0 + '#words'); await p.waitForTimeout(500);
    const n = await p.$$eval('.gmg span', x => x.length);
    await p.click('#gmd'); await p.waitForTimeout(500);
    const f = await p.evaluate(() => [document.querySelector('#fc .card mark')?.textContent, [...document.querySelectorAll('#fc [data-o]')].map(b => b.textContent.slice(1))]);
    await p.click('#fc [data-o="0"]'); await p.waitForTimeout(200);
    const note = await p.evaluate(() => [document.querySelector('#fc .card mark')?.textContent, document.querySelector('#fc .card .mean')?.textContent || '']);
    const st = await p.evaluate(() => Object.values(JSON.parse(localStorage.mgr1).gm || {}).reduce((a, v) => a + v[1], 0));
    ok('measure word and grammar drill', n >= 3 && f[0] == '＿' && f[1].length >= 3 && new Set(f[1]).size == f[1].length && f[1].includes(note[0]) && note[1].length > 1 && st == 1, JSON.stringify([n, f, note, st]));
    ok('no page errors (grammar)', !p.errs.length, p.errs.join('; '));
    await ctx.close();
  }
  // Handwriting fonts are bundled, so they work without Google Fonts or a CDN.
  {
    const { ctx, p } = await device();
    await ctx.route(/fonts\.googleapis|gstatic|jsdelivr/, r => r.abort());
    await p.click('#sgo'); await p.waitForTimeout(300);
    const got = [];
    for (const [k, f] of [['kai', 'Du Kai'], ['xing', 'Du Xing'], ['cao', 'Du Cao']]) {
      await p.goto(URL0 + '#settings'); await p.selectOption('#fnt', k); await p.goto(URL0 + '#read'); await p.waitForTimeout(400);
      got.push(await p.evaluate(async f => { await document.fonts.load('20px "' + f + '"', '我的家'); return document.fonts.check('20px "' + f + '"', '我的家'); }, f));
    }
    ok('handwriting fonts load from the app itself', got.every(Boolean), got.join());
    await ctx.close();
  }
  // Typed cards: tone numbers narrow candidates; with the right tones the answer is always offered, even a rare character.
  {
    const { ctx, p } = await device();
    await p.click('#sgo'); await p.waitForTimeout(300);
    await setState(p, "s.cards={'羽':a};s.set.mode='py';s.set.pyu='w'", card());
    await p.goto(URL0 + '#cards'); await p.reload(); await p.waitForSelector('#ime');
    await p.fill('#ime', 'yu3'); await p.waitForTimeout(200);
    const c = await p.$$eval('#cands [data-w]', x => x.map(e => e.dataset.w));
    await p.fill('#ime', 'yu4'); await p.waitForTimeout(200);
    const c4 = await p.$$eval('#cands [data-w]', x => x.map(e => e.dataset.w));
    await p.fill('#ime', 'ni3hao'); await p.waitForTimeout(200);
    const nh = await p.$$eval('#cands [data-w]', x => x.map(e => e.dataset.w));
    ok('tone numbers narrow the candidates and always offer the answer', c.includes('羽') && c.length <= 9 && !c4.includes('羽') && nh.includes('你好'), [c, c4, nh].map(x => x.join(' ')).join(' / '));
    ok('no page errors (ime)', !p.errs.length, p.errs.join('; '));
    await ctx.close();
  }
  // Typed sentences: Words|Sentences switch on EN → 中 typed; easiest sentence first, tagged New; progress is kept. New word cards are tagged too.
  {
    const { ctx, p } = await device();
    await p.click('#sgo'); await p.waitForTimeout(300);
    await setState(p, "s.cards={'羽':{...a,reps:0,lapses:0}};s.set.mode='py';s.set.pyu='w'", card());
    await p.goto(URL0 + '#cards'); await p.reload(); await p.waitForSelector('#ime');
    const nw = await p.$('.card .newb');
    await p.click('#txs [data-tx="s"]'); await p.waitForSelector('#ime');
    const en = await p.$eval('#fhint', e => e.textContent), tag = !!(await p.$('.card .newb')), cnt = await p.$eval('.card .cnt', e => e.textContent);
    await p.fill('#ime', 'hao3de'); await p.waitForTimeout(200);
    await p.click('#cands [data-w="好的"]'); await p.click('#ichk'); await p.waitForTimeout(200);
    const res = await p.$eval('#fc', e => e.textContent.includes('Correct'));
    await p.click('[data-g="3"]'); await p.waitForTimeout(200);
    const st = await p.evaluate(() => JSON.parse(localStorage.mgr1).tx);
    await p.click('#txs [data-tx="w"]'); await p.waitForTimeout(200);
    const back = await p.$eval('#fhint', e => e.textContent);
    ok('typed sentences start easy, are tagged New and keep progress', !!nw && en == 'OK, sure' && tag && /^0\//.test(cnt) && res && st?.['x:0']?.[0] == 1 && back != en, [!!nw, en, tag, cnt, res, JSON.stringify(st), back].join(' | '));
    ok('no page errors (typed sentences)', !p.errs.length, p.errs.join('; '));
    await ctx.close();
  }
  // Names (小王) offer no card; tapping one of their characters opens that character alone, which can be added, with a way back.
  {
    const { ctx, p } = await device();
    await p.click('#sgo'); await p.waitForTimeout(300);
    await setState(p, "s.set.cur='t19'");
    await p.goto(URL0 + '#read'); await p.reload(); await p.waitForSelector('#txt .w[data-w="小王"]');
    const cls = await p.$eval('#txt .w[data-w="小王"]', e => e.className);
    await p.click('#txt .w[data-w="小王"]'); await p.waitForSelector('#pop.on');
    const nameV = await p.$eval('#pop', e => [e.querySelector('.ph .hz').textContent, !!e.querySelector('[data-act="card"]'), e.textContent.includes('Name')]);
    await p.click('#pop [data-chr="王"]'); await p.waitForTimeout(150);
    const chV = await p.$eval('#pop', e => [e.querySelector('.ph .hz').textContent, !!e.querySelector('[data-act="card"]')]);
    await p.click('#pop [data-act="card"]'); await p.waitForTimeout(250);
    const after = await p.$eval('#pop', e => [e.classList.contains('on'), e.querySelector('.ph .hz').textContent, !!e.querySelector('[data-act="uncard"]')]);
    const saved = await p.evaluate(() => !!JSON.parse(localStorage.mgr1).cards['王']);
    // On a phone the full-screen pop-up lists them straight away; the Used in button is for the small desktop pop-up.
    const hid = await p.$eval('#pop .uil', e => !e.hidden && getComputedStyle(e).display != 'none');
    const ui = await p.$$eval('#pop .uil [data-chr]', x => x.map(e => e.dataset.chr));
    await p.click('#pop .uil [data-chr]'); await p.waitForTimeout(150);
    const sub = await p.$eval('#pop .ph .hz', e => e.textContent);
    ok('Used in lists up to 4 common words, shown at once on the phone', hid && ui.length >= 2 && ui.length <= 4 && ui.every(w => w.includes('王')) && sub == ui[0], [hid, ui, sub].join(' | '));
    await p.click('#pop [data-act="back"]'); await p.waitForTimeout(150);
    const back1 = await p.$eval('#pop .ph .hz', e => e.textContent);
    await p.click('#pop [data-act="back"]'); await p.waitForTimeout(150);
    const back = back1 == '王' ? await p.$eval('#pop .ph .hz', e => e.textContent) : 'x';
    ok('names offer no card; a character inside a word can be added on its own', !/new/.test(cls) && nameV.join() == '小王,false,true' && chV.join() == '王,true' && after.join() == 'true,王,true' && saved && back == '小王', [cls, nameV, chV, after, saved, back].join(' | '));
    ok('no page errors (characters)', !p.errs.length, p.errs.join('; '));
    await ctx.close();
  }
  // Typed answers accept a time phrase on either side of the subject and listed alternatives; flip cards put … on its own line under cut-off meanings.
  {
    const { ctx, p } = await device();
    await p.click('#sgo'); await p.waitForTimeout(300);
    const v = await p.evaluate(() => [imeVars({ zh: '这个周末我有安排了' }), imeVars({ zh: '你今天有空吗？' }), imeVars({ zh: '我请客' }), imeVars({ zh: '谢谢！', alts: ['谢谢你'] })]);
    ok('typed sentences accept realistic other orders and alternatives', v[0].includes('我这个周末有安排了') && v[1].includes('今天你有空吗') && v[2].length == 1 && v[3].includes('谢谢你'), JSON.stringify(v));
    await setState(p, "s.cards={'打':a};s.set.mode='mcm';s.set.ans='f'", card());
    await p.goto(URL0 + '#cards'); await p.reload(); await p.waitForSelector('#show'); await p.click('#show'); await p.waitForTimeout(200);
    const el = await p.evaluate(() => { const m = document.querySelector('.card.fx .mean'); return [!!m?.nextElementSibling?.classList.contains('mell'), m.scrollHeight > m.clientHeight]; });
    await p.click('.mell'); await p.waitForTimeout(100);
    const op = await p.evaluate(() => [document.querySelector('.card.fx .mean').classList.contains('open'), getComputedStyle(document.querySelector('.mell')).display]);
    ok('cut-off meanings end with … on its own line, tap opens them', el.join() == 'true,true' && op.join() == 'true,none', [el, op].join(' | '));
    ok('no page errors (alternatives)', !p.errs.length, p.errs.join('; '));
    await ctx.close();
  }
  // Reviews in blocks: Settings → Review in blocks of any number (10 here); due cards come 10 at a time with a pause in between.
  {
    const { ctx, p } = await device();
    await p.click('#sgo'); await p.waitForTimeout(300);
    await setState(p, "s.cards={};for(const w of a.ws)s.cards[w]={...a.c};s.set.mode='mcm';s.set.ans='f'", { ws: ['人','大','小','山','水','火','木','日','月','天','口','手'], c: card() });
    await p.goto(URL0 + '#settings'); await p.reload(); await p.fill('#blkn', '10'); await p.press('#blkn', 'Tab');
    await p.goto(URL0 + '#cards'); await p.waitForSelector('#show');
    const n0 = await p.$eval('.card .cnt', e => e.textContent);
    for (let i = 0; i < 10; i++) { await p.click('#show'); await p.click('[data-g="3"]'); await p.waitForTimeout(60); }
    const brk = await p.$eval('#fc', e => e.textContent);
    await p.click('#blkgo'); await p.waitForSelector('#show');
    const n1 = await p.$eval('.card .cnt', e => e.textContent);
    ok('due cards come in blocks with a pause between them', n0 == '10 left' && /Block done: 10 reviews/.test(brk) && /2 more due/.test(brk) && n1 == '2 left', [n0, brk.slice(0, 80), n1].join(' | '));
    // A missed card stays in the queue when the block size changes mid-deck.
    const missed = await p.$eval('.card .hz', e => e.textContent);
    await p.click('#show'); await p.click('[data-g="1"]'); await p.waitForTimeout(80);
    await p.goto(URL0 + '#settings'); await p.fill('#blkn', '1'); await p.press('#blkn', 'Tab');
    await p.goto(URL0 + '#cards'); await p.waitForSelector('#show');
    const q = await p.$eval('.card .hz', e => e.textContent);
    ok('a missed card is kept when the block size changes', !!missed && q == missed, [missed, q].join(' | '));
    // Unsolved cards are re-cut to the new size, in the same order: 7 → 3 gives 3, 3, then 1 plus the next due.
    await setState(p, "s.cards={};a.ws.forEach((w,i)=>s.cards[w]={...a.c,due:Date.now()-1e6+i*1000})", { ws: ['人','大','小','山','水','火','木','日','月','天'], c: card() });
    await p.goto(URL0 + '#settings'); await p.reload(); await p.fill('#blkn', '7'); await p.press('#blkn', 'Tab');
    await p.goto(URL0 + '#cards'); await p.waitForSelector('#show');
    await p.goto(URL0 + '#settings'); await p.fill('#blkn', '3'); await p.press('#blkn', 'Tab');
    await p.goto(URL0 + '#cards'); await p.waitForSelector('#show');
    const seq = [];
    for (let k = 0; k < 9; k++) { seq.push(await p.$eval('.card .hz', e => e.textContent)); await p.click('#show'); await p.click('[data-g="3"]'); await p.waitForTimeout(60); if (await p.$('#blkgo')) { seq.push('|'); await p.click('#blkgo'); await p.waitForSelector('#show'); } }
    ok('unsolved cards are re-cut to the new block size in order', seq.join('').startsWith('人大小|山水火|木日月'), seq.join(''));
    // Repeat a block until all right: a block of 3 with one miss runs again (schedule untouched), and a clean pass ends it.
    await setState(p, "s.cards={};a.ws.forEach((w,i)=>s.cards[w]={...a.c,due:Date.now()-1e6+i*1000});s.set.blk=3", { ws: ['人','大','小','山','水'], c: card() });
    await p.goto(URL0 + '#settings'); await p.reload(); const hid = await p.$eval('#bloopr', e => e.hidden); await p.click('#bloop [data-l="1"]');
    await p.goto(URL0 + '#cards'); await p.waitForSelector('#show');
    const grades = async (gs) => { const out = []; for (const g of gs) { out.push(await p.$eval('.card .hz', e => e.textContent)); await p.click('#show'); await p.click(`[data-g="${g}"]`); await p.waitForTimeout(60); } return out; };
    await grades([1, 3, 3, 3]);
    const ivl1 = await p.evaluate(() => JSON.parse(localStorage.mgr1).cards['大'].ivl);
    const r2 = await grades([3, 3, 3]);
    const ivl2 = await p.evaluate(() => JSON.parse(localStorage.mgr1).cards['大'].ivl);
    const end = await p.$eval('#fc', e => e.textContent);
    ok('a block with a miss repeats until one pass is all right', !hid && r2.slice().sort().join('') == ['人','大','小'].sort().join('') && ivl1 == ivl2 && /Block done/.test(end), [hid, r2.join(''), ivl1, ivl2, end.slice(0, 60)].join(' | '));
    ok('no page errors (blocks)', !p.errs.length, p.errs.join('; '));
    await ctx.close();
  }
  // Phone pop-up fills the screen, closes with the bottom-right × or Android back.
  {
    const { ctx, p } = await device();
    await p.setViewportSize({ width: 390, height: 800 });
    await p.click('#sgo'); await p.waitForTimeout(300);
    await setState(p, "s.set.cur='t19'");
    await p.goto(URL0 + '#read'); await p.reload(); await p.waitForSelector('#txt .w[data-w="小王"]');
    await p.click('#txt .w[data-w="小王"]'); await p.waitForTimeout(200);
    const box = await p.evaluate(() => { const r = document.getElementById('pop').getBoundingClientRect(), x = document.getElementById('popx').getBoundingClientRect(); return [r.width, r.height, x.right > 330, x.bottom > 700]; });
    const locked = await p.evaluate(() => { scrollBy(0, 400); return scrollY == 0 || getComputedStyle(document.documentElement).overflow == 'hidden'; });
    await p.goBack(); await p.waitForTimeout(200);
    const closed = await p.evaluate(() => !document.getElementById('pop').classList.contains('on') && location.hash == '#read');
    ok('phone pop-up fills the screen with × bottom right; back closes it', box[0] == 390 && box[1] == 800 && box[2] && box[3] && closed && locked, [box, closed, locked].join(' | '));
    await ctx.close();
  }
  // Android back (a CloseWatcher; Escape stands in for it) closes the after-text panel instead of the app.
  {
    const { ctx, p } = await device();
    await p.setViewportSize({ width: 390, height: 800 });
    await p.click('#sgo'); await p.waitForTimeout(300);
    await p.goto(URL0 + '#read'); await p.waitForSelector('#txt .w');
    await p.evaluate(() => document.getElementById('hi')?.classList.remove('on'));
    await p.click('#rmore'); await p.click('#fin'); await p.waitForTimeout(300);
    const fin = () => p.evaluate(() => document.getElementById('finish').classList.contains('on'));
    const a = await fin(); await p.keyboard.press('Escape'); await p.waitForTimeout(200); const b = await fin();
    await p.click('#fin'); await p.waitForTimeout(300); const c = await fin(); await p.keyboard.press('Escape'); await p.waitForTimeout(200); const d = await fin();
    ok('back closes the after-text panel, every time', a && !b && c && !d, [a, b, c, d].join(' | '));
    await ctx.close();
  }
  // Sentence-style cards offer the combinations behind Hint too (舒服 showed none before).
  {
    const { ctx, p } = await device();
    await p.click('#sgo'); await p.waitForTimeout(300);
    await setState(p, "s.cards={'舒服':a};s.set.mode='mcm';s.set.ans='f';s.set.pyu='s'", card());
    await p.goto(URL0 + '#cards'); await p.reload(); await p.waitForSelector('#show');
    const sent = await p.$('#fc .card .ctx');
    await p.click('#fctx'); await p.waitForTimeout(100);
    const cu = await p.$$eval('#fc .cuf span', x => x.length);
    ok('sentence cards have a Hint with the combinations', !!sent && cu >= 2, [!!sent, cu].join(' | '));
    await p.click('#show'); await p.waitForTimeout(150);
    // Tapping an example opens the whole expression, which lists the words inside it, then their characters.
    const w0 = await p.$eval('#fc .cub .ur', e => e.dataset.w); await p.click('#fc .cub .ur'); await p.waitForTimeout(200);
    const pw = await p.evaluate(() => document.getElementById('pop').classList.contains('on') && document.querySelector('#pop .ph .hz').textContent);
    const parts = await p.$$eval('#pop .chs [data-chr]', x => x.map(e => e.dataset.chr));
    ok('an example opens as a whole, then the words inside it, never the card word again', pw == w0 && parts.join('') == w0 && (w0.length <= 2 || parts.some(x => x.length > 1) || parts.length == w0.length) && !parts.includes('舒服'), [w0, pw, parts].join(' | '));
    await ctx.close();
  }
  // Phone pop-up levels: a sideways swipe and Android back each go up one level.
  {
    const { ctx, p } = await device();
    await p.setViewportSize({ width: 390, height: 800 });
    await p.click('#sgo'); await p.waitForTimeout(300);
    await setState(p, "s.set.cur='t19'");
    await p.goto(URL0 + '#read'); await p.reload(); await p.waitForSelector('#txt .w[data-w="小王"]');
    await p.click('#txt .w[data-w="小王"]'); await p.waitForTimeout(150);
    await p.click('#pop [data-chr="王"]'); await p.waitForTimeout(150);
    const hz = () => p.$eval('#pop .ph .hz', e => e.textContent);
    const a1 = await hz();
    await p.evaluate(() => { const el = document.getElementById('pop'), mk = (x) => [new Touch({ identifier: 1, target: el, clientX: x, clientY: 300 })]; el.dispatchEvent(new TouchEvent('touchstart', { touches: mk(300), changedTouches: mk(300) })); el.dispatchEvent(new TouchEvent('touchend', { touches: [], changedTouches: mk(120) })); });
    await p.waitForTimeout(150); const a2 = await hz();
    await p.click('#pop [data-chr="王"]'); await p.waitForTimeout(150);
    await p.goBack(); await p.waitForTimeout(200); const a3 = await hz(), on3 = await p.$eval('#pop', e => e.classList.contains('on'));
    await p.goBack(); await p.waitForTimeout(200); const on4 = await p.$eval('#pop', e => e.classList.contains('on'));
    ok('swipe and back step up one pop-up level', a1 == '王' && a2 == '小王' && a3 == '小王' && on3 && !on4, [a1, a2, a3, on3, on4].join(' | '));
    ok('no page errors (pop-up levels)', !p.errs.length, p.errs.join('; '));
    await ctx.close();
  }
  // Phone polish: readings per word, sense from the shown sentence, Today as one line, stats only on My words, reader extras behind ⋯.
  {
    const { ctx, p } = await device();
    await p.click('#sgo'); await p.waitForTimeout(300);
    const r = await p.evaluate(() => [charGl('好','爱好',1).d, charGl('好','你好',1).d, sensesOf('爱好','What are your hobbies?')[0].g, charGl('阳','太阳',1).d]);
    const h0 = await p.$eval('#quest', e => e.getBoundingClientRect().height), st0 = await p.$eval('#stats', e => getComputedStyle(e).display);
    const more0 = await p.$eval('#lof', e => getComputedStyle(e).display); await p.click('#rmore'); const more1 = await p.$eval('#lof', e => getComputedStyle(e).display);
    await p.goto(URL0 + '#words'); await p.waitForTimeout(200); const st1 = await p.$eval('#stats', e => getComputedStyle(e).display);
    ok('phone polish: readings, sense, Today line, stats, ⋯', /fond/.test(r[0]) && /good/.test(r[1]) && r[2] == 'hobby' && /^bright, sunny/.test(r[3]) && h0 < 50 && st0 == 'none' && st1 != 'none' && more0 == 'none' && more1 != 'none', JSON.stringify([r, h0, st0, st1, more0, more1]));
    ok('no page errors (phone polish)', !p.errs.length, p.errs.join('; '));
    await ctx.close();
  }
  // Theme lives in Settings: System / Light / Dark, remembered across reloads.
  {
    const { ctx, p } = await device();
    await p.click('#sgo'); await p.waitForTimeout(300);
    const hdr = await p.$$eval('header button, header a', x => x.length);
    await p.goto(URL0 + '#settings'); await p.waitForTimeout(300);
    await p.click('#thms [data-t="light"]'); await p.reload(); await p.waitForTimeout(400);
    const t1 = await p.evaluate(() => [document.documentElement.dataset.theme, document.querySelector('#thms .on')?.dataset.t]);
    await p.click('#thms [data-t=""]');
    const t2 = await p.evaluate(() => [document.documentElement.dataset.theme || '', localStorage.mgr1theme || '']);
    ok('theme setting in Settings', !(await p.$('#thm')) && t1.join() == 'light,light' && t2.join() == ',', JSON.stringify([hdr, t1, t2]));
    ok('no page errors (theme)', !p.errs.length, p.errs.join('; '));
    await ctx.close();
  }
  // Cards: the context sentence waits behind Hint, meanings follow the sense used in context, pop-ups close with ×.
  {
    const { ctx, p } = await device();
    await p.click('#sgo'); await p.waitForTimeout(300);
    await setState(p, "s.cards={'爱好':{...a,zh:'我的爱好很多。',en:'I have lots of hobbies.'}};s.set.mode='mcm';s.set.ans='f';s.set.pyu='w'", card());
    await p.goto(URL0 + '#cards'); await p.reload(); await p.waitForSelector('#show');
    const before = await p.evaluate(() => [!!document.querySelector('#fc .ctx'), !!document.querySelector('#fctx')]);
    await p.click('#fctx'); await p.waitForTimeout(150);
    const hinted = await p.evaluate(() => [!!document.querySelector('#fc .ctx'), document.querySelector('#fc .ctx')?.textContent || '']);
    const cuf = await p.$$eval('#fc .cuf > span', x => x.map(e => e.textContent)), leak = !!(await p.$('#fc .cub'));
    await p.click('#show'); await p.waitForTimeout(150);
    const cub = await p.$$eval('#fc .cub .ur', x => x.map(e => e.textContent));
    ok('Hint shows combinations in Chinese only, the answer adds pinyin and English', cuf.length >= 2 && !leak && cuf.every(t => t.includes('爱好') && !/[a-z]/.test(t)) && cub.length == cuf.length && cub.every(t => /[a-z]{3}/.test(t)), JSON.stringify([cuf, leak, cub]));
    const mean = await p.textContent('#fc .mean');
    const chars = await p.$$eval('#fc .card .hz .w', x => x.map(e => e.dataset.w).join('|'));
    await p.click('#ftr'); await p.waitForTimeout(150);
    const tr = await p.evaluate(() => document.querySelector('#fc .card').textContent.includes('I have lots of hobbies.'));
    await p.click('#fc .ctx .w'); await p.waitForTimeout(150);
    const tr2 = await p.evaluate(() => document.querySelector('#fc .card').textContent.includes('I have lots of hobbies.') && document.querySelector('#pop').classList.contains('on'));
    await p.click('#popx'); await p.waitForTimeout(100);
    const lab = await p.textContent('#ftr'); await p.click('#ftr'); await p.waitForTimeout(150);
    const py = await p.evaluate(() => [!!document.querySelector('#fc .card .py.mute, #fc .card .ctx + .py'), document.querySelector('#fc .card').textContent.includes('I have lots of hobbies.'), document.querySelector('#ftr').textContent]);
    await p.click('#ftr'); await p.waitForTimeout(150);
    const none = await p.evaluate(() => [!document.querySelector('#fc .card .ctx + .py'), !document.querySelector('#fc .card').textContent.includes('I have lots of hobbies.'), document.querySelector('#ftr').textContent]);
    ok('sentence button cycles English, pinyin, nothing', lab == 'pīnyīn' && py.join() == 'true,false,Hide' && none.join() == 'true,true,EN', [lab, py, none].join(' | '));
    await p.click('#fc .card .hz .w'); await p.waitForTimeout(200);
    const open = await p.evaluate(() => document.querySelector('#pop').classList.contains('on') && /爱好/.test(document.querySelector('#pop .ph').textContent) && document.querySelector('#pop').textContent.includes('好'));
    await p.click('#popx'); await p.waitForTimeout(150);
    const closed = await p.evaluate(() => !document.querySelector('#pop').classList.contains('on'));
    ok('context behind Hint, sense from context, pop-up ×', !before[0] && before[1] && hinted[0] && hinted[1].includes('爱好') && /^hobby/.test(mean) && chars == '爱好' && tr && tr2 && open && closed, JSON.stringify([before, hinted, mean, chars, tr, tr2, open, closed]));
    ok('no page errors (hint)', !p.errs.length, p.errs.join('; '));
    await ctx.close();
  }
  // Review spacing follows measured recall on mature reviews.
  {
    const { ctx, p } = await device();
    await p.click('#sgo'); await p.waitForTimeout(300);
    const iv = () => p.evaluate(() => next({ ivl: 10, ease: 2.5, reps: 3, lapses: 0, due: 0 }, 3).ivl);
    const D = "const k=new Date();const d=k.getFullYear()+'-'+String(k.getMonth()+1).padStart(2,'0')+'-'+String(k.getDate()).padStart(2,'0');";
    const base = await iv();
    await setState(p, D + "s.log={[d]:Array.from({length:60},(_,i)=>['x',i%5?1:0,1])}"); await p.reload(); await p.waitForTimeout(400);
    const low = await iv();
    await setState(p, D + "s.log={[d]:Array.from({length:60},()=>['x',1,1])}"); await p.goto(URL0 + '#settings'); await p.reload(); await p.waitForTimeout(400);
    const high = await iv(), lbl = await p.textContent('#trm');
    ok('scheduling follows recall', low < base && high > base && /100%/.test(lbl), [base, low, high, lbl].join(' '));
    ok('no page errors (recall)', !p.errs.length, p.errs.join('; '));
    await ctx.close();
  }
  // Write a sentence: Claude-only; the correction shows hoverable words and can become a card.
  {
    const { ctx, p } = await device();
    await p.click('#sgo'); await p.waitForTimeout(300);
    await setState(p, "s.cards['米饭']=a;s.cards['喜欢']=a", card());
    await p.goto(URL0 + '#words'); await p.reload(); await p.waitForTimeout(500);
    const pwa = await p.$$eval('#cmpi', x => x.length);
    await p.addInitScript(() => { window.__pr = ''; window.claude = { use: async n => n == 'sample' ? async pr => { window.__pr = pr; return { text: '{"ok":false,"zh":"我喜欢吃米饭。","en":"I like eating rice.","note":"吃 is needed before 米饭."}' }; } : null }; });
    await p.reload(); await p.waitForTimeout(800);
    await p.fill('#cmpi', '我喜欢米饭'); await p.click('#cmpc'); await p.waitForTimeout(300);
    const out = await p.evaluate(() => [document.querySelectorAll('#cmpo .w').length, document.querySelector('#cmpo').textContent, /米饭|喜欢/.test(window.__pr)]);
    await p.click('#cmpa'); await p.waitForTimeout(200);
    const has = await p.evaluate(() => !!JSON.parse(localStorage.mgr1).cards['我喜欢吃米饭。']);
    ok('write a sentence with Claude corrections', pwa == 0 && out[0] >= 3 && out[1].includes('I like eating rice.') && out[2] && has, JSON.stringify([pwa, out, has]));
    ok('no page errors (compose)', !p.errs.length, p.errs.join('; '));
    await ctx.close();
  }
  // Listen only hides the text while the whole text plays, then shows it.
  {
    const { ctx, p } = await device();
    await p.addInitScript(() => { HTMLMediaElement.prototype.canPlayType = () => ''; window.__said = []; speechSynthesis.speak = u => { window.__said.push(u.text); }; });
    await p.reload(); await p.waitForSelector('#sgo', { state: 'visible' });
    await p.click('#sgo'); await p.waitForTimeout(300);
    await p.click('#rmore'); await p.click('#lof'); await p.waitForTimeout(300);
    const on = await p.evaluate(() => [document.querySelector('#txt').classList.contains('lo'), document.querySelector('#lof').textContent, window.__said.length]);
    await p.click('#lof'); await p.waitForTimeout(200);
    const off = await p.evaluate(() => [document.querySelector('#txt').classList.contains('lo'), document.querySelector('#lof').textContent]);
    ok('listen only hides then shows the text', on[0] && on[1] == 'Show text' && on[2] > 0 && !off[0] && off[1] == 'Listen only', JSON.stringify([on, off]));
    ok('no page errors (listen only)', !p.errs.length, p.errs.join('; '));
    await ctx.close();
  }
  // Fill the gaps always shows the translation, and reading returns to the saved choice.
  {
    const { ctx, p } = await device();
    await p.click('#sgo'); await p.waitForTimeout(300);
    const before = await p.evaluate(() => [document.querySelector('#txt').classList.contains('tr'), document.querySelector('#trc').checked]);
    await p.click('#rmore'); await p.click('#clz'); await p.waitForTimeout(200);
    const inCz = await p.evaluate(() => [document.querySelector('#txt').classList.contains('tr'), document.querySelector('#trc').checked, document.querySelector('#trc').disabled, document.querySelectorAll('#txt .en').length]);
    await p.click('#clz'); await p.waitForTimeout(200);
    const after = await p.evaluate(() => [document.querySelector('#txt').classList.contains('tr'), document.querySelector('#trc').disabled]);
    ok('fill the gaps shows the translation', !before[0] && inCz[0] && inCz[1] && inCz[2] && inCz[3] > 0 && !after[0] && !after[1], JSON.stringify([before, inCz, after]));
    ok('no page errors (cloze)', !p.errs.length, p.errs.join('; '));
    await ctx.close();
  }
  // Topic units: pick a unit, "Add 10" takes its words, then drill the unit.
  {
    const { ctx, p } = await device();
    await p.click('#sgo'); await p.waitForTimeout(300);
    await p.goto(URL0 + '#words'); await p.waitForTimeout(400);
    const n = await p.$$eval('#units .un', x => x.length);
    await p.click('details[data-th="Food and shopping"] summary'); await p.click('[data-unit="food"]'); await p.waitForTimeout(100);
    const label = await p.textContent('#ahead10');
    await p.click('#ahead10'); await p.waitForTimeout(300);
    const food = '吃 喝 水 饭 米饭 面条 菜 茶 咖啡 啤酒 好吃 饿 渴 辣 不辣 服务员 菜单 买单 结账 打包'.split(' ');
    const added = await cards(p);
    ok('units list and Add 10 from the picked unit', n > 20 && label == 'Add 10 from Eating out' && added.split(',').every(w => food.includes(w)) && added.split(',').length >= 5, n + ' units, ' + label + ': ' + added);
    await p.click('[data-ud="food"]'); await p.waitForTimeout(300);
    const head = await p.textContent('#fc .mute');
    ok('drill a unit', /Eating out/.test(head), head);
    ok('no page errors (units)', !p.errs.length, p.errs.join('; '));
    await ctx.close();
  }
  // Any unit can be drilled, even with no flashcards; the Library filters by theme and unit chips.
  {
    const { ctx, p } = await device();
    await p.click('#sgo'); await p.waitForTimeout(300);
    await setState(p, "s.cards={};s.set.mode='mix';s.set.ans='f'");
    await p.goto(URL0 + '#words'); await p.reload(); await p.waitForTimeout(500);
    await p.click('details[data-th="Daily life"] summary'); await p.click('[data-ud="animals"]'); await p.waitForTimeout(300);
    let graded = 0;
    for (let i = 0; i < 6; i++) {
      if (await p.$('#show')) await p.click('#show');
      else if (await p.$('[data-o]:not([disabled])')) await p.click('[data-o]:not([disabled])');
      else if (await p.$('[data-bb]:not([disabled])')) { await p.click('[data-bb]:not([disabled])'); await p.click('#bchk'); }
      else if (await p.$('#ichk')) await p.click('#ichk');
          else if (await p.$('#hwx')) await p.click('#hwx');
      await p.waitForTimeout(60);
      const g = await p.$('[data-g]'); if (g) { await g.click(); graded++; } await p.waitForTimeout(60);
    }
    const head = await p.textContent('#fc .mute');
    ok('drill a unit with no flashcards, leaving cards untouched', /Animals/.test(head) && graded == 6 && (await cards(p)) == '', head + ', ' + graded + ' graded');
    await p.goto(URL0 + '#words'); await p.waitForTimeout(300);
    if (!(await p.isVisible('[data-ul="family"]'))) await p.click('details[data-th="People"] summary'); await p.click('[data-ul="family"]'); await p.waitForTimeout(400);
    { const t = await p.textContent('#fc'); ok('hands-free a unit with no flashcards', /Family/.test(t) && !!(await p.$('#hfc')), t.slice(0, 120)); }
    await p.goto(URL0 + '#library'); await p.waitForTimeout(300);
    const all = await p.$$eval('#lib .tc', x => x.length);
    await p.click('[data-lt="th:Food and shopping"]'); await p.waitForTimeout(200);
    const th = await p.$$eval('#lib .tc', x => x.length);
    await p.click('[data-lt="food"]'); await p.waitForTimeout(200);
    const un = await p.$$eval('#lib .tc', x => x.length);
    ok('library theme and unit chips filter texts', all > th && th >= un && un > 0, `${all} → ${th} → ${un}`);
    ok('no page errors (unit drill)', !p.errs.length, p.errs.join('; '));
    await ctx.close();
  }
  // Unit rhythm: in a fresh unit, new words arrive gradually and repeat, instead of a new word every card.
  {
    const { ctx, p } = await device();
    await p.addInitScript(() => { HTMLMediaElement.prototype.canPlayType = () => ''; window.__said = []; speechSynthesis.speak = u => { window.__said.push(u.text); setTimeout(() => u.onend && u.onend(), 20); }; });
    await p.click('#sgo'); await p.waitForTimeout(300);
    await setState(p, "s.cards={};s.set.mode='listen';s.set.ld='z';s.set.pyu='w'");
    await p.goto(URL0 + '#words'); await p.reload(); await p.waitForTimeout(500);
    await p.click('details[data-th="Daily life"] summary'); await p.click('[data-ul="animals"]'); await p.waitForTimeout(300);
    const seen = [];
    for (let i = 0; i < 12; i++) { seen.push(await p.$eval('#hfc .hz', e => e.textContent).catch(() => '?')); await p.click('#hfn'); await p.waitForTimeout(40); await p.click('#hfn'); await p.waitForTimeout(40); }
    const distinct = new Set(seen).size;
    ok('unit rhythm repeats new words before adding more', distinct >= 4 && distinct <= 7, seen.join(' '));
    ok('no page errors (rhythm)', !p.errs.length, p.errs.join('; '));
    await ctx.close();
  }
  // Switching away from hands-free during a drill stops the audio.
  {
    const { ctx, p } = await device();
    await p.addInitScript(() => { HTMLMediaElement.prototype.canPlayType = () => ''; window.__n = 0; speechSynthesis.speak = u => { window.__n++; setTimeout(() => u.onend && u.onend(), 20); }; });
    await p.click('#sgo'); await p.waitForTimeout(300);
    await setState(p, "s.cards={};s.set.mode='mix';s.set.ans='f'");
    await p.goto(URL0 + '#words'); await p.reload(); await p.waitForTimeout(500);
    await p.click('details[data-th="Daily life"] summary'); await p.click('[data-ul="animals"]'); await p.waitForTimeout(300);
    await p.click('#hfp'); await p.waitForTimeout(400);
    await p.selectOption('#fmode', 'mix'); await p.waitForTimeout(300);
    const n0 = await p.evaluate(() => window.__n); await p.waitForTimeout(3500);
    const n1 = await p.evaluate(() => window.__n);
    ok('changing mode stops hands-free', n1 == n0 && !(await p.$('#hfc')) && /Animals/.test(await p.textContent('#fc')), `${n0} → ${n1}`);
    await ctx.close();
  }
  // Tapping a flip card reveals it, like Show answer.
  {
    const { ctx, p } = await device();
    await p.click('#sgo'); await p.waitForTimeout(300);
    await setState(p, "s.cards={'朋友':a.c};s.set.mode='mcm';s.set.ans='f'", { c: card() });
    await p.goto(URL0 + '#cards'); await p.reload(); await p.waitForTimeout(500);
    const before = !!(await p.$('#show'));
    await p.click('#fc .card'); await p.waitForTimeout(200);
    ok('tapping the card reveals the answer', before && !(await p.$('#show')) && !!(await p.$('[data-g]')), String(before));
    await ctx.close();
  }
} finally {
  await browser.close(); server.close();
}
if (failed) { console.log(`${failed} check(s) failed`); process.exit(1); }
console.log('all checks passed');
