/* ---------- radicals (部首): all 214 with every form, common first. They come up in the daily review like cards
   (S.rk, same spacing as words), a few new ones a day (S.set.rpd), and every card says it is a radical. ---------- */
let RADS=[],RADM=new Map(),RADF=new Map();
function radLoad(a){RADS=a;RADM=new Map(RADS.map(r=>[r[0],r]));RADF=new Map();for(const r of RADS)for(const f of r[6])if(!RADF.has(f[0]))RADF.set(f[0],r[0])}
const isR=w=>typeof w=='string'&&w.startsWith('r:');
const radEn=r=>r[4].split(';')[0].trim();
const radOk=k=>(S.rk?.[k]?.reps||0)>=2||(S.rk?.[k]?.ivl||0)>=3;
const radRpd=()=>S.set.rpd??2;
/* Parts learned in the old Character parts drill count as radicals already met. */
function radInit(){S.rk=S.rk||{};if(S.rkm||!RADS.length)return;S.rkm=1;for(const p in S.pk||{}){const k=RADF.get(p);if(k&&S.pk[p]>=2&&!S.rk[k])S.rk[k]={ivl:1,ease:2.5,reps:1,lapses:0,due:Date.now()+864e5,add:1,m:Date.now()}}}
function radDue(){radInit();const now=Date.now(),d0=new Date().setHours(0,0,0,0);
 const due=Object.keys(S.rk).filter(k=>RADM.has(k)&&S.rk[k].due<=now).sort((a,b)=>S.rk[a].due-S.rk[b].due);
 const today=Object.values(S.rk).filter(c=>(c.add||0)>=d0).length;
 const nw=RADS.filter(r=>!S.rk[r[0]]).slice(0,Math.max(0,radRpd()-today)).map(r=>r[0]);
 return [...due,...nw].map(k=>'r:'+k)}
/* Spread radicals through the word reviews: one after every few words. */
function radMix(ws){const rs=radDue();if(!rs.length)return ws;const out=[],step=Math.max(2,Math.floor(ws.length/(rs.length+1))||2);let i=0;
 for(const w of ws){out.push(w);if(++i%step==0&&rs.length)out.push(rs.shift())}return out.concat(rs)}
function radGrade(k,g){radInit();const o=S.rk[k]||{ivl:0,ease:2.5,reps:0,lapses:0,due:0,add:Date.now()};S.rk[k]={...next(o,g),add:o.add||Date.now(),m:Date.now()}}
const radWord=r=>{for(const f of [r[0],...r[6].map(x=>x[0])]){const e=D.get(f);if(e&&e.lv&&[...f].length==1)return f}return null};
const PLACE={left:'on the left',right:'on the right',top:'on top',bottom:'at the bottom',around:'around the rest',middle:'in the middle'};
function radInfo(r){const fs=r[6].filter(f=>f[1]!='t'),tr=r[6].filter(f=>f[1]=='t').map(f=>f[0]);const aw=radWord(r);
 const nm=r[5].map(x=>`<div><span lang="zh-CN">${esc(x[1])}</span> <span class="py">${esc(x[2])}</span> <span class="mute">· ${esc(x[0])}</span></div>`).join('');
 const ex=fs.map(f=>f[3]?`<div class="rex"><span class="rf" lang="zh-CN">${esc(f[0])}</span>${f[2]?`<span class="mute">${esc(PLACE[f[2]]||f[2])}</span>`:''}<span class="ctx" lang="zh-CN">${zhWrap([...f[3]].join(' '))}</span></div>`
  :`<div class="rex"><span class="rf" lang="zh-CN">${esc(f[0])}</span><span class="mute">${fs.length>1&&!D.get(f[0])?.lv?'old full form':'on its own'}</span></div>`).join('');
 return `<div class="mean" style="font-size:var(--l)">${esc(r[4])}</div><div class="py" style="font-size:var(--m)">${esc(r[3])}${tr.length?` <span class="mute">· traditional</span> <span lang="zh-CN">${esc(tr.join(' '))}</span>`:''}</div>${nm?`<div class="rnm">${nm}</div>`:''}${ex}${r[9]?`<div class="mute rnote">${esc(r[9])}</div>`:''}${aw?`<div class="mute rnote">Also a word: <span lang="zh-CN">${esc(aw)}</span> ${pyHTML(pyOf(aw))} · ${esc(short(meanOf(aw)))}</div>`:''}`}
