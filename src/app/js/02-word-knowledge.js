/* ---------- word knowledge ---------- */
function status(w){
 if(!HAN.test(w))return 'p';
 const c=S.cards[w];
 if(c)return c.ivl>=21?'known':'learn';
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
function cleanS(str){return String(str).split(/;\s*/).map(m=>{m=m.trim();if(SKIPS.test(m))return '';
  if(/^\([^()]*\)$/.test(m))m=m.slice(1,-1);else m=m.replace(/\s*\([^()]*\)/g,'').replace(/\s*\[[^\]]*\]/g,'');
  return m.replace(/\betc\.?/g,'').replace(/\bsth\b/g,'something').replace(/\bsb\b/g,'somebody').replace(/\s+/g,' ').replace(/^[\s,;:.]+|[\s,;:]+$/g,'').trim()}).filter(Boolean)}
const CLN=new Map();const cleanF=e=>CLN.get(e)||(CLN.set(e,e.f.map(f=>cleanS(f[1]))),CLN.get(e));
function senseFit(w,en0){const e=D.get(w);let c=null;try{c=S&&(S.cards[w]||DRC[w])}catch(_){}const en=en0||c&&!c.s&&c.en;if(!e||!en)return null;const key=w+'\n'+en;if(FIT.has(key))return FIT.get(key);
 const ctx=new Set(stemW(en)),F=cleanF(e);let best=null,best0=null;
 F.forEach((ms,k)=>ms.forEach((m,i)=>{const sc=stemW(m).filter(x=>ctx.has(x)).length;if(!sc)return;if(!best||sc>best.sc)best={sc,k,i};if(k==0&&(!best0||sc>best0.sc))best0={sc,k,i}}));
 if(best0)best=best0;
 let r=null;if(best&&(best.k||best.i)){const ms=F[best.k].slice();const top=ms.splice(best.i,1);
  r={k:best.k,m:[...top,...ms,...F.filter((_,k)=>k!=best.k).flat()].join('; ')}}
 FIT.set(key,r);return r}
function pyOf(w,gl){
 const e=D.get(w);if(e){const ft=senseFit(w);return e.f[ft?ft.k:0][0]}
 if(gl&&gl[w])return gl[w][0];
 return [...w].map(c=>(CH.get(c)?.p||'').split('/')[0]).join(' ');
}
function meanOf(w,gl){const e=D.get(w);if(e){const ft=senseFit(w);const cl=cleanF(e).flat();return ft?ft.m:cl.length?cl.join('; '):e.f.map(f=>f[1]).join('; ')}if(gl&&gl[w])return gl[w][1];return [...w].map(c=>CH.get(c)?.d||'').join(' + ')}
function tone(s){const n=s.normalize('NFD');if(/̄/.test(n))return 1;if(/́/.test(n))return 2;if(/̌/.test(n))return 3;if(/̀/.test(n))return 4;return 5}
function pyHTML(p){return String(p).normalize('NFC').split(/\s+/).map(s=>`<span class="t${tone(s)}">${esc(s)}</span>`).join(' ')}

