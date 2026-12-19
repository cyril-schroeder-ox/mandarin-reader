function hfPoke(){HF&&(HF.jump=true);try{AU.el2&&AU.el2.pause()}catch(e){}try{speechSynthesis.cancel()}catch(e){}try{tts&&tts.stop&&tts.stop()}catch(e){}wakeR&&wakeR()}
function hfStop(){if(!HF)return;HF.on=false;HF.tok++;hfPoke();try{AU.el&&AU.el.pause()}catch(e){}try{wlock&&wlock.release()}catch(e){}wlock=null}
const hfMean=w=>mean3(w).split(/;\s*/).slice(0,2).join(', ');
const enSay=t=>t.replace(/\([^)]*\)|\[[^\]]*\]/g,'').replace(/\bsb\b/g,'somebody').replace(/\bsth\b/g,'something').replace(/°C/g,' degrees Celsius').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ').replace(/\s([,.;!?])/g,'$1').replace(/^[\s,;]+|[\s,;]+$/g,'');
const HOW='How would you say:',ASIN='比如说';
function hfPool(){let ws=practice&&drillT?drillPool(drillT):dueList();if(!ws.length)ws=Object.keys(S.cards).sort((a,b)=>S.cards[a].due-S.cards[b].due).slice(0,30);return shuf([...ws])}
function hfItem(w){const c=cardOf(w),sent=c.s||S.set.pyu=='s'&&c.zh&&c.en,dir=S.set.ld||'e';
 const zh=sent?c.zh:w,en=sent?c.en:hfMean(w);const nz=[...zh].length,ne=en.split(/\s+/).length;
 if(dir=='e')return {w,c,sent,dir,q:[[HOW,'en'],[enSay(en),'en']],a:[[zh,'zh']],wait:Math.min(10000,1500+nz*600)};
 return {w,c,sent,dir,q:sent||!c.zh?[[zh,'zh']]:[[w,'zh',700],[ASIN,'zh'],[c.zh,'zh']],a:[[enSay(en),'en']],wait:Math.min(9000,1500+ne*350+(sent?nz*120:0))}}
function hfNext(){if(HF.redo&&HF.it){HF.redo=false;return HF.it}const w=practice&&DG?dgNext():(HF.pool.length||(HF.pool=hfPool()),HF.pool.shift());return w&&cardOf(w)?hfItem(w):null}
async function hfLoop(tok){const live=()=>HF&&HF.on&&tok==HF.tok;
 while(live()){const it=hfNext();if(!it){HF.on=false;hfDraw();return}HF.it=it;HF.jump=false;HF.ph='q';hfDraw();
  for(const [t,l,g] of it.q){if(HF.jump)break;await sayP(t,l);if(!live())return;if(!HF.jump)await nap(g||300)}
  if(!HF.jump)await nap(it.wait);if(!live())return;HF.jump=false;HF.ph='a';hfDraw();
  for(const [t,l] of it.a){if(HF.jump)break;await sayP(t,l);if(!live())return}
  if(!HF.jump)await nap(900);if(!live())return}}
