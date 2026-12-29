/* ---------- my words ---------- */
let gridLv=3,CLV=null,kwAll=false,kwLv=1;
function charLevels(){if(CLV)return CLV;CLV=new Map();for(const [w,e] of D){if(!e.lv)continue;for(const c of w)if(HAN.test(c)&&(!CLV.has(c)||CLV.get(c)>e.lv))CLV.set(c,e.lv)}return CLV}
function renderRecap(){const lg=S.log[dkey(0)]||[];const st={};for(const [w,ok] of lg){st[w]=st[w]||{ok:0,bad:0};ok?st[w].ok++:st[w].bad++}
 const ws=Object.keys(st),bad=ws.filter(w=>st[w].bad),good=ws.filter(w=>!st[w].bad),acc=lg.length?Math.round(lg.filter(x=>x[1]).length/lg.length*100):0;
 let wk={r:0,ok:0,best:null,bestN:0};for(let o=0;o<7;o++){const l=S.log[dkey(o)]||[];wk.r+=l.length;wk.ok+=l.filter(x=>x[1]).length;if(l.length>wk.bestN){wk.bestN=l.length;wk.best=o}}
 const t7=Date.now()-7*DAY,wn=Object.values(S.cards).filter(c=>c.add>=t7&&!c.s).length,wt=Object.values(S.read).filter(x=>x>=t7).length;
 const dn=o=>o==0?'today':o==1?'yesterday':new Date(Date.now()-o*DAY).toLocaleDateString([], {weekday:'long'});
 const chip=(w,c)=>`<span lang="zh-CN" class="${c}" title="${S.cards[w]?.s?esc(S.cards[w].en):`${esc(pyOf(w))} · ${esc(mean3(w))}`}${st[w].bad?` · wrong ${st[w].bad}×`:''}">${esc(w)}</span>`;
 const med=texMedal();
 $('recap').innerHTML=`<h2>Today</h2>${lg.length?`<p class="mute" style="margin-top:-6px">${lg.length} review${lg.length>1?'s':''} · ${acc}% right</p>
  ${bad.length?`<div class="wgrid rc">${bad.map(w=>chip(w,'bad')).join('')}</div>`:''}${good.length?`<div class="wgrid rc">${good.map(w=>chip(w,'good')).join('')}</div>`:''}
  ${bad.length?`<div class="row" style="margin-top:12px"><button class="btn ghost" id="redo">Practise the ${bad.length} missed</button></div>`:''}`:'<p class="mute" style="margin-top:-6px">No reviews yet today.</p>'}
  <h2 style="margin-top:26px">This week</h2><div class="wk"><div><b>${wn}</b>new words</div><div><b>${wt}</b>texts read</div><div><b>${wk.r}</b>reviews</div><div><b>${wk.r?Math.round(wk.ok/wk.r*100)+'%':'–'}</b>right</div><div><b>${wk.best==null?'–':dn(wk.best)}</b>best day</div><div><b>${fmtMin([0,1,2,3,4,5,6].reduce((a,o)=>a+daySec(dkey(o)),0))}</b>studied</div></div>`+composeHTML()+radsHTML()+tpHTML()+gmHTML()+weakHTML();
 composeWire();
 $('gmd')?.addEventListener('click',()=>{drillT=['g:'];pendingDrill=true;if(['speed','listen'].includes(curMode())){S.set.mode='mix';save()}location.hash='#cards'});
 $('tpd')?.addEventListener('click',()=>{drillT=['t:'];pendingDrill=true;if(['speed','listen'].includes(curMode())){S.set.mode='mix';save()}location.hash='#cards'});
 $('pkd')?.addEventListener('click',()=>{drillT=['p:'];pendingDrill=true;if(['speed','listen'].includes(curMode())){S.set.mode='mix';save()}location.hash='#cards'});
 $('wkd')?.addEventListener('click',()=>{drillT=['w:'];pendingDrill=true;if(['speed','listen'].includes(curMode())){S.set.mode='mix';save()}location.hash='#cards'});
 $('redo')?.addEventListener('click',()=>{pendingQ=bad;if(curMode()=='speed'){S.set.mode='mix';save()}location.hash='#cards'})}
