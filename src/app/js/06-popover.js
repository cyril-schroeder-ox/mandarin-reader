/* ---------- popover ---------- */
const pop=$('pop');let popW=null,popEl=null,pinned=false,hideT=null,showT=null;
/* Used in: the most common dictionary words that contain this character or word, shown only on tap. */
/* The word a pop-up was opened from (the flashcard's word): its row inside an expression splits further instead of reopening it. */
let popFrom='';
const UIC=new Map();
function usedIn(w,skip){const ck=w+'|'+(skip||'');if(UIC.has(ck))return UIC.get(ck);const r=usedIn0(w,skip);UIC.set(ck,r);return r}
function usedIn0(w,skip){const out=[];for(const [k,e] of D){if(k.length>w.length&&k.length<=4&&k!=skip&&k.includes(w)&&e.r!=null&&!isName(k))out.push([e.r,k])}return out.sort((a,b)=>a[0]-b[0]).slice(0,4).map(x=>x[1])}
/* Short combinations like a printed flashcard: written phrases for HSK 1-2 words (USES), otherwise common words containing it, topped up from USES (src/build/mkuses.py). */
let USES={};
/* Phrases from the examples (我的爱好) are not dictionary words: their pinyin and English come from uses.json. */
let PHR=null;const phr=k=>{if(!PHR){PHR=new Map();for(const a of Object.values(USES))for(const x of a)PHR.set(x[0],x)}return PHR.get(k)};
/* An expression opens on the words inside it first (我的爱好 → 我 的 爱好), and a two-character word on its characters. */
function subSeg(w){const out=[];let i=0;while(i<w.length){let L=Math.min(4,w.length-i);for(;L>1;L--){const x=w.slice(i,i+L);if(x!=w&&D.has(x))break}out.push(w.slice(i,i+L));i+=L}return out}
function usesOf(w,skip,max=4){const d=usedIn(w,skip).map(k=>[k,pyOf(k).replace(/\s+/g,'\u00a0'),short(meanOf(k))]),u=(USES[w]||[]).filter(x=>x[0]!=skip),out=[],seen=new Set();
 for(const x of w.length>1?[...u,...d]:[...d,...u])if(!seen.has(x[0])&&out.length<max){seen.add(x[0]);out.push(x)}return out}