async function hfPlay(){auUnlock();HF.on=true;HF.tok++;if(AU.state!='ok')try{wlock=await navigator.wakeLock?.request('screen')}catch(e){}hfDraw();hfMS();hfLoop(HF.tok)}
function hfMS(){const ms=navigator.mediaSession;if(!ms)return;try{ms.playbackState=HF&&HF.on?'playing':'paused';ms.setActionHandler('play',()=>{if(HF&&!HF.on)hfToggle()});ms.setActionHandler('pause',()=>{if(HF&&HF.on)hfToggle()});ms.setActionHandler('nexttrack',()=>hfAdvance());if(HF&&HF.it&&window.MediaMetadata)ms.metadata=new MediaMetadata({title:HF.ph=='a'||HF.it.dir=='z'?HF.it.w:'中文',artist:'Hands-free'})}catch(e){}}
function hfToggle(){if(!HF)return;if(HF.on){HF.redo=true;hfStop();hfDraw();hfMS()}else hfPlay()}
async function hfReplay(){if(!HF||!HF.it)return;auUnlock();const it=HF.it;if(HF.on){HF.redo=true;hfStop();hfDraw();hfMS()}const parts=(HF.ph=='a'?[...it.q,...it.a].filter(x=>x[1]=='zh'):it.q).filter(x=>x[0]!=ASIN);for(const [t,l] of parts){if(HF.on)return;await sayP(t,l);await new Promise(r=>setTimeout(r,250))}}
function hfAdvance(){if(!HF)return;auUnlock();if(HF.on)hfPoke();else{if(HF.ph=='q'){HF.ph='a';hfDraw()}else{HF.it=null;HF.redo=false;hfPlay()}}}
function renderHF(){hfStop();HF={on:false,tok:0,pool:hfPool(),it:null,ph:'q'};HF.it=hfNext();HF.redo=!!HF.it;hfDraw();auLoad().then(async i=>{if(!i)return;if(AU.state!='dl')AU.state=(await auHave())?'ok':'';auUI()})}
function hfDraw(){if(spdDrag){spdPend=true;return}const fc=$('fc'),dir=S.set.ld||'e',it=HF.it,a=HF.ph=='a';
 const bar=practice&&drillT?`<div class="row" style="justify-content:space-between;margin-bottom:10px"><span class="mute" lang="zh-CN">∞ ${esc(drillName(drillT))}</span><button class="btn ghost" id="drx" style="min-height:34px;padding:4px 12px">Stop</button></div>`:'';
 const sw=`<span class="seg sm" id="ldir"><button data-ld="e" class="${dir=='e'?'on':''}">EN → 中</button><button data-ld="z" class="${dir=='z'?'on':''}">中 → EN</button></span>`;
 if(!it&&!Object.keys(S.cards).length){fc.innerHTML=modesHTML()+`<div class="card"><h2>No flashcards yet</h2></div>`;return}
 let body='';
 if(it){const zhH=it.sent?`<div class="ctx" lang="zh-CN" style="color:var(--ink)">${esc(it.c.zh)}</div>${sPy(it.c.zh)}`:`<div class="hz" lang="zh-CN" style="font-size:var(--hero)">${esc(it.w)}</div><div class="py" style="font-size:var(--l)">${pyHTML(pyOf(it.w))}</div>${it.c.zh?`<div class="ctx mute" lang="zh-CN">${esc(it.c.zh).split(esc(it.w)).join(`<mark>${esc(it.w)}</mark>`)}</div>`:''}`;
  const enH=`<div style="font-size:var(--l);font-weight:700;max-width:520px;text-align:center">${esc(it.sent?it.c.en:hfMean(it.w))}</div>`;
  body=it.dir=='e'?enH+(a?zhH:''):(it.sent||!it.c.zh?`<div class="ctx" lang="zh-CN" style="color:var(--ink)">${esc(it.sent?it.c.zh:it.w)}</div>`:`<div class="hz" lang="zh-CN" style="font-size:var(--hero)">${esc(it.w)}</div><div class="ctx mute" lang="zh-CN">${esc(it.c.zh).split(esc(it.w)).join(`<mark>${esc(it.w)}</mark>`)}</div>`)+(a?`${it.sent?sPy(it.c.zh):`<div class="py" style="font-size:var(--l)">${pyHTML(pyOf(it.w))}</div>`}${enH}`:'')}
 else body=`<div class="hz" style="font-size:var(--hero)">听</div>`;
 fc.innerHTML=modesHTML()+bar+`<div class="row" style="justify-content:center;margin-bottom:10px">${sw}</div><div class="card hf" id="hfc">${it?`<button class="icon" id="hfr" aria-label="Listen again" style="position:absolute;top:12px;right:12px">${SPK}</button>`:''}${body}</div><div class="row" style="justify-content:center;margin-top:14px"><button class="btn ${HF.on?'ghost':'red'}" id="hfp" style="min-width:120px">${HF.on?'Pause':'Play'}</button><button class="btn ghost" id="hfn" aria-label="Next">${it&&!a?'Answer':'Next'} →</button></div><div class="row" style="justify-content:center;margin-top:12px">${spdHTML()}</div>${auOK()?'<div class="row" style="justify-content:center;margin-top:10px"><button class="btn ghost" id="hfau" hidden></button></div>':''}`;auUI();if(HF.on)hfMS();
 $('drx')?.addEventListener('click',()=>{drillT=null;practice=false;renderHF()})}
