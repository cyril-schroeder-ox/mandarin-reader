/* ---------- Today: one session of reviews, a few new words, then a text that uses them ---------- */
const PLANK='mgr1plan',PSIZE={5:[12,3],10:[25,5],20:[50,8]};
let PLAN=null;try{PLAN=JSON.parse(localStorage.getItem(PLANK)||'null');if(PLAN&&PLAN.d!=dkey(0))PLAN=null}catch(e){PLAN=null}
const planSave=()=>{try{PLAN?localStorage.setItem(PLANK,JSON.stringify(PLAN)):localStorage.removeItem(PLANK)}catch(e){}};
const PSTEP=['Reviews','New words','Read'];
function planStart(m){const [rv,n]=PSIZE[m]||PSIZE[10];const rs=recommend(),t=rs.find(x=>!S.read[x.id])||rs[0];
 let nw=newWords(t).filter(w=>D.has(w)&&okNew(w)).slice(0,n);if(nw.length<n)nw=nw.concat(targets(n*2).filter(w=>!nw.includes(w))).slice(0,n);
 PLAN={d:dkey(0),m,tid:t.id,nw,rv,step:0,done:false};planSave();planGo()}
function planGo(){if(!PLAN||PLAN.done)return;if(['speed','listen'].includes(curMode())){S.set.mode='mix';save()}
 if(PLAN.step==0){const q=dueList().slice(0,PLAN.rv);if(!q.length){PLAN.step=1;planSave();return planGo()}PLAN.q=q;planSave();planCards(q);return}
 if(PLAN.step==1){PLAN.nw.forEach(w=>{if(!S.cards[w]&&status(w)!='known'){const [zh,en]=ctxFor(w);addCard(w,zh,en,true)}});const q=PLAN.nw.filter(w=>S.cards[w]);if(!q.length){PLAN.step=2;planSave();return planGo()}PLAN.q=q;planSave();planCards(q);return}
 S.set.cur=PLAN.tid;save();if(location.hash=='#read')renderRead();else location.hash='#read';renderQuest()}
function planCards(q){pendingQ=q;drillT=null;practice=false;pendingDrill=false;if(location.hash=='#cards')route();else location.hash='#cards';renderQuest()}
/* Called when a card session empties: the plan moves on if that session was its step. */
function planNext(){if(!PLAN||PLAN.done)return null;if(PLAN.q&&PLAN.step<2){PLAN.step++;PLAN.q=null;planSave();setTimeout(renderQuest)}
 return PLAN.step==0?null:PLAN.step==1?`Next: ${PLAN.nw.length} new words`:`Next: read ${textById(PLAN.tid).title}`}
function planRead(id){if(PLAN&&!PLAN.done&&PLAN.step==2&&id==PLAN.tid){PLAN.done=true;planSave();toast('Today’s session done. 好！')}}
function planHTML(){if(PLAN&&PLAN.done)return `<span class="qok plan">Session ✓</span>`;
 if(PLAN)return `<span class="plan">${PSTEP.map((l,i)=>`<span class="${i<PLAN.step?'qok':i==PLAN.step?'now':''}">${l}${i<PLAN.step?' ✓':''}</span>`).join('<span class="mute">·</span>')}<button class="btn red sm" data-pgo>Continue</button><button class="icon sm" id="pend" aria-label="End session">✕</button></span>`;
 return `<span class="plan"><span class="seg sm" id="pmin">${[5,10,20].map(m=>`<button data-pm="${m}">${m} min</button>`).join('')}</span></span>`}
document.addEventListener('click',e=>{const m=e.target.closest('#pmin [data-pm]');if(m){planStart(+m.dataset.pm);return}
 if(e.target.closest('[data-pgo]')){planGo();return}if(e.target.closest('#pend')){PLAN=null;planSave();renderQuest()}});
