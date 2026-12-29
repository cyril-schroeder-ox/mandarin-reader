/* ---------- measure words and grammar words, blanked in sentences from texts read ---------- */
const MWN={'本':'books','张':'flat things: paper, tables, tickets','杯':'cups of a drink','只':'animals; one of a pair','条':'long, thin things: fish, roads, trousers','件':'clothes; matters','辆':'vehicles','位':'people, polite','双':'pairs','瓶':'bottles','块':'pieces; money (kuài)','家':'shops, companies, restaurants','台':'machines','碗':'bowls','支':'pens; songs','节':'lessons','封':'letters','部':'films; phones','座':'mountains, buildings, bridges','棵':'trees','顿':'meals','份':'portions; copies','口':'family members'};
const MWC=['本','张','杯','只','条','件','辆','位','双','块','家'];
const GRN={'了':['completed action or change',['了','着','在','得']],'过':['experience: have done before',['过','了','着','在']],'着':['ongoing state',['着','的','得','在']],
 '的':['links a description to a noun',['的','得','地','了']],'得':['verb + 得 + how it is done',['得','的','地','了']],'地':['description + 地 + verb',['地','的','得','了']],
 '把':['把 + object + verb: doing something to it',['把','被','给','让']],'被':['passive: done to the subject',['被','把','给','让']],'比':['A 比 B + adjective: comparison',['比','跟','对','和']],
 '就':['as soon as; earlier or easier than expected',['就','才','都','再']],'才':['only then; later than expected',['才','就','都','再']],
 '还是':['or, in questions',['还是','或者','但是','而且']],'或者':['or, in statements',['或者','还是','但是','而且']],'所以':['so, therefore',['所以','但是','而且','因为']],'但是':['but',['但是','所以','而且','因为']]};
// 还是 only as 'or' in a question; 过 only as the 'have done' marker, not the verb (过生日, 过了两天, 怎么过)
const grOk=(w,zh,p)=>w=='还是'?/？$/.test(zh):w=='过'?p>0&&!/[，、：]/.test(zh[p-1])&&!/^(了|得|生日|日子|年|节|[，。？！])/.test(zh.slice(p+1))&&!/(给|怎么)\S?$/.test(zh.slice(Math.max(0,p-3),p)):true;
let GMI=new Map();
function gmItems(){GMI=new Map();const add=(t,i,x,pos,ans,kind)=>{const k='g:'+t.id+':'+i+':'+pos;if(!GMI.has(k))GMI.set(k,{k,zh:x[0],en:x[1],pos,ans,kind})};
 const scan=t=>t.s.forEach((x,i)=>{const zh=x[0];
  for(const m of zh.matchAll(/[一两三四五六七八九十几这那每哪半0-9]([本张杯只条件辆位双瓶块家台碗支节封部座棵顿份口])(?=[\u4e00-\u9fff])/g)){const r=zh.slice(m.index+2);if(!/^(儿|是|人|不|很|太|也|都)/.test(r)&&!/^[^，。？！：]{0,5}的[，。？！]/.test(r))add(t,i,x,m.index+1,m[1],'mw')}
  let p=0;for(const w of seg(zh)){if(GRN[w]&&grOk(w,zh,p))add(t,i,x,p,w,'gr');p+=w.length}});
 const rd=allTexts().filter(t=>S.read[t.id]);rd.forEach(scan);
 if(GMI.size<20)for(const t of allTexts()){if(GMI.size>=40)break;if(!S.read[t.id])scan(t)}
 return [...GMI.values()]}
const gmSt=a=>(S.gm||{})[a]||[0,0];
function gmAdd(a,ok){const s=S.gm=S.gm||{};const v=s[a]||[0,0];s[a]=[v[0]+(ok?1:0),v[1]+1];saveLocal()}
const gmOk=a=>{const [o,n]=gmSt(a);return n>=2&&o/n>=.8};
function gmPool(){const it=gmItems();const by={};for(const x of it)(by[x.ans]=by[x.ans]||[]).push(x.k);const sc=a=>{const [o,n]=gmSt(a);return n?(o+1)/(n+2):.45+Math.random()*.1};
 return shuf(Object.keys(by).sort((a,b)=>sc(a)-sc(b)).slice(0,10).flatMap(a=>shuf(by[a]).slice(0,3)))}
const gmOn=()=>practice&&drillT?.[0]=='g:';
function gmQuiz(k){const it=GMI.get(k);if(!it)return null;const o=it.kind=='mw'?shuf(MWC.filter(x=>x!=it.ans)).slice(0,3):GRN[it.ans][1].filter(x=>x!=it.ans);
 return {mode:'gm',it,ans:it.ans,opts:shuf([it.ans,...o]),picked:null}}
const gmNote=it=>it.kind=='mw'?MWN[it.ans]:GRN[it.ans][0];
function gmFront(q,shown){const it=q.it;const m=shown?`<mark class="w" data-w="${esc(it.ans)}">${esc(it.ans)}</mark>`:'<mark>＿</mark>';
 return `<div class="ctx sc" style="color:var(--ink)" lang="zh-CN">${zhWrap(it.zh.slice(0,it.pos))}${m}${zhWrap(it.zh.slice(it.pos+it.ans.length))}</div><div class="mute" style="font-size:var(--m)">${esc(it.en)}</div>${shown?`<div class="mean" style="margin-top:10px;font-size:var(--m)">${esc(gmNote(it))}</div><div><button class="icon" data-say="${esc(it.zh)}" aria-label="Listen">${SPK}</button></div>`:''}`}
function gmHTML(){const it=gmItems();if(it.length<4)return '';const as=[...new Set(it.map(x=>x.ans))];
 return `<h2 style="margin-top:26px">Measure words and grammar</h2><div class="pgrid gmg">${as.map(a=>`<span class="${gmOk(a)?'on':''}" lang="zh-CN" title="${esc(MWN[a]||GRN[a]?.[0]||'')}">${esc(a)}</span>`).join('')}</div><div class="row" style="margin-top:10px"><button class="btn ghost" id="gmd">Drill</button></div>`}
