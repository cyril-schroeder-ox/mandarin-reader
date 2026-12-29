// Lists every phrase hands-free mode can speak, using the app's own logic, so clip keys match exactly.
// Usage: node src/build/audio/strings.mjs > /tmp/strings.json   (after build.py; needs Playwright)
//        PY=1 node src/build/audio/strings.mjs > /tmp/py.json   (readings for lexfix.py)
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
// The app's code sits in one block scope; a hook is added at its end so this script can call the app's functions.
const HOOK = `window.__py=()=>{const r=[];const tk=(z,gl)=>seg(z,gl).map(w=>[w,HAN.test(w)?String(pyOf(w,gl)):""]);for(const t of TEXTS)for(const [z] of t.s)r.push([z,tk(z,t.gl)]);for(const [z] of TXS)r.push([z,tk(z)]);for(const [w,e] of D)if(e.lv&&e.lv<=6&&[...w].length>1)r.push([w,[[w,String(pyOf(w))]]]);return r};
window.__phr=()=>{const zh=new Set([ASIN]),en=new Set([HOW]),words=new Set(Object.keys(SURV0));
 for(const [w,e] of D)if(e.lv&&e.lv<=6)words.add(w);
 for(const t of TEXTS)for(const [z,e] of t.s){zh.add(z);en.add(enSay(e));for(const w of seg(z,t.gl))if(HAN.test(w)){words.add(w);const ft=senseFit(w,e);if(ft)en.add(enSay(ft.m.split(/;\\s*/).filter(x=>x&&!/^(variant|old variant|surname)/.test(x)).slice(0,2).join(', ')))}}
 for(const [z,e] of TXS){zh.add(z);en.add(enSay(e));for(const w of seg(z))if(HAN.test(w))words.add(w)}
 for(const w of words){if(!D.has(w))continue;zh.add(sayFix(w));const m=enSay(hfMean(w));if(m)en.add(m)}
 return {zh:[...zh],en:[...en].filter(Boolean)}};\n`;
const server = http.createServer((q, r) => {
  let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
  if (p.endsWith('sw.js')) { r.writeHead(404); r.end(); return; }
  const f = path.join(ROOT, p); if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; }
  if (p.endsWith('index.html')) { const h = fs.readFileSync(f, 'utf8'); const i = h.lastIndexOf('}\n</script>'); r.writeHead(200, { 'Content-Type': 'text/html' }); r.end(h.slice(0, i) + HOOK + h.slice(i)); return; }
  r.writeHead(200, { 'Content-Type': 'application/json' }); fs.createReadStream(f).pipe(r);
});
await new Promise(res => server.listen(0, res));
const b = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const p = await (await b.newContext({ serviceWorkers: 'block' })).newPage(); p.on('pageerror', e => console.error('ERR', e.message));
await p.goto(`http://localhost:${server.address().port}/`); await p.waitForSelector('#sgo', { state: 'visible' });
await p.waitForFunction(() => window.__phr && document.querySelector('#load') === null);
// PY=1 lists the app's reading of every Chinese clip instead, for lexfix.py
const out = await p.evaluate(py => py ? window.__py() : window.__phr(), !!process.env.PY);
console.log(JSON.stringify(out));
await b.close(); server.close();
