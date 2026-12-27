/* ---------- word knowledge ---------- */
/* People's names (小王, 李明) are never study words: they count as known and offer no card. Place names stay normal words. */
const NAMERE=/\((a |given |pet |personal )?name\b|\(a pet name/i;
function isName(w,gl){if(w.length<2)return false;const e=D.get(w),g=gl||cur?.gl;const m=e?e.f.map(f=>f[1]).join('; '):g?.[w]?.[1]||'';return NAMERE.test(m)&&!e?.lv}
function status(w){
 if(!HAN.test(w))return 'p';
 const c=S.cards[w];
 if(c)return c.ivl>=21?'known':'learn';
 if(isName(w))return 'known';
 if(KW.has(w))return 'known';
 if(w.length==1&&KC.has(w))return 'known';
 return 'new';
}
function autoKnown(){
 for(const [w,e] of D){if(e.lv&&e.lv<=3&&w.length>1&&[...w].every(c=>KC.has(c)))KW.add(w)}
}
/* A card keeps the sentence it was learned from: put the sense (and reading) used there first. */
const STOPW=new Set(['the','and','for','with','sth','somebody','something','used','form','bound','etc','one','very','too','his','her','its','this','that','are','was','have','has','not','but','you','your']);
const stemW=t=>t.toLowerCase().replace(/[^a-z ]/g,' ').split(/\s+/).filter(x=>x.length>2&&!STOPW.has(x)).map(x=>x.replace(/ies$/,'y').replace(/([^s])s$/,'$1').replace(/^(.{4,})(ing|ed)$/,'$1'));
const FIT=new Map();
/* Dictionary senses, cleaned for display: no "(loanword)", "etc", cross-references or variant notes. */
const SKIPS=/^(variant|old variant|surname|abbr\.|CL:|see |also pr|Taiwan pr|also written|used in|\(bound form\)$)/i;
/* Each sense as {g: gloss, n: note}: parenthetical context becomes a muted note; pure noise (loanword, bound form, etc) is dropped. */
const NOISE=/^(loanword|bound form|coll\.?|colloquial|literary|dialect|slang|old|archaic|onom\.|(also |Taiwan )pr\..*|abbr\..*)$/i;
const tidy=t=>t.replace(/\s*\[[^\]]*\]/g,'').replace(/,?\s*\betc\.?/g,'').replace(/\bsth\b/g,'something').replace(/\bsb\b/g,'somebody').replace(/\s+/g,' ').replace(/^[\s,;:.]+|[\s,;:]+$/g,'').trim();
function richS(str){return String(str).split(/;\s*/).map(m=>{m=m.trim();if(SKIPS.test(m))return null;
  const ns=[];let g=m;if(/^\([^()]*\)$/.test(m))g=m.slice(1,-1);else g=m.replace(/\s*\(([^()]*)\)/g,(_,x)=>{x=tidy(x);if(x&&!NOISE.test(x))ns.push(x);return ''});
  g=tidy(g);return g?{g,n:ns.join('; ')}:null}).filter(Boolean)}
const cleanS=str=>richS(str).map(x=>x.g);
const CLN=new Map();const richF=e=>CLN.get(e)||(CLN.set(e,e.f.map(f=>richS(f[1]))),CLN.get(e));const cleanF=e=>richF(e).map(r=>r.map(x=>x.g));
function senseFit(w,en0){const e=D.get(w);let c=null;try{c=S&&(S.cards[w]||DRC[w])}catch(_){}const en=en0||c&&!c.s&&c.en;if(!e||!en)return null;const key=w+'\n'+en;if(FIT.has(key))return FIT.get(key);
 const ctx=new Set(stemW(en)),F=richF(e);let best=null,best0=null;
 F.forEach((ms,k)=>ms.forEach((m,i)=>{const sc=stemW(m.g).filter(x=>ctx.has(x)).length;if(!sc)return;if(!best||sc>best.sc)best={sc,k,i};if(k==0&&(!best0||sc>best0.sc))best0={sc,k,i}}));
 if(best0)best=best0;
 let r=null;if(best&&(best.k||best.i)){const ms=F[best.k].slice();const top=ms.splice(best.i,1);
  const L=[...top,...ms,...F.filter((_,k)=>k!=best.k).flat()];r={k:best.k,L,m:L.map(x=>x.g).join('; ')}}
 FIT.set(key,r);return r}
/* Senses for display, context sense first. */
/* A word listed only as "variant of X" borrows X's meanings (纯朴 → 淳朴; 火暴 "variant of 爆" → 火爆). */
function varOf(w){const e=D.get(w);if(!e||e.f.some(f=>f[1].split(/;\s*/).some(m=>m&&!/^(variant|old variant)/i.test(m))))return null;
 for(const f of e.f){const x=(f[1].match(/variant of ([\u4e00-\u9fff]+)/)||[])[1];if(!x)continue;if(x.length==w.length&&x!=w&&D.has(x)&&!varOf0(x))return x;
  if(x.length<w.length)for(let i=0;i+x.length<=w.length;i++){const y=w.slice(0,i)+x+w.slice(i+x.length);if(y!=w&&D.has(y)&&!varOf0(y))return y}}
 return null}
const varOf0=x=>D.get(x).f.every(f=>/^(variant|old variant)/i.test(f[1]));
function sensesOf(w,en){const e=D.get(w);if(!e)return [{g:meanOf(w),n:''}];{const v=varOf(w);if(v)return sensesOf(v)}const ft=senseFit(w,en);const L=ft?ft.L:richF(e).flat();return L.length?L:[{g:e.f.map(f=>f[1]).join('; '),n:''}]}
const senseHTML=(L,n)=>L.slice(0,n).map(x=>`<div class="sn">${esc(x.g)}${x.n?`<span class="snn"> · ${esc(x.n)}</span>`:''}</div>`).join('');
/* A character inside a word, glossed in the reading it has there (好 in 爱好 is hào "to be fond of", not hǎo "good"). */
const toneless=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zü]/gi,'').toLowerCase();
function charGl(ch,w,i){const x=CH.get(ch)||{},syl=String(pyOf(w)).split(/[\s\u00a0]+/)[i]||'',e=D.get(ch);
 if(e&&syl&&e.f.length>1){const f=e.f.find(f=>f[0]==syl)||e.f.find(f=>toneless(f[0])==toneless(syl));if(f&&f!=e.f[0]&&f[0]!=x.p){const g=richS(f[1])[0]?.g||f[1].split(/;\s*/)[0];return {p:f[0],d:g,alt:1}}}
 return {p:x.p||'',d:fitCh(x.d||'',w)}}
