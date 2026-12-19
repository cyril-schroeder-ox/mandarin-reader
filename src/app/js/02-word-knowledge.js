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
function senseFit(w,en0){const e=D.get(w);let c=null;try{c=S&&(S.cards[w]||DRC[w])}catch(_){}const en=en0||c&&!c.s&&c.en;if(!e||!en)return null;const key=w+'\n'+en;if(FIT.has(key))return FIT.get(key);
 const ctx=new Set(stemW(en));let best=null;
 e.f.forEach((f,k)=>String(f[1]).split(/;\s*/).forEach((m,i)=>{const sc=stemW(m).filter(x=>ctx.has(x)).length;if(sc&&(!best||sc>best.sc))best={sc,k,i}}));
 let r=null;if(best&&(best.k||best.i)){const ms=String(e.f[best.k][1]).split(/;\s*/);const top=ms.splice(best.i,1);
  r={k:best.k,m:[...top,...ms,...e.f.filter((_,k)=>k!=best.k).map(f=>f[1])].join('; ')}}
 FIT.set(key,r);return r}
function pyOf(w,gl){
 const e=D.get(w);if(e){const ft=senseFit(w);return e.f[ft?ft.k:0][0]}
 if(gl&&gl[w])return gl[w][0];
 return [...w].map(c=>(CH.get(c)?.p||'').split('/')[0]).join(' ');
}
function meanOf(w,gl){const e=D.get(w);if(e){const ft=senseFit(w);return ft?ft.m:e.f.map(f=>f[1]).join('; ')}if(gl&&gl[w])return gl[w][1];return [...w].map(c=>CH.get(c)?.d||'').join(' + ')}
function tone(s){const n=s.normalize('NFD');if(/̄/.test(n))return 1;if(/́/.test(n))return 2;if(/̌/.test(n))return 3;if(/̀/.test(n))return 4;return 5}
function pyHTML(p){return String(p).normalize('NFC').split(/\s+/).map(s=>`<span class="t${tone(s)}">${esc(s)}</span>`).join(' ')}