let pendingQ=null;
function weakHTML(){const ws=weakList();if(ws.length<3)return '';
 const shown=new Set();return `<h2 style="margin-top:26px">Weak spots</h2><div class="wgrid rc wk2">${ws.map(w=>{if(shown.has(w))return '';const p=partners(w)[0];if(p)shown.add(p);return `<span lang="zh-CN" class="bad" title="${esc(pyOf(w))} · ${esc(mean3(w))}">${esc(w)}${p?`<i> ↔ ${esc(p)}</i>`:toneWeak(w)?'<i> tones</i>':''}</span>`}).join('')}</div><div class="row" style="margin-top:12px"><button class="btn ghost" id="wkd">Drill weak spots</button></div>`}
function renderUnits(){const el=$('units');el.hidden=S.set.ord=='fq';const f=focusUnit();
 const b=$('ahead10');if(b)b.textContent=S.set.ord!='fq'&&f?`Add 10 from ${f.n}`:'Add the next 10 useful words';if(el.hidden)return;
 const card=u=>{const p=uProg(u),on=f&&f.k==u.k;
  return `<div class="un${on?' on':''}${p.done?' done':''}" data-unit="${u.k}" role="button" tabindex="0"><div class="top">${esc(u.n)}<span>${p.k+p.l}/${p.n}</span></div><div class="bar"><i style="width:${p.k/p.n*100}%"></i><i class="l" style="width:${p.l/p.n*100}%"></i></div><div class="acts"><button data-ud="${u.k}">Drill</button><button data-ul="${u.k}">Hands-free</button></div></div>`};
 const open=new Set([...el.querySelectorAll('details[open]')].map(d=>d.dataset.th));if(!el.dataset.init&&f){open.add(themeOf(f.k)[0]);el.dataset.init=1}
 el.innerHTML=THEMES.map(([n,ks])=>{const us=ks.map(unitBy).filter(Boolean),d=us.filter(u=>uProg(u).done).length;return `<details data-th="${esc(n)}" ${open.has(n)?'open':''}><summary><h3>${esc(n)}</h3><span class="mute">${d}/${us.length} done</span></summary><div class="ugrid">${us.map(card).join('')}</div></details>`}).join('')}
$('units').addEventListener('click',e=>{const d=e.target.closest('[data-ud],[data-ul]');if(d){drillT=['u:'+(d.dataset.ud||d.dataset.ul)];pendingDrill=true;if(d.dataset.ul)S.set.mode='listen';else if(['speed','listen'].includes(curMode()))S.set.mode='mix';save();location.hash='#cards';return}
 const u=e.target.closest('[data-unit]');if(u){S.set.unit=u.dataset.unit;save();renderUnits()}});