/* Pinyin written as words (tǐyù, Xī'ān); \u00a0 joins the syllables of one word inside a phrase. */
function pyJoin(p){return String(p).split(' ').map(x=>x.split('\u00a0').map((y,i)=>`<span class="t${tone(y)}">${i&&/^[aoe]/.test(y.normalize('NFD'))?"'":''}${esc(y.normalize('NFC'))}</span>`).join('')).join(' ')}
function popHTML(w,sen){
 const e=D.get(w),gl=cur?.gl;const st=status(w);
 const forms=e?e.f.map((f,k)=>[f[0],richF(e)[k].length?richF(e)[k]:[{g:f[1],n:''}]]):(gl&&gl[w]?[[gl[w][0],[{g:gl[w][1],n:''}]]]:phr(w)?[[phr(w)[1].replace(/\u00a0/g,' '),[{g:phr(w)[2],n:''}]]]:[[pyOf(w),[{g:meanOf(w),n:''}]]]);
 const chars=[...w].filter(c=>HAN.test(c));
 const card=S.cards[w],nm=!card&&isName(w,gl),ph=!e&&!CH.has(w)&&!!phr(w);const seen=new Set([...PS,popFrom]);const parts=chars.length>2?subSeg(w).flatMap(x=>seen.has(x)&&x.length>1?(x.length>2&&subSeg(x).length>1?subSeg(x):[...x]):[x]):[];const byW=parts.length>1&&parts.some(x=>x.length>1);
 return `<div class="ph"><span class="hz" lang="zh-CN">${esc(w)}</span><button class="icon" data-say="${esc(w)}" aria-label="Listen">${SPK}</button>${e?.lv?`<span class="lvl">HSK ${e.lv>=7?'7–9':e.lv}</span>`:''}<span class="lvl">${ph?'Phrase':nm?'Name':st=='new'?'New':st=='learn'?'Learning':'Known'}</span></div>
 <div class="mean">${forms.map(f=>`<div><span class="py">${pyHTML(f[0])}</span><br>${f[1].map(x=>`${esc(x.g)}${x.n?`<span class="snn"> · ${esc(x.n)}</span>`:''}`).join('; ')}</div>`).join('')}</div>
 ${gl&&gl[w]&&e?`<div class="mute">In this text: ${esc(gl[w][1])}</div>`:''}
 ${chars.length==1&&CH.get(w)?.h?`<div class="ety">${esc(CH.get(w).h)}</div>`:''}
 ${byW?`<div class="chs" style="--cw:${Math.max(...parts.map(x=>x.length))}">${parts.map(x=>`<div class="ch chw" data-chr="${esc(x)}" role="button" tabindex="0"><span class="c" lang="zh-CN">${esc(x)}</span><div><span class="py">${pyHTML(pyOf(x))}</span> · ${esc(short(meanOf(x)))}</div></div>`).join('')}</div>`:chars.length>1?`<div class="chs">${chars.map((c,ci)=>{const x={...(CH.get(c)||{}),...(chars.length>1?charGl(c,w,ci):{})};return `<div class="ch"${chars.length>1?` data-chr="${esc(c)}" role="button" tabindex="0" aria-label="${esc(c)} on its own"`:''}><span class="c" lang="zh-CN">${esc(c)}</span><div><span class="${'t'+tone(x.p||'')}">${esc(x.p||'')}</span> · ${esc(x.d||'')}${x.h?`<small>${esc(x.h)}</small>`:''}<small>${KC.has(c)?'You know this character':'New character'}</small></div></div>`}).join('')}</div>`:''}
 ${(()=>{const ui=HAN.test(w)?usesOf(w,PS[PS.length-1]):[];return ui.length?`<div class="uin"><button class="btn ghost sm" data-act="uin" aria-expanded="false">Used in</button><div class="uil" ${innerWidth<=600?'':'hidden'}>${ui.map(([k,py,en])=>`<div class="ur" data-chr="${esc(k)}" role="button" tabindex="0"><span class="uz" lang="zh-CN">${esc(k)}</span> <span class="py">${pyJoin(py)}</span> <span class="ue">${esc(en)}</span></div>`).join('')}</div></div>`:''})()}
 <div class="pfoot">
 ${nm||ph?'':`<div class="acts">${card?`<button class="btn ghost" data-act="uncard">Remove from flashcards</button>`:`<button class="btn red" data-act="card">Add to flashcards</button>`}${st!='known'||card?`<button class="btn ghost" data-act="know">I know this</button>`:`<button class="btn ghost" data-act="unknow">I don't know this</button>`}</div>`}
 ${sen!=null?`<div class="sbox"><div class="row"><b style="flex:1">This sentence</b><button class="icon" data-act="ssay" aria-label="Listen to sentence">${SPK}</button><button class="btn ghost" data-act="str" style="min-height:40px;padding:6px 12px">Translate</button><button class="btn ghost" data-act="${S.cards[cur.s[sen][0]]?'sun':'scard'}" style="min-height:40px;padding:6px 12px">${S.cards[cur.s[sen][0]]?'Remove card':'Add card'}</button>${sample?`<button class="btn ghost" data-act="sx" style="min-height:40px;padding:6px 12px">Explain</button>`:''}</div><div class="out" id="sout"></div></div>`:''}</div>`;
}
let ptr=null;addEventListener('pointermove',e=>{ptr={x:e.clientX,y:e.clientY}},{passive:true});addEventListener('pointerdown',e=>{ptr={x:e.clientX,y:e.clientY}},{passive:true});addEventListener('keydown',()=>{ptr=null},{passive:true});
function showPop(el,pin){
 clearTimeout(hideT);PS=[];popFrom=el.closest('[data-from]')?.dataset.from||'';
 const w=el.dataset.w;popEl?.classList.remove('act');popEl=el;popW=w;el.classList.add('act');
 const sen=el.closest('.sen');popSen=sen?+sen.dataset.i:null;
 pop.innerHTML=POPX+popHTML(w,popSen);pop.classList.add('on');document.documentElement.classList.toggle('popon',innerWidth<=600);pinned=pin;pop.scrollTop=0;if(innerWidth<=600&&!history.state?.pop){history.pushState({pop:1},'');popH=1}
 if(innerWidth>600){const rs=[...el.getClientRects()],r=(ptr&&rs.find(x=>ptr.x>=x.left-2&&ptr.x<=x.right+2&&ptr.y>=x.top-4&&ptr.y<=x.bottom+4))||rs[0]||el.getBoundingClientRect(),ph=pop.offsetHeight,pw=pop.offsetWidth;
  let top=r.bottom+8;if(top+ph>innerHeight-8&&r.top-ph-8>8)top=r.top-ph-8;top=Math.max(8,Math.min(top,innerHeight-ph-8));
  let left=Math.max(8,Math.min(r.left,innerWidth-pw-8));pop.style.top=top+'px';pop.style.left=left+'px'}
}
let popSen=null,PS=[];
const POPX='<button class="icon popx" id="popx" aria-label="Close"><svg viewBox="0 0 24 24" width="16" height="16" style="fill:none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';
/* A character inside a word opens its own pop-up (to add 王 from 小王), with a way back to the word. */
/* PS is the trail of pop-ups opened from inside pop-ups (小王 → 王 → 国王); ‹ steps back one. */
function drawPop(c){popW=c;pinned=true;pop.scrollTop=0;pop.innerHTML=POPX+(PS.length?`<button class="btn ghost popb" data-act="back" lang="zh-CN">‹ ${esc(PS[PS.length-1])}</button>`:'')+popHTML(c,popSen)}
/* On phones each level is a history entry, so Android back steps up one level, like ‹ and a sideways swipe. */
let popH=0;
function showChar(c){PS.push(popW);drawPop(c);if(popH){history.pushState({pop:1},'');popH++}}
function showBase(){if(!PS.length)return;drawPop(PS.pop());if(popH>1){popBack=true;history.back();popH--}}
let popT=null;pop.addEventListener('touchstart',e=>{const t=e.touches[0];popT=e.touches.length==1?{x:t.clientX,y:t.clientY}:null},{passive:true});
pop.addEventListener('touchend',e=>{if(!popT)return;const t=e.changedTouches[0],dx=t.clientX-popT.x,dy=t.clientY-popT.y;popT=null;if(Math.abs(dx)>70&&Math.abs(dy)<Math.abs(dx)/2){if(PS.length)showBase();else hidePop()}},{passive:true});
/* On phones the pop-up is a full screen with its own history entry, so Android back closes it. */
let popBack=false;addEventListener('popstate',()=>{if(popBack){popBack=false;return}if(!pop.classList.contains('on'))return;if(PS.length&&popH>1){popH--;drawPop(PS.pop())}else{popH=0;hidePop(true)}});
function hidePop(fromBack){if(!fromBack&&popH>0&&history.state?.pop){popBack=true;history.go(-popH)}popH=0;pop.classList.remove('on');document.documentElement.classList.remove('popon');popEl?.classList.remove('act');popEl=null;popW=null;pinned=false}
const fine=matchMedia('(hover:hover) and (pointer:fine)');
document.addEventListener('pointerover',e=>{
 if(!fine.matches||pinned)return;const el=e.target.closest('#txt .w, #rt .w, #fc .w, #fc .ur, #cmpo .w');
 if(el){clearTimeout(hideT);clearTimeout(showT);showT=setTimeout(()=>showPop(el,false),pop.classList.contains('on')?90:250)}
});
document.addEventListener('pointerout',e=>{
 if(!fine.matches||pinned)return;const el=e.target.closest('#txt .w, #rt .w, #fc .w, #fc .ur, #cmpo .w, #pop');
 if(el&&!el.contains(e.relatedTarget)&&!e.relatedTarget?.closest?.('#pop')){clearTimeout(showT);hideT=setTimeout(hidePop,110)}
});
pop.addEventListener('pointerenter',()=>clearTimeout(hideT));
document.addEventListener('click',e=>{
 const w=e.target.closest('#txt .w, #rt .w, #fc .w, #fc .ur, #cmpo .w');
 if(w){if(pinned&&popEl==w){hidePop();return}showPop(w,true);return}
 const nl=e.target.closest('#nl button');
 if(nl){const el=[...document.querySelectorAll('#txt .w')].find(x=>x.dataset.w==nl.dataset.w);if(el){el.scrollIntoView({block:'center',behavior:'smooth'});setTimeout(()=>showPop(el,true),250)}return}
 if(!e.composedPath().includes(pop)&&pop.classList.contains('on'))hidePop();
});
document.addEventListener('keydown',e=>{
 if(e.key=='Escape'){hidePop();$('hi').classList.remove('on');if(isSpeaking())stopSpeak()}
 if(e.key=='Enter'&&e.target.matches?.('#txt .w, #rt .w, #fc .w, #fc .ur, #cmpo .w'))showPop(e.target,true);
 if(e.key=='Enter'&&e.target.matches?.('#pop [data-chr], #pop .ur'))e.target.click();
 if(location.hash=='#cards'&&!e.target.matches('input,textarea'))fcKey(e);
});
pop.addEventListener('click',async e=>{
 if(e.target.closest('#popx')){hidePop();return}
 const s=e.target.closest('[data-say]');if(s){speak(s.dataset.say,.7);return}
 const chr=e.target.closest('[data-chr]');if(chr){showChar(chr.dataset.chr);return}
 const a=e.target.closest('[data-act]')?.dataset.act;if(!a)return;if(a=='back'){showBase();return}if(a=='uin'){const b=e.target.closest('[data-act]'),l=b.nextElementSibling;l.hidden=!l.hidden;b.setAttribute('aria-expanded',String(!l.hidden));b.classList.toggle('on',!l.hidden);return}const w=popW;
 const sen=popSen!=null?cur.s[popSen]:null;
 if(a=='card'){addCard(w,sen?.[0],sen?.[1])}
 if(a=='uncard'){delCard(w)}
 if(a=='scard'&&sen){addSent(sen[0],sen[1],cur.id)}
 if(a=='sun'&&sen){delCard(sen[0])}
 if(a=='know'){if(S.cards[w]){S.cards[w].ivl=Math.max(21,S.cards[w].ivl);S.cards[w].due=Date.now()+21*DAY;pushCard(w)}else{KW.add(w);kStamp(w,1);if(w.length==1){KC.add(w);lvCheck()}}save()}
 if(a=='unknow'){KW.delete(w);kStamp(w,0);if(w.length==1)KC.delete(w);save()}
 if(a=='ssay'){speak(sen[0],.85*zr());return}
 if(a=='str'){$('sout').textContent=sen[1];return}
 if(a=='sx'){explain(sen[0]);return}
 const el=popEl,stack=[...PS];const idx=el?[...document.querySelectorAll('#txt .w')].indexOf(el):-1;
 if(stack.length&&idx<0){drawPop(w);return}
 renderRead();const n=document.querySelectorAll('#txt .w')[idx];if(n){showPop(n,true);if(stack.length){PS=stack;drawPop(w)}}else hidePop();
});
async function explain(zh){
 const o=$('sout');o.textContent='Thinking…';
 const known=[...KW].slice(0,0);
 try{const r=await sample(`You are a patient Mandarin tutor. A beginner (knows about ${KC.size} characters) is reading this sentence:\n${zh}\nExplain it briefly: first a natural English translation, then go through it word by word (word, pinyin, meaning in this context), then name any grammar pattern in one or two sentences. Plain text only, no Markdown, under 150 words.`,{modelTier:'quick',onText:({text})=>{o.textContent=text}});o.textContent=r.text}
 catch(err){o.textContent=err?.code=='rate_limited'?'Too many requests right now. Try again in a minute.':'Explanations are not available here.'}
}