/* The character's sense that fits the word comes first (阳 in 太阳 "sun": bright, sunny before the male principle); the others stay after it. */
const FCH=new Map();
function fitCh(d,w){if(!d||[...w].length<2)return d;const k=d+'|'+w;if(FCH.has(k))return FCH.get(k);
 const parts=d.split(/;\s*/),wt=stemW(sensesOf(w).slice(0,4).map(x=>x.g).join(' '));let bi=0,bs=0;
 parts.forEach((pt,i)=>{const sc=stemW(pt).filter(a=>wt.some(b=>{if(a==b)return true;let n=0;while(n<a.length&&a[n]==b[n])n++;return n>=3&&n>=Math.min(a.length,b.length)-2})).length;if(sc>bs){bs=sc;bi=i}});
 const r=bi?[parts[bi],...parts.filter((_,i)=>i!=bi)].join('; '):d;FCH.set(k,r);return r}
function pyOf(w,gl){
 const e=D.get(w);if(e){const ft=senseFit(w);return e.f[ft?ft.k:0][0]}
 if(gl&&gl[w])return gl[w][0];
 return [...w].map(c=>(CH.get(c)?.p||'').split('/')[0]).join(' ');
}
function meanOf(w,gl){const e=D.get(w);if(e){const v=varOf(w);if(v)return meanOf(v);const ft=senseFit(w);const cl=cleanF(e).flat();return ft?ft.m:cl.length?cl.join('; '):e.f.map(f=>f[1]).join('; ')}if(gl&&gl[w])return gl[w][1];return [...w].map(c=>CH.get(c)?.d||'').join(' + ')}
function tone(s){const n=s.normalize('NFD');if(/̄/.test(n))return 1;if(/́/.test(n))return 2;if(/̌/.test(n))return 3;if(/̀/.test(n))return 4;return 5}
function pyHTML(p){return String(p).normalize('NFC').split(/\s+/).map(s=>`<span class="t${tone(s)}">${esc(s)}</span>`).join(' ')}