const RLAB='<div class="rlab"><span lang="zh-CN">部首</span> Radical</div>';
const radForms=r=>r[6].filter(f=>f[1]!='t').map(f=>f[0]);
const chMean=c=>{const g=short(meanOf(c)||'');return g&&!/variant|surname/i.test(g)?g.split(/[;,]/)[0].trim():''};
function radQuiz(w){const k=w.slice(2),r=RADM.get(k);if(!r)return null;const st=S.rk?.[k];
 if(!st||!st.reps)return {mode:'comp',kind:'intro',k,flip:1};
 const fs=radForms(r),others=RADS.filter(x=>x[0]!=k),kinds=['mean'];
 const exs=[...new Set(r[6].filter(f=>f[1]!='t').flatMap(f=>[...f[3]]))];if(exs.length)kinds.push('find','find');
 if(fs.length>1)kinds.push('pair');const gs=[...r[7]].filter(c=>chMean(c));if(gs.length)kinds.push('guess');
 const kind=kinds[Math.random()*kinds.length|0];
 if(kind=='mean'){const f=fs[Math.random()*fs.length|0],m=radEn(r);const o=shuf(others.map(radEn).filter(x=>x!=m)).filter((x,i,a)=>a.indexOf(x)==i).slice(0,3);return {mode:'comp',kind,k,ch:f,ans:m,opts:shuf([m,...o]),picked:null}}
 if(kind=='find'){const kn=exs.filter(c=>KC.has(c)),c=(kn.length?kn:exs)[Math.random()*(kn.length||exs.length)|0];const inC=new Set([c,...(PARTS?.p[c]||[])]);
  const f=fs.find(x=>c.includes(x)||(PARTS?.p[c]||[]).includes(x))||fs[fs.length-1];
  const o=shuf(others.map(x=>radForms(x)[radForms(x).length-1]).filter(x=>x&&!inC.has(x)&&!c.includes(x))).slice(0,3);return {mode:'comp',kind,k,ch:c,ans:f,opts:shuf([f,...o]),picked:null,ol:'zh-CN'}}
 if(kind=='pair'){const f=fs.filter(x=>x!=k)[Math.random()*(fs.length-1)|0]||fs[1];const o=shuf(others.map(x=>x[0])).slice(0,3);return {mode:'comp',kind,k,ch:f,ans:k,opts:shuf([k,...o]),picked:null,ol:'zh-CN'}}
 const nk=gs.filter(c=>!KC.has(c)),c=(nk.length?nk:gs)[Math.random()*(nk.length||gs.length)|0],m=chMean(c);
 const o=shuf(others.flatMap(x=>[...x[7]].slice(0,2)).map(chMean).filter(x=>x&&x!=m)).filter((x,i,a)=>a.indexOf(x)==i).slice(0,3);return {mode:'comp',kind,k,ch:c,ans:m,opts:shuf([m,...o]),picked:null}}
const RASK={mean:'What does this radical mean?',find:'Which radical is in this character?',pair:'Which radical is this a form of?',guess:'Going by its radical, what might this mean?'};
function radFront(q,shown){const r=RADM.get(q.k);if(!r)return '';
 const big=q.kind=='intro'?`<div class="hz rforms" lang="zh-CN">${esc(radForms(r).join(' '))}</div>`:`<div class="hz" lang="zh-CN">${esc(q.ch)}</div>`;
 const head=q.kind=='intro'||!shown?'':`<div class="hz rforms sm" lang="zh-CN">${esc(radForms(r).join(' '))}</div>`;
 const gl=shown&&(q.kind=='find'||q.kind=='guess')?`<div class="mute" style="font-size:var(--m)"><span lang="zh-CN">${esc(q.ch)}</span> ${pyHTML(pyOf(q.ch))} · ${esc(short(meanOf(q.ch)))}</div>`:'';
 return RLAB+big+gl+head+(shown?radInfo(r):'')}
function radsHTML(){radInit();const n=RADS.filter(r=>radOk(r[0])).length;
 return `<h2 style="margin-top:26px">Radicals <span lang="zh-CN" class="mute">部首</span></h2><p class="mute" style="margin-top:-6px">${n} of ${RADS.length}</p><div class="pgrid">${RADS.map(r=>`<span class="${radOk(r[0])?'on':S.rk[r[0]]?'met':''}" title="${esc(radEn(r))} · ${esc(radForms(r).join(' '))}" lang="zh-CN">${esc(r[0])}</span>`).join('')}</div><div class="row" style="margin-top:12px"><button class="btn ghost" id="pkd">Practise radicals</button></div>`}
/* Practice: radicals already met, plus the next few new ones. No change to their spacing. */
const partPool=()=>{radInit();const met=RADS.filter(r=>S.rk[r[0]]).map(r=>r[0]),nw=RADS.filter(r=>!S.rk[r[0]]).slice(0,4).map(r=>r[0]);return [...shuf(met).slice(0,14),...nw].map(k=>'r:'+k)};
const partOn=()=>practice&&drillT?.[0]=='p:';
const partQuiz=radQuiz;