function renderWords(){renderUnits();
 const cards=Object.entries(S.cards);const wc=cards.filter(([,c])=>!c.s),mature=wc.filter(([,c])=>c.ivl>=21).length;
 const known=WORDS.filter(w=>status(w)=='known').length;
 $('kpis').innerHTML=`<div><b>${KC.size}</b>characters known</div><div><b>${wc.length-mature}</b>words learning</div><div><b>${known}</b>dictionary words known</div><div><b>${dueCount()}</b>cards due now</div>`;
 renderRecap();
 $('kcn').textContent=`${KC.size}`;$('kwn').textContent=`${known}`;$('tleg').hidden=!cards.length;
 const wg={},wt={};for(const w of WORDS){const l=D.get(w)?.lv;if(!l)continue;const k=l>=7?7:l;wt[k]=(wt[k]||0)+1;if(status(w)=='known')(wg[k]=wg[k]||[]).push(w)}
 const wa={};if(kwAll)for(const w of WORDS){const l=D.get(w)?.lv;if(l)(wa[l>=7?7:l]=wa[l>=7?7:l]||[]).push(w)}
 const lvs=kwAll?Object.keys(wt).map(Number).sort((a,b)=>a-b).filter(l=>l<=kwLv):Object.keys(wg).map(Number).sort((a,b)=>a-b);
 $('kwg').innerHTML=lvs.map(l=>{const n=(wg[l]||[]).length,g=kwAll?wa[l]:wg[l];return `<div class="lvh"><b>HSK ${l>=7?'7–9':l}</b><span class="mute">${n} of ${wt[l]} known</span><span class="bar"><i style="width:${n/wt[l]*100}%"></i></span></div><div class="wgrid">${g.map(w=>`<span lang="zh-CN" class="${!kwAll||status(w)=='known'?'on':''}" title="${esc(pyOf(w))} · ${esc(mean3(w))}">${esc(w)}</span>`).join('')}</div>`}).join('')||'<p class="mute">None yet.</p>';
 $('kwmore').hidden=!kwAll||kwLv>=7;$('fcn').textContent=`${cards.length}`;renderHeat();
 const L=charLevels(),groups={};for(const c of CORDER){const l=L.get(c);if(l)(groups[l]=groups[l]||[]).push(c)}
 $('cg').innerHTML=Object.keys(groups).map(Number).sort((a,b)=>a-b).filter(l=>l<=gridLv).map(l=>{const g=groups[l],k=g.filter(c=>KC.has(c)).length;
  return `<div class="lvh"><b>HSK ${l>=7?'7–9':l}</b><span class="mute">${k} of ${g.length} known</span><span class="bar"><i style="width:${k/g.length*100}%"></i></span></div><div class="cgrid">${g.map(c=>`<button class="${KC.has(c)?'on':''}" data-c="${esc(c)}" title="${esc(CH.get(c)?.p)} ${esc(CH.get(c)?.d)}" lang="zh-CN">${esc(c)}</button>`).join('')}</div>`}).join('');
 $('more').hidden=gridLv>=7;
 $('ctab').innerHTML=cards.length?`<thead><tr><th>Word</th><th>Pinyin</th><th>Meaning</th><th>Next</th><th></th></tr></thead><tbody>${cards.sort((a,b)=>a[1].due-b[1].due).map(([w,c])=>`<tr>${c.s?`<td class="sz" lang="zh-CN" colspan="2">${esc(w)}</td><td>${esc(c.en.slice(0,80))}</td>`:`<td class="hz" lang="zh-CN">${esc(w)}</td><td>${pyHTML(pyOf(w))}</td><td>${esc(meanOf(w).slice(0,60))}</td>`}<td>${c.due<=Date.now()?'Now':esc(new Date(c.due).toLocaleDateString())}</td><td><button class="btn ghost" style="min-height:36px;padding:4px 10px" data-del="${esc(w)}">Remove</button></td></tr>`).join('')}</tbody>`:'<tr><td class="mute">No flashcards yet.</td></tr>';
}
$('cg').addEventListener('click',e=>{const c=e.target.closest('[data-c]')?.dataset.c;if(!c)return;kStamp(c,!KC.has(c));KC.has(c)?KC.delete(c):KC.add(c);lvCheck();save();renderWords()});
$('remt').addEventListener('change',e=>{S.set.rem={...S.set.rem,t:e.target.value||'08:00'};save();renderRem()});
$('remb').addEventListener('click',async()=>{
 if(!dk?.window){$('remst').textContent='Available in the Mac app.';return}
 if(S.set.rem.on){S.set.rem={...S.set.rem,on:false};save();dk.tray?.remove().catch(()=>{});renderRem();return}
 try{const r=await dk.permissions.request(['notifications','menu-bar']);
  if(r.notifications=='denied'){$('remst').textContent='Notifications are turned off for this app.';try{await dk.permissions.manage()}catch(e){}return}
  S.set.rem={...S.set.rem,on:true};save();startRem();renderRem()}catch(e){$('remst').textContent='Could not turn on reminders here.'}
});
function renderRem(){
 $('remt').value=S.set.rem?.t||'08:00';
 $('remb').textContent=S.set.rem?.on&&dk?.window?'Turn off reminders':'Turn on reminders';
 $('remst').textContent=!dk?.window?'Available in the Mac app.':S.set.rem?.on?'':'';
 $('anss').querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.a==(flipOn()?'f':'c')));$('pyus').querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.u==(S.set.pyu=='s'?'s':'w')));$('ord').querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.ord==(S.set.ord||'sv')));
 const T=S.set.tr||.9;$('trs').querySelectorAll('button').forEach(b=>b.classList.toggle('on',+b.dataset.t==T));$('blks').querySelector('button').classList.toggle('on',!blkN());if(document.activeElement!=$('blkn'))$('blkn').value=blkN()||'';$('bloopr').hidden=!blkN();offUI();$('rpd').querySelectorAll('button').forEach(b=>b.classList.toggle('on',+b.dataset.r==radRpd()));$('bloop').querySelectorAll('button').forEach(b=>b.classList.toggle('on',+b.dataset.l==(S.set.bloop?1:0)));const R=recall();$('trm').textContent=R.n>=30?'Yours: '+Math.round(R.r*100)+'%':'';
}
$('anss').addEventListener('click',e=>{const a=e.target.closest('[data-a]')?.dataset.a;if(a){S.set.ans=a;save();renderRem()}});
$('pyus').addEventListener('click',e=>{const u=e.target.closest('[data-u]')?.dataset.u;if(u){S.set.pyu=u;save();renderRem()}});
$('blks').addEventListener('click',e=>{if(!e.target.closest('[data-b]'))return;S.set.blk=0;save();renderRem()});
$('blkn').addEventListener('input',e=>{const n=Math.floor(+e.target.value);S.set.blk=n>=1?Math.min(n,9999):0;save();$('blks').querySelector('button').classList.toggle('on',!blkN());$('bloopr').hidden=!blkN()});
$('blkn').addEventListener('change',()=>renderRem());
$('rpd').addEventListener('click',e=>{const b=e.target.closest('[data-r]');if(!b)return;S.set.rpd=+b.dataset.r;save();renderRem()});
$('bloop').addEventListener('click',e=>{const b=e.target.closest('[data-l]');if(!b)return;S.set.bloop=+b.dataset.l;save();renderRem()});
$('trs').addEventListener('click',e=>{const t=e.target.closest('[data-t]')?.dataset.t;if(!t)return;S.set.tr=+t;save();renderRem()});
$('more').addEventListener('click',()=>{gridLv+=2;renderWords()});
$('kwm').addEventListener('click',e=>{const m=e.target.closest('[data-m]')?.dataset.m;if(!m)return;kwAll=m=='a';kwLv=1;$('kwm').querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.m==m));renderWords()});
$('kwmore').addEventListener('click',()=>{kwLv++;renderWords()});
const plain=t=>String(t).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[\s\d']/g,'').toLowerCase();
function ctxFor(w){for(const t of allTexts())for(const x of t.s)if(x[0].includes(w))return x;return ['','']}
function search(q){q=q.trim();if(!q)return [];const out=[];
 const han=HAN.test(q),pq=plain(q),eq=q.toLowerCase(),re=new RegExp('\\b'+eq.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\b');
 for(const w of WORDS){const e=D.get(w);let hit=false;
  if(han)hit=w.includes(q);else hit=e.f.some(f=>plain(f[0])==pq||plain(f[0]).startsWith(pq)&&pq.length>2)||(eq.length>2&&e.f.some(f=>re.test(f[1].toLowerCase())));
  if(hit){out.push(w);if(out.length>=12)break}}
 return out}
function renderSearch(){const r=search($('sq').value);
 $('sres').innerHTML=r.map(w=>{const st=status(w);return `<tr><td class="hz" lang="zh-CN">${esc(w)}</td><td>${pyHTML(pyOf(w))}</td><td>${esc(mean3(w))}</td><td>${S.cards[w]?'<span class="mute">In flashcards</span>':`<button class="btn ghost" style="min-height:36px;padding:4px 12px" data-add="${esc(w)}">${st=='known'?'Add anyway':'Add'}</button>`}</td></tr>`}).join('')||($('sq').value.trim()?'<tr><td class="mute">No matches.</td></tr>':'')}
let sT=null;$('sq').addEventListener('input',()=>{clearTimeout(sT);sT=setTimeout(renderSearch,200)});
$('sres').addEventListener('click',e=>{const w=e.target.closest('[data-add]')?.dataset.add;if(w){const [zh,en]=ctxFor(w);addCard(w,zh,en);renderSearch();renderWords()}});
let lastBatch=[];
$('ahead10').addEventListener('click',()=>{const tg=targets(10);tg.forEach(w=>{const [zh,en]=ctxFor(w);addCard(w,zh,en)});unitCheck();renderUnits();lastBatch=tg;$('undo10').hidden=false;$('undo10').textContent=`Undo: remove ${tg.join(' ')}`;toast(`Added ${tg.length} words`);renderSearch();renderWords()});
$('undo10').addEventListener('click',()=>{lastBatch.forEach(w=>{if(S.cards[w])delCard(w)});toast(`Removed ${lastBatch.length} words`);lastBatch=[];$('undo10').hidden=true;renderSearch();renderWords()});
$('ctab').addEventListener('click',e=>{const w=e.target.closest('[data-del]')?.dataset.del;if(w){delCard(w);renderWords()}});
$('cpy').addEventListener('click',async()=>{saveLocal();try{await navigator.clipboard.writeText(JSON.stringify(S));$('cpy').textContent='Copied'}catch(e){$('bk').style.display='block';$('bk').value=JSON.stringify(S);$('bk').select()}setTimeout(()=>$('cpy').textContent='Copy backup',2000)});
$('rst').addEventListener('click',()=>{const t=$('bk');if(t.style.display!='block'||!t.value.trim()){t.style.display='block';t.value='';t.focus();return}
 try{const j=JSON.parse(t.value);if(!j.v)throw 0;S=Object.assign(blank(),j);KW=new Set(S.kw);KC=new Set(S.kc);save();pushAll();t.value='';t.style.display='none';route()}catch(e){t.value='';t.placeholder='That did not look like a backup. Paste the whole text you copied.'}});
let rc=0;$('reset').addEventListener('click',()=>{if(!rc++){$('reset').textContent='Press again to erase all progress';setTimeout(()=>{rc=0;$('reset').textContent='Start over'},4000);return}
 const old=Object.keys(S.cards);const keepSet=S.set;S=blank();S.set=keepSet;S.resetAt=Date.now();KW=new Set();KC=new Set();old.forEach(w=>pushCard(w,true));save();openSetup()});

/* Settings → Check for update (installed app only): asks for a new version now and reloads into it. */
if(navigator.serviceWorker?.controller)$('vchk').hidden=false;
$('vchk').addEventListener('click',async()=>{const b=$('vchk');b.disabled=true;b.textContent='Checking…';
 try{const r=await navigator.serviceWorker.getRegistration();navigator.serviceWorker.addEventListener('controllerchange',()=>location.reload(),{once:true});await r.update();
  if(!r.installing&&!r.waiting){b.textContent='Up to date';setTimeout(()=>{b.textContent='Check for update';b.disabled=false},2500)}}
 catch(err){b.textContent='Offline';setTimeout(()=>{b.textContent='Check for update';b.disabled=false},2500)}});
