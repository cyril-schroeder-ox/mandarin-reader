/* Card sentence button cycles: nothing → English → pinyin → nothing; its label names what the next tap shows. */
let trOpen=0;
const trSeq=c=>c.en?[0,1,2]:[0,2];const trNext=c=>{const s=trSeq(c);return s[(s.indexOf(trOpen)+1)%s.length]};const TRL=['Hide','EN','pīnyīn'],TRA=['Hide','Show translation','Show pinyin'];
/* Card sentences: every dictionary word can be hovered or tapped like in the reader; the tested word only once revealed. */
const zhWrap=t=>seg(t).map(x=>HAN.test(x)&&D.has(x)?`<span class="w" data-w="${esc(x)}">${esc(x)}</span>`:esc(x)).join('');
function zhW(zh,w,o={}){if(!w)return zhWrap(zh);const m=o.blank?'<mark>＿＿</mark>':o.reveal?`<mark class="w" data-w="${esc(w)}">${esc(w)}</mark>`:`<mark>${esc(w)}</mark>`;return zh.split(w).map(zhWrap).join(m)}
const mean3=w=>meanOf(w).split(/;\s*/).filter(x=>x&&!/^(variant|old variant|surname)/.test(x)).slice(0,3).join('; ');
const sPy=zh=>`<div class="py" style="font-size:var(--m)">${pyHTML(seg(zh).filter(x=>HAN.test(x)).map(x=>pyOf(x)).join(' '))}</div>`;
function revealHTML(w,c,en){return `<div><span class="py" style="font-size:var(--l)">${pyHTML(pyOf(w))}</span> <button class="icon" data-say="${esc(w)}" aria-label="Listen">${SPK}</button></div><div class="mean" style="max-width:520px">${senseHTML(sensesOf(w,en).filter(x=>!/^(variant|old variant|surname)/.test(x.g)),3)}</div>${w.length>1?`<div class="cb">${[...w].map((ch,i)=>`${esc(ch)} ${esc(charGl(ch,w,i).d.split(/[;,]/)[0]||'')}`).join(' · ')}</div>`:''}`}
/* A word or sentence met for the first time gets a New tag on its card. */
function isNewC(w,q){if(['comp','tp','gm'].includes(q.mode))return false;if(q.tx)return !txSt(w)[1];const c=S.cards[w];if(c)return c.reps==0&&!c.lapses;return practice&&D.has(w)&&status(w)=='new'}
function renderCard(){
 const fc=$('fc');const w=Q[0];
 const modes=modesHTML()+(practice&&drillT&&!txOn()?`<div class="row" style="justify-content:space-between;margin-bottom:10px"><span class="mute" lang="zh-CN">∞ ${esc(drillName(drillT))}</span><button class="btn ghost" id="drx" style="min-height:34px;padding:4px 12px">Stop</button></div>`:'');
 if(!w&&!practice&&blkN()&&done&&!(PLAN&&!PLAN.done)&&dueList().length){const n=dueList().length;fc.innerHTML=modes+`<div class="card"><div class="hz" style="font-size:var(--hero)">好</div><h2>Block done: ${done} review${done==1?'':'s'}</h2><p class="mute">${n} more due</p><div class="row" style="justify-content:center"><button class="btn red" id="blkgo">Next ${Math.min(n,blkN())}</button></div></div>`;$('blkgo').addEventListener('click',()=>startCards());return}
 if(!w){const pn=practice?null:planNext();if(pn){fc.innerHTML=modes+`<div class="card"><div class="hz" style="font-size:var(--hero)">好</div><h2>${done?`${done} review${done==1?'':'s'} done`:'Nothing due'}</h2><div class="row" style="justify-content:center"><button class="btn red" data-pgo lang="zh-CN">${esc(pn)}</button></div></div>`;return}const tot=Object.keys(S.cards).length;const nx=Object.values(S.cards).map(c=>c.due).sort((a,b)=>a-b)[0];
  fc.innerHTML=modes+`<div class="card"><div class="hz" style="font-size:var(--hero)">好</div><h2>${done?`Done for now: ${done} review${done==1?'':'s'}`:tot?'No cards due':'No flashcards yet'}</h2><p class="mute">${tot?`Next card due ${nx?new Date(nx).toLocaleString([], {weekday:'short',hour:'2-digit',minute:'2-digit'}):''}.`:'Finish a text or click a word and choose Add to flashcards.'}</p><div class="row" style="justify-content:center"><a class="btn red" href="#read" style="text-decoration:none">Keep reading</a>${tot?'<button class="btn ghost" id="ahead">Practise anyway</button>':''}</div></div>`;
  $('ahead')?.addEventListener('click',()=>startCards(true));return}
 setTimeout(()=>$('drx')?.addEventListener('click',()=>{drillT=null;startCards()}));
 const c=cardOf(w);if(!quiz)quiz=buildQuiz(w);const q=quiz;
 const ctx=c.zh?zhW(c.zh,w,{blank:q.mode=='mcw'&&!shown,reveal:shown}):'';
 const canTr=shown&&c.zh;if(canTr&&!trSeq(c).includes(trOpen))trOpen=0;
 const ctxH=ctx?`<div class="ctx" lang="zh-CN">${ctx}${canTr?` <button class="entg${trOpen?' on':''}" id="ftr" aria-label="${TRA[trNext(c)]}">${TRL[trNext(c)]}</button>`:''}</div>${canTr&&trOpen==1?`<div class="mute">${esc(c.en)}</div>`:canTr&&trOpen==2?sPy(c.zh):''}`:'';
 /* Combinations, as on a printed card: Chinese only behind Hint, with pinyin and English on the answer side. */
 const cu=['recall','mcm','mcw'].includes(q.mode)&&w.length<=4?usesOf(w):[];
 const cuF=cu.length?`<div class="cuf" lang="zh-CN">${cu.map(([k])=>`<span>${q.mode=='mcw'?esc(k).split(esc(w)).join('＿'.repeat(w.length)):zhW(k,w)}</span>`).join('')}</div>`:'';
 const cuB=cu.length?`<div class="cub" data-from="${esc(w)}">${cu.map(([k,py,en])=>`<div class="ur" data-w="${esc(k)}" role="button" tabindex="0"><span class="uz" lang="zh-CN">${esc(k)}</span> <span class="py">${pyJoin(py)}</span> <span class="ue">${esc(en)}</span></div>`).join('')}</div>`:'';
 const ctxV=shown||!ctxH&&!cuF?ctxH:q.ctxOn?ctxH+cuF:'<div><button class="btn ghost sm" id="fctx">Hint</button></div>';
 /* Sentence-style cards have no word context to hide, so their Hint shows only the combinations. */
 const hintS=shown||!cuF?'':q.ctxOn?cuF:'<div><button class="btn ghost sm" id="fctx">Hint</button></div>';
 let front='',ask='';
 const EAR=`<div class="hz ear" lang="zh-CN">听</div><div><button class="icon" data-say="${esc(q.zh)}" aria-label="Listen again">${SPK}</button></div>`;
 if(q.ear&&!shown)front=EAR;
 else if(q.mode=='ear')front=q.es?`<div class="ctx sc" lang="zh-CN">${zhW(q.zh,w,{reveal:true})}</div>${sPy(q.zh)}<div class="mute" style="font-size:var(--m)">${esc(q.en)}</div>`:`<div class="hz" lang="zh-CN">${esc(w)}</div>`;
 else if(q.mode=='gm'){front=gmFront(q,shown);ask=''}
 else if(q.mode=='tp'){front=`<div class="hz" lang="zh-CN">${esc(q.zh)}</div>`}
 else if(q.mode=='comp'){front=`<div class="hz" lang="zh-CN">${esc(q.ch)}</div>${shown?`<div class="mean" style="font-size:var(--l)">${esc(q.ans)}</div>${q.ex.length?`<div class="ctx" lang="zh-CN">${zhWrap(q.ex.join(' '))}</div>`:''}`:''}`;ask='What does this part mean?'}
 else if(q.mode=='write'){const sn=sentFor(w);front=`<div style="font-size:var(--l);font-weight:700;max-width:520px;text-align:center">${esc(short(meanOf(w)))}</div><div class="py" style="font-size:var(--m)">${pyHTML(pyOf(w))}</div>${sn&&!shown?`<div class="ctx mute" lang="zh-CN">${esc(sn[0]).split(esc(w)).join('<mark>＿＿</mark>')}</div>`:''}${shown?`<div class="hz" lang="zh-CN">${esc(w)}</div>`:`<div class="hwb" id="hwb"></div><div class="hwg" id="hwg" lang="zh-CN">${esc(q.got.join(''))}</div>`}`}
 else if(q.mode=='sent'){front=`<div class="ctx sc" lang="zh-CN">${zhW(q.zh)}</div>${shown?`${sPy(q.zh)}<div class="mute" style="font-size:var(--m)">${esc(q.en)}</div><div><button class="icon" data-say="${esc(q.zh)}" aria-label="Listen">${SPK}</button></div>`:''}`}
 if(q.mode=='recall'){front=q.fs?`<div class="ctx" style="color:var(--ink)" lang="zh-CN">${zhW(q.fs[0],w,{reveal:shown})}</div>${shown?`${sPy(q.fs[0])}<div class="mute">${esc(q.fs[1])}</div>`:hintS}`:`<div class="hz" lang="zh-CN">${esc(w)}</div>${ctxV}`}
 const zs=q.sent?zhW(q.zh,w,{reveal:shown}):'';
 if(q.mode=='tones'){front=`<div class="hz" lang="zh-CN">${esc(w)}</div>${shown?'':`<div><button class="icon" data-say="${esc(w)}" aria-label="Listen">${SPK}</button></div>`}`;ask='Which tones?'}
 else if(q.sent){front=q.mode=='mcm'?`<div class="ctx" style="color:var(--ink)" lang="zh-CN">${zs}</div>${shown?`${sPy(q.zh)}<div class="mute">${esc(q.en)}</div>`:hintS}`:q.mode=='mcw'?`<div style="font-size:var(--l);font-weight:700;max-width:520px;text-align:center">${esc(q.en)}</div>${shown?`<div class="ctx" lang="zh-CN">${zs}</div>${sPy(q.zh)}`:hintS}`:'';ask=''}
 else if(q.mode=='mcm'){front=`<div class="hz" lang="zh-CN">${esc(w)}</div>${ctxV}`;ask='What does it mean?'}
 else if(q.mode=='mcw'){front=`${shown?`<div class="hz" lang="zh-CN">${esc(w)}</div>`:`<div style="font-size:var(--l);font-weight:700;max-width:480px">${esc(short(meanOf(w)))}</div>`}${ctxV}`;ask='Which word is it?'}
 if(q.mode=='build'||q.mode=='buildc'){
  const got=q.ans.map(i=>q.bank[i].t).join('');
  front=`<div style="font-size:var(--l);font-weight:700;max-width:520px;text-align:center">${esc(q.en)}</div><div class="bans" lang="zh-CN">${q.ans.map((i,k)=>`<button data-ba="${k}" ${shown?'disabled':''}>${esc(q.bank[i].t)}</button>`).join('')||'<span class="mute">&nbsp;</span>'}</div>${shown?`<div class="ctx" lang="zh-CN">${got==q.tgt?'':esc(q.zh)}</div>`:''}`;
  ask='';
 }
 const isI=q.mode=='ime';
 if(isI){front=`<div class="tap" id="fhint" role="button" tabindex="0" style="font-size:var(--l);font-weight:700;max-width:520px;text-align:center">${esc(q.en)}</div>${q.hint&&!shown?`<div class="py mute" style="font-size:var(--m)">${esc(seg(q.zh).filter(x=>HAN.test(x)).map(x=>pyOf(x)).join(' '))}</div>`:''}<div class="bans" id="comp" lang="zh-CN"></div>${shown?(q.comp.join('')==q.tgt?'':`<div class="ctx" lang="zh-CN">${esc(q.zh)}</div>`):`<input type="text" id="ime" class="pyin" placeholder="Type pinyin" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" value="${esc(q.val)}">`}`}

 if(q.mode=='parts'){const chd=CH.get(q.ch);front=shown?`<div class="hz" lang="zh-CN">${esc(q.ch)}</div><div class="mean" lang="zh-CN">${q.pt.map(x=>`${esc(x)} <span class="mute">${esc(PARTS.d[x]||'')}</span>`).join(' + ')}</div>${chd?.h?`<div class="mute" style="font-size:var(--m);max-width:480px">${esc(chd.h)}</div>`:''}`:`<div class="py" style="font-size:var(--l)">${pyHTML(chd?.p?.split('/')[0]||'')}</div><div style="font-size:var(--l);font-weight:700;max-width:480px;text-align:center">${esc((chd?.d||'').split(/[;,]/)[0])}</div><div class="ctx" lang="zh-CN">${esc(w.split(q.ch).join('＿'))}</div><div class="bans" lang="zh-CN">${q.ans.map((i,k)=>`<button data-ba="${k}">${esc(q.bank[i].t)}</button>`).join('')||'<span class="mute">&nbsp;</span>'}</div>`}
 const right=q.mode=='parts'?[...(q.picked||'')].sort().join('')===q.tgt:isI?imeRight(q):q.mode=='build'||q.mode=='buildc'?q.picked===q.tgt:q.picked!=null&&q.picked==q.ans;
 const isB=q.mode=='build'||q.mode=='buildc'||q.mode=='parts';
 const opts=q.flip?'':isI?(shown?'':'<div class="bank" id="cands" lang="zh-CN"></div>'):isB?(shown?'':`<div class="bank" lang="zh-CN">${q.bank.map((b,i)=>`<button data-bb="${i}" ${b.u?'disabled':''}>${esc(b.t)}</button>`).join('')}</div>`):q.mode=='recall'||q.mode=='write'||q.mode=='sent'||q.mode=='ear'?'':`<div class="opts ${q.mode=='tones'||q.mode=='tp'?'txt tn':q.mode=='mcm'||q.mode=='comp'?'txt':q.sent&&q.mode=='mcw'?'zs':''} ${q.sent?'one':''}">${q.opts.map((o,i)=>`<button data-o="${i}" lang="${q.mode=='mcm'||q.mode=='tones'||q.mode=='tp'||q.mode=='comp'?'en':'zh-CN'}" class="${q.picked!=null?(o==q.ans?'ok':o==q.picked?'bad':''):''}" ${q.picked!=null?'disabled':''}><small>${i+1}</small>${esc(o)}</button>`).join('')}</div>`;
 let foot;
 if(q.flip)foot=shown?`<div class="grades yn"><button class="no" data-g="1" aria-label="Didn't know"><svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button><button class="yes" data-g="3" aria-label="Knew it"><svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 12.5l5 5L19.5 7"/></svg></button></div>`:`<div style="margin-top:14px"><button class="btn red" id="show" style="width:100%">Show answer</button></div>`;
 else if(q.mode=='recall')foot=shown?`<div class="grades">${[['Again',1],['Hard',2],['Good',3],['Easy',4]].map(([l,g])=>`<button class="g${g}" data-g="${g}">${l}<small>${g==1?'1 min':fmt(next(c,g).ivl)}</small></button>`).join('')}</div>`:`<div style="margin-top:14px"><button class="btn red" id="show" style="width:100%">Show answer</button></div>`;
 else if(q.mode=='write')foot=shown?`<div style="margin-top:14px"><p style="font-weight:700;color:${q.g==3?'var(--t2)':q.g==2?'var(--gold)':'var(--red2)'}">${q.g==3?'Correct':q.fail?'':q.g==2?`${q.miss} slip${q.miss==1?'':'s'}`:'This card comes back in a minute.'}</p><button class="btn red" data-g="${q.g}" style="width:100%">Continue</button></div>`:`<div class="row" style="margin-top:14px;justify-content:center"><button class="btn ghost" id="hwh" ${q.hint?'disabled':''}>Outline</button><button class="btn ghost" id="hwx">Show</button></div>`;
 else if(isI&&!shown)foot=`<div style="margin-top:14px"><button class="btn red" id="ichk" style="width:100%">Check</button></div>`;
 else if(isI)foot=`<div style="margin-top:14px"><p style="font-weight:700;color:${right?'var(--t2)':'var(--red2)'}">${right?'Correct':q.comp.length?'Not quite. This card comes back in a minute.':'This card comes back in a minute.'}</p><button class="btn red" data-g="${right?3:1}" style="width:100%">Continue</button></div>`;
 else if(isB&&!shown)foot=`<div style="margin-top:14px"><button class="btn red" id="bchk" style="width:100%">Check</button></div>`;
 else foot=shown?`<div style="margin-top:14px"><p style="font-weight:700;color:${right?'var(--t2)':'var(--red2)'}">${right?'Correct':'Not quite. This card comes back in a minute.'}</p><button class="btn red" data-g="${right?3:1}" style="width:100%">Continue</button></div>`:`<p class="mute">${ask}</p>`;
 fc.innerHTML=modes+`<div class="card${shown?' rev':''}${q.flip?' fx':''}">${combo>=1||isNewC(w,q)?`<span class="tl">${combo>=1?`<span class="combo${comboHit?' hit':''}">×${combo}</span>`:''}${isNewC(w,q)?'<span class="newb">New</span>':''}</span>`:''}${txOn()?`<span class="cnt">${txDone()}/${TXS.length}</span>`:practice?'':`<span class="cnt">${Q.length} left</span>`}${front}${shown&&isI?`<div><span class="py" style="font-size:var(--m)">${pyHTML(seg(q.zh).filter(x=>HAN.test(x)).map(x=>pyOf(x)).join(' '))}</span> <button class="icon" data-say="${esc(q.zh)}" aria-label="Listen">${SPK}</button></div>`:''}${shown&&!isI&&q.mode!='parts'&&q.mode!='sent'&&q.mode!='write'&&q.mode!='comp'&&q.mode!='gm'?(isB?`<div><span class="py" style="font-size:var(--m)">${pyHTML(seg(q.zh).filter(x=>HAN.test(x)).map(x=>pyOf(x)).join(' '))}</span> <button class="icon" data-say="${esc(q.zh)}" aria-label="Listen">${SPK}</button></div><div class="mute" style="font-size:var(--m)">${esc(w)} · ${esc(short(meanOf(w)))}</div>`:revealHTML(w,c,q.en||q.fs?.[1]||'')+cuB):''}</div>${opts}${foot}`;
 if(shown)fc.querySelectorAll('.card .hz:not(.ear)').forEach(h=>{const t=h.textContent;if(t&&[...t].every(c=>HAN.test(c))&&(D.has(t)||CH.has(t)))h.innerHTML=`<span class="w" data-w="${esc(t)}">${esc(t)}</span>`});
 fc.querySelectorAll('.card.fx .mean').forEach(m=>{if(m.scrollHeight>m.clientHeight+2)m.insertAdjacentHTML('afterend','<div class="mell" aria-hidden="true">…</div>')});
 if(isI){imeDraw();if(!shown)$('ime')?.focus({preventScroll:true})}
 if(q.ear&&!shown&&!q.played){q.played=1;speak(q.zh)}
 if(q.mode=='write'&&!shown)hwStart();
}
function imeVis(){const v=visualViewport,el=$('ichk')||$('cands');if(!v||!el||document.activeElement?.id!='ime')return;const r=el.getBoundingClientRect(),lim=v.offsetTop+v.height-10;if(r.bottom>lim)scrollBy(0,r.bottom-lim)}
visualViewport?.addEventListener('resize',()=>setTimeout(imeVis,50));
function imeDraw(){const q=quiz;if(!q||q.mode!='ime')return;
 $('comp').innerHTML=q.comp.map((t,k)=>`<button data-ic="${k}" ${shown?'disabled':''}>${esc(t)}</button>`).join('')||'<span class="mute">&nbsp;</span>';
 if($('cands'))$('cands').innerHTML=imeCands(q.val,q).map(([w,n],i)=>`<button data-ip="${i}" data-w="${esc(w)}" data-n="${n}"><small style="font:var(--s) system-ui;color:var(--mute);margin-right:4px">${i+1}</small>${esc(w)}</button>`).join('');setTimeout(imeVis,30)}
function imePick(i){const q=quiz,b=$('cands')?.querySelector(`[data-ip="${i}"]`);if(!b)return false;q.comp.push(b.dataset.w);
 const v=rawKey(q.val).slice(+b.dataset.n);q.val=v;const inp=$('ime');if(inp)inp.value=v;imeDraw();inp?.focus();return true}
const revSay=()=>{if(Q[0]&&!quiz?.ear&&quiz?.mode!='comp'&&quiz?.mode!='gm')speak(Q[0],.75)};
function icheck(){const q=quiz;if(!q||shown)return;shown=true;renderCard();speak(q.zh,.8)}
function pick(i){const q=quiz;if(!q||q.mode=='recall'||q.picked!=null)return;q.picked=q.opts[i];if(q.mode=='comp')pkAdd(q.ch,q.picked==q.ans);else if(q.mode=='tp')tpAdd(q.k,q.picked==q.ans);else if(q.mode=='gm')gmAdd(q.ans,q.picked==q.ans);else if(q.picked!=q.ans&&Q[0]&&!q.sent){if(q.mode=='mcw')cfAdd(Q[0],q.picked);else if(q.mode=='tones')cfAdd(Q[0],'~t');else if(q.mode=='mcm'&&q.om)cfAdd(Q[0],q.om[q.picked])}shown=true;renderCard();revSay()}
let combo=0,comboHit=false;
function grade(g){const w=Q.shift();if(!w)return;if(txOn())txAdd(w,g>=3);if(!practice&&!LOOP){logReview(w,g>=2)}if(BLK&&!practice&&g==1)BLK.miss=true;combo=g>=2?combo+1:0;comboHit=[10,25,50,100].includes(combo);if(comboHit)toast(`${combo} in a row!`);if(!practice&&!LOOP){S.cards[w]=next(S.cards[w],g);pushCard(w);if(g==1)MISS.add(w);else MISS.delete(w)}if(practice&&DG){if(g==1)DG.soon.push({w,at:DG.n+2});while(Q.length<2){const x=dgNext();if(!x)break;Q.push(x)}done++}else if(practice){const n=Q.length;Q.splice(g==1?Math.min(2,n):n<2?n:(n/2|0)+(Math.random()*(n-(n/2|0)+1)|0),0,w);done++}else if(g==1)Q.push(w);else done++;if(!Q.length&&!practice&&!blkN())Q=dueList();if(!Q.length&&!practice&&BLK&&S.set.bloop&&BLK.miss){Q=shuf(BLK.w.filter(x=>S.cards[x]));BLK.miss=false;BLK.pass++;LOOP=true;toast('Round '+BLK.pass)}shown=false;trOpen=0;quiz=Q[0]?buildQuiz(Q[0]):null;addXP(1);save();renderCard()}
$('fc').addEventListener('input',e=>{if(e.target.id=='ime'&&quiz){quiz.val=e.target.value;imeDraw();return}});
$('fc').addEventListener('keydown',e=>{if(e.target.id=='ime'&&quiz){const q=quiz;
  if(/^[1-9]$/.test(e.key)&&q.val&&!(+e.key<=5&&/[a-zü]$/i.test(q.val))){e.preventDefault();imePick(+e.key-1);return}
  if(e.key==' '&&q.val){e.preventDefault();imePick(0);return}
  if(e.key=='Enter'){e.preventDefault();if(q.val&&imePick(0))return;icheck();return}
  if(e.key=='Backspace'&&!e.target.value&&q.comp.length){e.preventDefault();q.comp.pop();imeDraw();return}
  return}});
$('fc').addEventListener('change',e=>{if(e.target.id=='fmode'){const was=curMode();S.set.mode=e.target.value;save();if(txOn()){drillT=null;startCards();return}if(['speed','listen'].includes(curMode())||['speed','listen'].includes(was)){if(practice&&drillT&&curMode()!='speed'){startDrill();return}startCards();return}quiz=Q[0]&&!shown?buildQuiz(Q[0]):quiz;renderCard()}});
$('fc').addEventListener('click',e=>{
 if(e.target.closest('#fctx')&&quiz&&!shown){quiz.ctxOn=true;renderCard();return}
 if(e.target.closest('#ftr')){const c=cardOf(Q[0]);if(c)trOpen=trNext(c);renderCard();return}
 if(e.target.closest('#hwh')&&quiz?.mode=='write'){quiz.hint=true;quiz.miss+=2;HW?.showOutline();e.target.closest('#hwh').disabled=true;return}
 if(e.target.closest('#hwx')&&quiz?.mode=='write'){quiz.gave=true;hwDone(false);return}
 if(quiz?.mode=='write'&&!shown&&e.target.closest('.card'))return;
 if(e.target.closest('#show')||!shown&&$('show')&&e.target.closest('.card')&&!e.target.closest('button,a,input,textarea,[data-say],#ftr,.w')){shown=true;renderCard();if(Q[0])revSay();return}
 const o=e.target.closest('[data-o]');if(o){pick(+o.dataset.o);return}
 const bb=e.target.closest('[data-bb]');if(bb&&quiz&&!shown){const i=+bb.dataset.bb;if(!quiz.bank[i].u){quiz.bank[i].u=true;quiz.ans.push(i);renderCard()}return}
 const ba=e.target.closest('[data-ba]');if(ba&&quiz&&!shown){const i=quiz.ans.splice(+ba.dataset.ba,1)[0];quiz.bank[i].u=false;renderCard();return}
 if(e.target.closest('#fhint')&&quiz&&!shown){quiz.hint=!quiz.hint;renderCard();return}
 if(e.target.closest('#spgo')){SP={state:'run',score:0,wrong:[],end:Date.now()+60000,it:spItem()};renderSpeed();return}
 const sp=e.target.closest('[data-sp]');if(sp){spPick(+sp.dataset.sp);return}
 {const t=e.target.closest('[data-tx]');if(t){if(t.dataset.tx=='s'){if(!txOn()){drillT=['x:'];startDrill()}}else if(txOn()){drillT=null;startCards()}return}}
 if(e.target.closest('#ichk')&&quiz){icheck();return}
 const ip=e.target.closest('[data-ip]');if(ip&&quiz){imePick(+ip.dataset.ip);return}
 const ic=e.target.closest('[data-ic]');if(ic&&quiz&&!shown){quiz.comp.splice(+ic.dataset.ic,1);imeDraw();$('ime')?.focus();return}
 if(e.target.closest('#bchk')&&quiz){quiz.picked=quiz.ans.map(i=>quiz.bank[i].t).join('');shown=true;renderCard();speak(quiz.zh,.8);return}
 const g=e.target.closest('[data-g]');if(g)grade(+g.dataset.g);const s=e.target.closest('[data-say]');if(s&&!e.target.closest('.w'))speak(s.dataset.say,.7)});
$('fc').addEventListener('click',e=>{if(!HF||curMode()!='listen')return;const ld=e.target.closest('[data-ld]')?.dataset.ld;if(ld){S.set.ld=ld;save();HF.redo=!!HF.it;const on=HF.on;hfStop();if(HF.it)HF.it=hfItem(HF.it.w);HF.ph='q';on?hfPlay():hfDraw();return}if(e.target.closest('#hfau')){auFetch(true);return}if(e.target.closest('#hfr')){hfReplay();return}if(e.target.closest('#hfp'))hfToggle();else if(e.target.closest('#hfn,#hfc'))hfAdvance()});
$('fc').addEventListener('click',e=>{const m=e.target.closest('.card.fx .mean,.card.fx .cb,.card.fx>.mute')||e.target.closest('.mell')?.previousElementSibling;if(m&&!m.closest('#ftr'))m.classList.toggle('open')},true);
let sw=null;
$('fc').addEventListener('pointerdown',e=>{const cd=e.target.closest('.card.fx.rev');if(!cd||e.target.closest('button'))return;sw={x:e.clientX,y:e.clientY,cd,dx:0,on:false,id:e.pointerId}});
$('fc').addEventListener('pointermove',e=>{if(!sw||e.pointerId!=sw.id)return;const dx=e.clientX-sw.x,dy=e.clientY-sw.y;
 if(!sw.on){if(Math.abs(dy)>12&&Math.abs(dy)>Math.abs(dx)){sw=null;return}if(Math.abs(dx)<10)return;sw.on=true;sw.cd.classList.add('drag');try{sw.cd.setPointerCapture(e.pointerId)}catch(_){}}
 sw.dx=dx;sw.cd.style.transform=`translateX(${dx}px) rotate(${dx/30}deg)`;const a=Math.min(1,Math.abs(dx)/110);sw.cd.style.boxShadow=`inset 0 0 0 ${3*a}px ${dx>0?'#2f9e5a':'#d93a2f'}`});
const swEnd=e=>{if(!sw)return;const {cd,dx,on}=sw;sw=null;if(!on)return;cd.classList.remove('drag');
 if(Math.abs(dx)>90){cd.style.transform=`translateX(${dx>0?120:-120}vw) rotate(${dx>0?12:-12}deg)`;setTimeout(()=>grade(dx>0?3:1),160)}else{cd.style.transform='';cd.style.boxShadow=''}};
$('fc').addEventListener('pointerup',swEnd);$('fc').addEventListener('pointercancel',swEnd);
function fcKey(e){if(HF&&curMode()=='listen'){if(e.target.closest?.('.spd')&&e.key.startsWith('Arrow'))return;if(['ArrowRight','Enter'].includes(e.key)){e.preventDefault();hfAdvance()}else if(e.key=='ArrowLeft'){e.preventDefault();hfReplay()}else if(e.key==' '||e.key=='Escape'||e.key=='p'){e.preventDefault();document.activeElement?.blur?.();hfToggle()}return}if(SP&&SP.state=='run'&&curMode()=='speed'){if(/^[1-4]$/.test(e.key))spPick(+e.key-1);return}
 if(!Q[0]||!quiz)return;
 if(quiz.flip){if(e.repeat)return;if(!shown&&[' ','Enter','ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();shown=true;renderCard();revSay()}else if(shown){if(e.key=='1'||e.key=='ArrowLeft')grade(1);else if(e.key=='2'||e.key=='ArrowRight'||e.key=='Enter'){e.preventDefault();grade(3)}}return}
 if(quiz.mode=='write'){if(shown&&e.key=='Enter'){e.preventDefault();grade(quiz.g)}return}
 if(quiz.mode=='ime'){if(shown&&e.key=='Enter'){e.preventDefault();grade(imeRight(quiz)?3:1)}return}
 if(quiz.mode=='build'||quiz.mode=='buildc'){if(e.key=='Enter'){e.preventDefault();if(!shown)$('bchk')?.click();else if(shown)grade(quiz.picked===quiz.tgt?3:1)}else if(e.key=='Backspace'&&!shown&&quiz.ans.length){const i=quiz.ans.pop();quiz.bank[i].u=false;renderCard()}return}
 if(quiz.mode=='recall'){if(!shown&&(e.key==' '||e.key=='Enter')){e.preventDefault();shown=true;renderCard();revSay()}else if(shown&&quiz.flip){if(e.key=='1'||e.key=='ArrowLeft')grade(1);else if(e.key=='2'||e.key=='ArrowRight'||e.key=='Enter')grade(3)}else if(shown&&/^[1-4]$/.test(e.key))grade(+e.key);return}
 if(!shown&&/^[1-4]$/.test(e.key))pick(+e.key-1);else if(shown&&(e.key=='Enter'||e.key==' ')){e.preventDefault();grade(quiz.picked==quiz.ans?3:1)}}


/* Phone: the flip card grows down to the grade buttons, so examples are not cut off with empty space below. */
function fitCard(){const c=$('fc').querySelector('.card.fx');if(!c)return;if(innerWidth>600){c.style.height='';return}
 const r=c.getBoundingClientRect(),last=$('fc').lastElementChild,below=Math.max(90,last&&last!=c?last.getBoundingClientRect().bottom-r.bottom:0);
 c.style.height=Math.max(300,Math.floor(innerHeight-(r.top+scrollY)-below-14))+'px'}
function sessCls(){document.documentElement.classList.toggle('insess',location.hash=='#cards'&&done>0&&Q.length>0);document.documentElement.classList.toggle('vw',location.hash=='#words')}
new MutationObserver(()=>{sessCls();fitCard()}).observe($('fc'),{childList:true});
addEventListener('resize',fitCard);addEventListener('hashchange',()=>{sessCls();requestAnimationFrame(fitCard)});sessCls();
