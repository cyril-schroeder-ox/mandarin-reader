/* ---------- weak spots: words you mix up, drilled against what you mix them with ---------- */
function cfAdd(w,o){if(!w||!o||w==o)return;const c=S.cf=S.cf||{};(c[w]=c[w]||{})[o]=(c[w][o]||0)+1;if(o[0]!='~')(c[o]=c[o]||{})[w]=(c[o][w]||0)+1;saveLocal()}
let CFREQ=null;
function lookAlike(ch,pool){if(!PARTS||!PARTS.p[ch])return [];if(!CFREQ){CFREQ={};for(const k in PARTS.p)for(const x of PARTS.p[k])CFREQ[x]=(CFREQ[x]||0)+1}
 const mine=PARTS.p[ch];return pool.filter(x=>x!=ch&&PARTS.p[x]).map(x=>[x,PARTS.p[x].filter(y=>mine.includes(y)).reduce((a,y)=>a+1/CFREQ[y],0)]).filter(x=>x[1]>=1/40).sort((a,b)=>b[1]-a[1]).slice(0,2).map(x=>x[0])}
function partners(w){const c=(S.cf||{})[w]||{};const out=Object.keys(c).filter(x=>x[0]!='~'&&(D.has(x)||CH.has(x))).sort((a,b)=>c[b]-c[a]);
 if([...w].length==1&&out.length<3){const pool=[...new Set([...KC,...wKeys().filter(x=>[...x].length==1)])];for(const x of lookAlike(w,pool))if(!out.includes(x))out.push(x)}
 return out.slice(0,3)}
function weakList(){const sc={},cf=S.cf||{};
 for(const w in cf)for(const o in cf[w])sc[w]=(sc[w]||0)+cf[w][o]*(o[0]=='~'?1:1.5);
 for(const w of wKeys()){const l=S.cards[w].lapses||0;if(l)sc[w]=(sc[w]||0)+l*2}
 for(let o=0;o<14;o++)for(const [w,ok] of S.log[dkey(o)]||[])if(!ok)sc[w]=(sc[w]||0)+1;
 return Object.keys(sc).filter(w=>(D.has(w)||CH.has(w))&&!isSC(w)&&(S.cards[w]||status(w)=='known')).sort((a,b)=>sc[b]-sc[a]).slice(0,12)}
const weakOn=()=>practice&&drillT?.[0]=='w:';
const toneWeak=w=>{const c=(S.cf||{})[w]||{};return (c['~t']||0)>Object.keys(c).filter(x=>x[0]!='~').reduce((a,x)=>a+c[x],0)};
