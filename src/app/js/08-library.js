/* ---------- library ---------- */
function recommend(){setOrd();
 const n=S.set.n;
 const fu=S.set.ord!='fq'&&focusUnit(),fw=new Set(fu?fu.w:[]);
 return allTexts().map(t=>{const nw=newWords(t);return {t,k:nw.length,sv:nw.reduce((a,w)=>a+(fw.has(w)?3:0)+(SURV[w]?4-SURV[w]:0),0)}}).sort((a,b)=>{
  const ra=S.read[a.t.id]?1:0,rb=S.read[b.t.id]?1:0;if(ra!=rb)return ra-rb;
  const fa=a.k==0?99:Math.abs(a.k-n)+(a.k>n?1:0)-Math.min(a.sv,9)/4,fb=b.k==0?99:Math.abs(b.k-n)+(b.k>n?1:0)-Math.min(b.sv,9)/4;return fa-fb}).map(x=>x.t);
}
const MEDALS=[[10,'Bronze'],[50,'Silver'],[100,'Gold']];
function texMedal(){const n=Object.keys(S.read).length;return {n,got:MEDALS.filter(m=>n>=m[0]),next:MEDALS.find(m=>n<m[0])}}
function medalCheck(){const m=texMedal();for(const [k,l] of m.got)if(!S.g.med.includes(l)){S.g.med.push(l);toast(`${l} medal: ${k} texts read!`)}}
let SEL=null;
function renderLib(){
 {const m=texMedal();$('medals').innerHTML=MEDALS.map(([k,l])=>`<span class="md md${l[0]}${m.n>=k?' on':''}" title="${k} texts">${l}</span>`).join('')+`<span class="mute">${m.n} text${m.n==1?'':'s'} read${m.next?` · ${m.next[0]-m.n} to ${m.next[1]}`:''}</span>`}
 $('nw').innerHTML=[3,5,8,12,20].map(n=>`<button data-n="${n}" class="${S.set.n==n?'on':''}">${n}</button>`).join('');
 const n=S.set.n;
 setOrd();$('ord').querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.ord==(S.set.ord||'sv')));const lf=S.set.lf||'all';$('lf').querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.f==lf));
 const ltv=S.set.lt||'',th=ltv.startsWith('th:')?THEMES.find(t=>t[0]==ltv.slice(3)):themeOf(ltv),lu=unitBy(ltv);
 $('ltop').innerHTML=`<div class="row"><button data-lt="" class="${!th?'on':''}">All topics</button>${THEMES.map(([n])=>`<button data-lt="th:${esc(n)}" class="${th&&th[0]==n?'on':''}">${esc(n)}</button>`).join('')}</div>`+(th?`<div class="row sub">${th[1].map(unitBy).filter(Boolean).map(u=>`<button data-lt="${u.k}" class="${lu&&lu.k==u.k?'on':''}">${esc(u.n)}</button>`).join('')}</div>`:'');
 const lt=th&&{w:lu?lu.w:th[1].flatMap(k=>unitBy(k)?.w||[])};
 const tw=t=>{if(!lt)return 1;const ws=new Set(lt.w);let k=0;for(const [zh] of t.s)for(const w of seg(zh,t.gl))if(ws.has(w))k++;return k};
 let shownT=recommend().filter(t=>lf=='u'?!S.read[t.id]:lf=='r'?!!S.read[t.id]:true);if(lt){const sc=new Map(shownT.map(t=>[t.id,tw(t)]));shownT=shownT.filter(t=>sc.get(t.id)>=2).sort((a,b)=>sc.get(b.id)-sc.get(a.id))}const all=allTexts();$('lib').innerHTML=(shownT.length?'':'<p class="mute">No texts here yet.</p>')+shownT.map(t=>{
  let tot=0,kn=0;for(const [zh] of t.s)for(const w of seg(zh,t.gl)){const st=status(w);if(st!='p'){tot++;if(st=='known')kn++}}
  const k=newWords(t).length,fit=k>0&&k<=n+2&&k>=Math.max(1,n-3)&&!S.read[t.id];const pct=tot?Math.round(kn/tot*100):0;
  const dn=SEL&&!drillWords(t).length;return `<button class="tc${SEL&&SEL.has(t.id)?' sel':''}${dn?' off':''}" data-id="${esc(t.id)}" ${dn?'disabled':''}><span class="hz" lang="zh-CN">${esc(t.title)}</span><span class="mute">${esc(t.en)}</span><span class="bar" title="${pct}% of words known"><i style="width:${pct}%"></i></span><span class="meta"><span>#${all.indexOf(t)+1}</span><span>${k} new word${k==1?'':'s'}</span><span>${pct}% known</span>${fit?'<span class="tag fit">Good fit</span>':''}${S.read[t.id]?'<span class="tag read">Read</span>':''}${t.gen?'<span class="tag ai">Written for you</span>':''}</span></button>`}).join('');
}
$('ord').addEventListener('click',e=>{const o=e.target.closest('[data-ord]')?.dataset.ord;if(o){S.set.ord=o;setOrd();save();renderRem()}});
$('ltop').addEventListener('click',e=>{const b=e.target.closest('[data-lt]');if(!b)return;const v=b.dataset.lt;S.set.lt=v&&v==S.set.lt&&!v.startsWith('th:')?'th:'+themeOf(v)[0]:v||null;save();renderLib()});
$('lf').addEventListener('click',e=>{const f=e.target.closest('[data-f]')?.dataset.f;if(f){S.set.lf=f;save();renderLib()}});
$('nw').addEventListener('click',e=>{const n=+e.target.dataset.n;if(n){S.set.n=n;save();renderLib()}});
function selBar(){$('dbar').hidden=!SEL;$('dsel').hidden=!!SEL;if(!SEL)return;const n=drillPool([...SEL]).length;$('dcnt').textContent=SEL.size?`${SEL.size} text${SEL.size==1?'':'s'} · ${n} word${n==1?'':'s'}`:'Pick texts to drill';$('dgo').disabled=!n}
$('dsel').addEventListener('click',()=>{SEL=new Set();renderLib();selBar()});
$('dcan').addEventListener('click',()=>{SEL=null;renderLib();selBar()});
$('dgo').addEventListener('click',()=>{drillT=[...SEL];SEL=null;selBar();pendingDrill=true;if(curMode()=='speed'){S.set.mode='mix';save()}location.hash='#cards'});
$('lib').addEventListener('click',e=>{const b=e.target.closest('.tc');if(b&&SEL){const id=b.dataset.id;SEL.has(id)?SEL.delete(id):SEL.add(id);b.classList.toggle('sel',SEL.has(id));selBar();return}if(b){S.set.cur=b.dataset.id;save();location.hash='#read'}});