$('pym').addEventListener('click',e=>{const m=e.target.dataset.m;if(m){S.set.py=m;save();renderRead()}});
$('trc').addEventListener('change',e=>{S.set.tr=e.target.checked;save();renderRead()});
const FONTS={song:['Noto Serif SC'],hei:['Noto Sans SC'],kai:['Du Kai'],xing:['Du Xing'],cao:['Du Cao']};
function applyFont(){const k=FONTS[S.set.font]?S.set.font:'song',[f,u]=FONTS[k];
 if(u&&!document.querySelector(`link[data-f="${k}"]`)){const l=document.createElement('link');l.rel='stylesheet';l.href=u;l.dataset.f=k;document.head.appendChild(l)}
 document.documentElement.style.setProperty('--zh',`"${f}","Noto Serif SC",serif`);$('fnt').value=k}
const FS=[.85,1,1.15,1.3,1.5,1.75,2];function applyFs(){const v=FS.includes(S.set.fs)?S.set.fs:1;document.documentElement.style.setProperty('--fs',v);$('fsz').children[0].disabled=v==FS[0];$('fsz').children[1].disabled=v==FS[FS.length-1]}
$('fsz').addEventListener('click',e=>{const d=+e.target.closest('[data-d]')?.dataset.d;if(!d)return;const i=Math.max(0,FS.indexOf(S.set.fs));S.set.fs=FS[Math.min(FS.length-1,Math.max(0,(FS.includes(S.set.fs)?i:1)+d))];save();applyFs()});
$('fnt').addEventListener('change',e=>{S.set.font=e.target.value;save();applyFont()});
applyFont();
let CZ=null,LO=null;
function startCloze(){const t=cur;let ws=unknownInText(t);
 if(ws.length<4){const extra=shuf([...new Set(t.s.flatMap(([zh])=>seg(zh,t.gl)).filter(w=>HAN.test(w)&&w.length>1&&!ws.includes(w)))]);ws=ws.concat(extra.slice(0,6-ws.length))}
 ws=new Set(ws.slice(0,12));const g=[],at={};
 t.s.forEach(([zh],i)=>{const k={};seg(zh,t.gl).forEach(w=>{if(!HAN.test(w))return;k[w]=(k[w]??-1)+1;})});
 t.s.forEach(([zh],i)=>{let n=-1;seg(zh,t.gl).forEach(w=>{if(!HAN.test(w)||status(w)=='p')return;n++;if(ws.has(w)){at[i+':'+n]=g.length;g.push({w,f:null})}})});
 CZ={id:t.id,g,at,bank:shuf(g.map(x=>x.w)),sel:0,done:false,k:{}};renderRead()}
$('drl').addEventListener('click',()=>{drillT=[cur.id];pendingDrill=true;if(curMode()=='speed'){S.set.mode='mix';save()}location.hash='#cards'});
$('lof').addEventListener('click',()=>{if(LO==cur.id){LO=null;renderRead();return}LO=cur.id;CZ=null;renderRead();stopSpeak();speak(cur.s.map(x=>x[0]),.8*zr(),1)});
$('clz').addEventListener('click',()=>{LO=null;if(CZ){CZ=null;renderRead()}else startCloze()});
$('czchk').addEventListener('click',()=>{if(!CZ)return;CZ.done=true;const ok=CZ.g.filter(g=>g.f==g.w).length;if(ok)addXP(1);save();renderRead()});
$('czagain').addEventListener('click',()=>startCloze());
$('czbank').addEventListener('click',e=>{const b=e.target.closest('[data-cb]');if(!b||!CZ||CZ.done)return;let i=CZ.g[CZ.sel]&&!CZ.g[CZ.sel].f?CZ.sel:CZ.g.findIndex(g=>!g.f);if(i<0)return;CZ.g[i].f=b.dataset.cb;const nx=CZ.g.findIndex(g=>!g.f);CZ.sel=nx<0?i:nx;renderRead()});
$('txt').addEventListener('click',e=>{const b=e.target.closest('[data-gi]');if(!b||!CZ||CZ.done)return;const i=+b.dataset.gi;if(CZ.g[i].f){CZ.g[i].f=null}CZ.sel=i;renderRead()});
$('lsn').addEventListener('click',()=>{if($('lsn').textContent=='Stop'||isSpeaking()){stopSpeak();return}speak(cur.s.map(x=>x[0]),.8*zr(),1)});
const skipped=new Set();
function openText(id){S.set.cur=id;save();renderRead();scrollTo(0,0)}
$('nxt').addEventListener('click',()=>{if(hp<hist.length-1){hp++;return openText(hist[hp])}
 skipped.add(cur.id);const seen=new Set(hist);let r=recommend().filter(t=>t.id!=cur.id);let t=r.find(t=>!skipped.has(t.id)&&!seen.has(t.id))||r.find(t=>!skipped.has(t.id));if(!t){skipped.clear();skipped.add(cur.id);t=r[0]}if(t)openText(t.id)});
$('tno').addEventListener('change',()=>{const a=allTexts(),n=Math.round(+$('tno').value);if(n>=1&&n<=a.length&&a[n-1].id!=cur.id)openText(a[n-1].id);else $('tno').value=a.findIndex(t=>t.id==cur.id)+1});
$('tno').addEventListener('keydown',e=>{if(e.key=='Enter')e.target.blur()});
$('prv').addEventListener('click',()=>{if(hp>0){hp--;openText(hist[hp])}});

