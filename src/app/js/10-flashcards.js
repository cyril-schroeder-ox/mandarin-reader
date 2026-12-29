/* ---------- flashcards (SM-2 style) ---------- */
function addCard(w,zh,en,quiet){if(S.cards[w])return;S.cards[w]={ivl:0,ease:2.5,reps:0,lapses:0,due:Date.now(),add:Date.now(),zh:zh||'',en:en||''};KW.delete(w);pushCard(w);save()}
/* Sentence cards live in S.cards keyed by the sentence, with s:1. */
const isSC=w=>!!S.cards[w]?.s;const wKeys=()=>Object.keys(S.cards).filter(w=>!S.cards[w].s);
function addSent(zh,en,tid){if(S.cards[zh])return;S.cards[zh]={ivl:0,ease:2.5,reps:0,lapses:0,due:Date.now(),add:Date.now(),zh,en:en||'',s:1,tid};pushCard(zh);save()}
function delCard(w){delete S.cards[w];pushCard(w,true);save()}
function next(c,g){
 const x={...c};const now=Date.now();
 if(g==1){if(x.reps>0)x.lapses++;x.reps=0;x.ivl=0;x.ease=Math.max(1.3,x.ease-.2);x.due=now+60e3;return x}
 if(g==2){x.ivl=x.reps==0?.5:Math.max(1,x.ivl*1.2);x.ease=Math.max(1.3,x.ease-.15)}
 if(g==3){x.ivl=x.reps==0?1:x.reps==1?3:x.ivl*x.ease}
 if(g==4){x.ivl=x.reps==0?4:Math.max(x.ivl+1,x.ivl*x.ease*1.3);x.ease+=.15}
 if(g>=3&&x.reps>=2)x.ivl=Math.max(1,x.ivl*ivlMul());
 x.ivl=Math.round(x.ivl*10)/10;x.reps++;x.due=now+x.ivl*DAY-36e5;return x;
}
const fmt=d=>d<1?'12 h':d<30?Math.round(d)+' d':d<365?Math.round(d/30)+' mo':(d/365).toFixed(1)+' y';
let Q=[],shown=false,done=0,quiz=null;
const dueList=()=>Object.keys(S.cards).filter(w=>S.cards[w].due<=Date.now()).sort((a,b)=>S.cards[a].due-S.cards[b].due);
const MODES=[['mix','Mixed'],['mcm','中 → meaning'],['ear','Listen first'],['py','EN → 中 typed'],['write','Write'],['listen','Hands-free']];
const OLDM={gap:'mix',flip:'mcm',recall:'mix',typew:'mix',types:'mix',buildc:'mix',mcw:'mix',build:'mix',tones:'mix',parts:'mix',speed:'mix'};const curMode=()=>OLDM[S.set.mode]||S.set.mode||'mix';
const short=m=>{const p=String(m).split(/;\s*/).filter(x=>x&&!/^(variant|surname|old variant)/.test(x));return (p[0]||String(m)).slice(0,60)};
const shuf=a=>{for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
function pool(w){
 const r=D.get(w)?.r??500;const cand=wKeys().filter(x=>x!=w);
 for(let i=Math.max(0,r-200);i<Math.min(WORDS.length,r+200)&&cand.length<80;i++){const x=WORDS[i];if(x!=w&&HAN.test(x)&&x.length==w.length)cand.push(x)}
 return shuf(cand);
}
const stripT=x=>x.normalize('NFD').replace(/[\u0304\u0301\u030c\u0300]/g,'').normalize('NFC');
function retone(syl,t){const b=stripT(syl);if(t==5||!/[aeiouü]/i.test(b))return b;const mk=['','\u0304','\u0301','\u030c','\u0300'][t];
 let i=b.search(/[ae]/i);if(i<0)i=b.search(/ou/i);if(i<0){for(let j=b.length-1;j>=0;j--)if(/[iouü]/i.test(b[j])){i=j;break}}
 return (b.slice(0,i+1)+mk+b.slice(i+1)).normalize('NFC')}
function toneOpts(w){const syl=String(pyOf(w)).normalize('NFC').split(/\s+/).filter(Boolean);const ans=syl.join(' ');const ts=syl.map(x=>tone(x));const set=new Set([ans]);let guard=0;
 while(set.size<4&&guard++<60){const v=syl.map((x,i)=>{if(ts[i]==5&&Math.random()<.7)return x;return retone(x,1+(Math.random()*4|0))}).join(' ');set.add(v)}
 return {ans,opts:shuf([...set])}}
let PARTS=null;fetch('parts.json').then(r=>r.json()).then(j=>PARTS=j).catch(()=>{});
function partChar(w){const cs=[...w].filter(c=>PARTS?.p[c]);return cs.length?cs.find(c=>!KC.has(c))||cs[Math.random()*cs.length|0]:null}
let UNIT=null,DRC={};
const cardOf=w=>S.cards[w]||(practice?DRC[w]:undefined);
function unitS(w){if(UNIT==null)UNIT=curMode()=='mix'?Math.random()<.5:S.set.pyu=='s';return UNIT&&!!sentFor(w)}
function pickMode(w){UNIT=null;
 if(partOn()||isR(w))return 'comp';if(tpOn())return 'tp';if(gmOn())return 'gm';
 const c=cardOf(w);if(weakOn()&&!c?.s){UNIT=false;return toneWeak(w)?'tones':'mcw'}if(c?.s)return curMode()=='ear'||curMode()=='mix'&&c.reps>0&&Math.random()<.5?'sente':'sent';const n=[...w].length,sn=sentFor(w);let m=curMode();
 if(m=='mix'){if(c.reps==0)return 'recall';const r=Math.random();m=r<.6?'mcm':r<.8?'ear':r<.9&&canWrite(w)?'write':'py'}
 const us=unitS(w);
 if(m=='flip')return us?'flips':'flip';
 if(m=='write')return canWrite(w)?'write':'ime';
 if(m=='py')m='ime';
 if(m=='parts'&&!(PARTS&&partChar(w)))m='mcw';
 if(m=='build')m=!us?'buildw':hanLen(sn[0])<=10&&Math.random()<.5?'buildc':'build';
 return m;
}
const pyLetters=x=>x.normalize('NFD').toLowerCase().replace(/u:|ü/g,'v').replace(/u\u0308/g,'v').replace(/[^a-z]/g,'');
let PYIDX=null;
const rawKey=x=>x.normalize('NFD').toLowerCase().replace(/u:|ü/g,'v').replace(/u\u0308/g,'v').replace(/[^a-z1-5]/g,'');
const toneKey=py=>String(py).normalize('NFC').split(/\s+/).filter(Boolean).map(s=>pyLetters(s)+(pyLetters(s)?tone(s):'')).join('');
function pyIdx(){if(PYIDX)return PYIDX;PYIDX=[];for(const [w,e] of D){if(!HAN.test(w)||w.length>4)continue;const seen=new Set();for(const f of e.f){const k=pyLetters(f[0]),t=toneKey(f[0]);if(k&&!seen.has(t)){seen.add(t);PYIDX.push([k,w,e.r??99999,t])}}}PYIDX.sort((a,b)=>a[2]-b[2]);return PYIDX}
/* Typed pinyin may carry tone numbers (li3, ni3hao3): they narrow the candidates, and then the answer is always offered if its tones fit. */
const toneRe=v=>[...v].map((ch,i)=>/\d/.test(ch)?ch:ch+(/\d/.test(v[i+1]||'')?'':'[1-5]?')).join('');
function imeCands(v,q){const rv=rawKey(v);if(!/\d/.test(rv))return imeCands0(v);const ix=pyIdx(),re=toneRe(rv),ex=new RegExp('^'+re+'$'),pr=new RegExp('^'+re);
 const exact=[],pre=[],seen=new Set();for(const [,w,,t] of ix){if(seen.has(w))continue;if(ex.test(t)){exact.push([w,rv.length]);seen.add(w)}else if(pr.test(t)&&pre.length<20){pre.push([w,rv.length]);seen.add(w)}}
 let out=exact.concat(pre).slice(0,9);
 if(q&&q.tgt){const done0=q.comp.join(''),vv=imeVars(q).filter(x=>x.startsWith(done0)),rem=(vv[0]??q.tgt).slice(done0.length);let hit=null;
  if(rem){for(const [,w,,t] of ix)if(rem.startsWith(w)&&pr.test(t)&&(!hit||w.length>hit[0].length))hit=[w,rv.length];
   if(!hit){const c=rem[0],ps=String(CH.get(c)?.p||'').split('/').map(toneKey);if(ps.some(p=>p&&pr.test(p)))hit=[c,rv.length]}}
  if(hit&&!out.some(x=>x[0]==hit[0])){const at=Math.min(out.length,(q.tgt.length*7+rem.length*3)%9);out.splice(at,0,hit);out=out.slice(0,9)}}
 return out}
function imeCands0(v){v=pyLetters(v);if(!v)return [];const ix=pyIdx();
 const exact=[],pre=[],seen=new Set();for(const [k,w] of ix){if(seen.has(w))continue;if(k==v){exact.push([w,k.length]);seen.add(w)}else if(k.startsWith(v)&&pre.length<20){pre.push([w,v.length]);seen.add(w)}}
 let out=exact.concat(pre);
 if(!out.length){for(let L=v.length-1;L>0&&!out.length;L--){const p=v.slice(0,L);for(const [k,w] of ix)if(k==p&&!out.some(x=>x[0]==w))out.push([w,L])}}
 return out.slice(0,9)}
const hanLen=z=>[...z].filter(ch=>HAN.test(ch)).length;
const unlabel=x=>{const m=x[0].match(/^[^，。！？：]{1,4}：/),n=x[1].match(/^[^:]{1,12}:\s*/);return m&&n?[x[0].slice(m[0].length),x[1].slice(n[0].length)]:x};
function sentFor(w){
 const ok=x=>x&&x[0].includes(w)&&x[1]&&hanLen(x[0])<=22&&hanLen(x[0])>=w.length+2;
 const c=cardOf(w);if(c?.zh&&ok(unlabel([c.zh,c.en])))return unlabel([c.zh,c.en]);
 let best=null;for(const t of allTexts())for(const x0 of t.s){const x=unlabel(x0);if(ok(x)&&(!best||Math.abs(hanLen(x[0])-11)<Math.abs(hanLen(best[0])-11)))best=x}
 return best;
}
function buildTiles(w,chars){
 const [zh,en]=sentFor(w);const words=seg(zh).filter(x=>HAN.test(x));
 const toks=chars?words.join('').split(''):words;const tgt=toks.join('');
 const extra=[];const known=wKeys().concat(WORDS.slice(0,600)).filter(x=>HAN.test(x));
 const src=chars?shuf(pool(w).concat(known).join('').split('')).filter(ch=>HAN.test(ch)):shuf(pool(w).filter(x=>x.length<=2).concat(shuf(known.filter(x=>x.length<=2)).slice(0,40)));
 for(const x of src){if(!tgt.includes(x)&&!extra.includes(x))extra.push(x);if(extra.length==(chars?4:3))break}
 return {zh,en,tgt,bank:shuf([...toks,...extra]).map(t=>({t,u:false})),ans:[]};
}
const FLIPM=['recall','mcm','mcw'];const flipOn=()=>S.set.ans!='c';
function buildQuiz(w){const q=buildQuiz0(w);if(q&&!q.flip&&FLIPM.includes(q.mode)&&flipOn()&&!weakOn())q.flip=1;return q}
function buildQuiz0(w){if(txOn())return txQuiz(w);
 const mode=pickMode(w);if(mode=='sent'||mode=='sente'){const c=cardOf(w);return {mode:'sent',flip:1,zh:c.zh,en:c.en,ear:mode=='sente'}}
 if(mode=='comp')return partQuiz(w);if(mode=='tp')return tpQuiz(w);if(mode=='gm')return gmQuiz(w);
 if(mode=='write')return {mode,chars:[...w],i:0,miss:0,got:[],hint:false};
 if(mode=='ear'){const sn=S.set.pyu=='s'||curMode()=='mix'?sentFor(w):null;return {mode,flip:1,ear:1,zh:sn?sn[0]:w,en:sn?sn[1]:'',es:!!sn}}if(mode=='recall')return {mode};if(mode=='flip')return {mode:'recall',flip:1};if(mode=='flips'){const sn=sentFor(w);return {mode:'recall',flip:1,fs:sn}}
 if(mode=='build'||mode=='buildc')return {mode,...buildTiles(w,mode=='buildc'),picked:null};
 if(mode=='tones'){const t=toneOpts(w);return {mode,ans:t.ans,opts:t.opts,picked:null}}
 if(mode=='parts'){const ch=partChar(w),pt=PARTS.p[ch];const extra=[];const all=shuf(Object.values(PARTS.p).flat());for(const x of all){if(!pt.includes(x)&&!extra.includes(x))extra.push(x);if(extra.length==4)break}
  return {mode,ch,pt,zh:ch,en:'',tgt:pt.slice().sort().join(''),bank:shuf([...pt,...extra]).map(t=>({t,u:false})),ans:[],picked:null}}
 if(mode=='buildw'){const toks=[...w],extra=[];for(const ch of shuf(pool(w).join('').split('').concat(CORDER.slice(0,500)))){if(HAN.test(ch)&&!w.includes(ch)&&!extra.includes(ch))extra.push(ch);if(extra.length==4)break}
  return {mode:'build',zh:w,en:mean3(w),tgt:w,bank:shuf([...toks,...extra]).map(t=>({t,u:false})),ans:[],picked:null}}
 if(mode=='ime'){const sn=sentFor(w),useS=unitS(w);const zh=useS?sn[0]:w;return {mode,zh,en:useS?sn[1]:mean3(w),tgt:[...zh].filter(ch=>HAN.test(ch)).join(''),comp:[],val:'',hint:false}}
 const pl=pool(w);let opts=[],ans;
 if(!weakOn()&&unitS(w)&&(mode=='mcm'||mode=='mcw')){const [zh,en]=sentFor(w);const L=hanLen(zh);
  {const others=shuf(allTexts().flatMap(t=>t.s).map(unlabel).filter(x=>x[1]&&x[0]!=zh&&Math.abs(hanLen(x[0])-L)<=Math.max(3,L*.4)));ans=mode=='mcm'?en:zh;for(const x of others){const v=mode=='mcm'?x[1]:x[0];if(!opts.includes(v)&&v!=ans)opts.push(v);if(opts.length==3)break}}
  return {mode,sent:true,zh,en,ans,opts:shuf([ans,...opts]),picked:null}}
 if(mode=='mcm'){ans=short(meanOf(w));const seen=new Set([ans]),om={};for(const x of pl){const m=short(meanOf(x));if(!seen.has(m)){seen.add(m);opts.push(m);om[m]=x}if(opts.length==3)break}return {mode,ans,opts:shuf([ans,...opts]),picked:null,om}}
 if(mode=='mcw'){ans=w;const same=pl.filter(x=>x.length==w.length);for(const x of [...partners(w),...same,...pl]){if(!opts.includes(x))opts.push(x);if(opts.length==3)break}}
 return {mode,ans,opts:shuf([ans,...opts]),picked:null};
}
let SP=null;
function spItem(){const known=WORDS.slice(0,1500).filter(w=>status(w)=='known'||S.cards[w]);const pool2=known.length>=8?known:WORDS.slice(0,300);
 const w=pool2[Math.random()*pool2.length|0];const opts=[w];for(const x of shuf(pool2.slice())){if(opts.length==4)break;if(!opts.includes(x)&&short(meanOf(x))!=short(meanOf(w)))opts.push(x)}
 return {w,m:short(meanOf(w)),opts:shuf(opts)}}
function renderSpeed(){const fc=$('fc');clearInterval(SP?.iv);
 if(!SP||SP.state=='idle'){SP={state:'idle'};fc.innerHTML=modesHTML()+`<div class="card"><div class="hz" style="font-size:var(--hero)">快</div><h2>60 seconds</h2><p class="mute">Pick the right word for each meaning.${S.g.best60?` Best: ${S.g.best60}`:''}</p><button class="btn red" id="spgo">Start</button></div>`;return}
 if(SP.state=='end'){const nb=SP.score>S.g.best60&&SP.score>0;if(nb){S.g.best60=SP.score;save()}SP.state='over';SP.nb=nb}
 if(SP.state=='over'){fc.innerHTML=modesHTML()+`<div class="card"><div class="big">${SP.score}</div><h2>${SP.nb?'New best!':'Time!'}</h2><p class="mute">${SP.wrong.length?'Missed: '+SP.wrong.map(w=>esc(w)).join(' '):'No mistakes.'}${SP.nb||!S.g.best60?'':` Best: ${S.g.best60}`}</p><button class="btn red" id="spgo">Play again</button></div>`;return}
 spDraw();SP.iv=setInterval(()=>{const left=Math.max(0,SP.end-Date.now());const b=$('sptime');if(b)b.style.width=(left/600)+'%';if(!left){clearInterval(SP.iv);SP.state='end';if(SP.score)addXP(1);renderSpeed()}},200)}
function spDraw(){const it=SP.it;$('fc').innerHTML=modesHTML()+`<div class="card"><span class="combo">${SP.score}</span><div class="sptime"><i id="sptime" style="width:${Math.max(0,SP.end-Date.now())/600}%"></i></div><div style="font-size:var(--l);font-weight:700;max-width:480px;text-align:center">${esc(it.m)}</div></div><div class="opts">${it.opts.map((o,i)=>`<button data-sp="${i}" lang="zh-CN" class="${SP.flash&&o==it.w?'ok':SP.flash&&o==SP.flash?'bad':''}"><small>${i+1}</small>${esc(o)}</button>`).join('')}</div>`}
function spPick(i){if(!SP||SP.state!='run'||SP.lock)return;const it=SP.it,o=it.opts[i];if(o!=it.w)cfAdd(it.w,o);if(o==it.w){SP.score++;SP.it=spItem();SP.flash=null;spDraw()}else{SP.wrong.push(it.w);SP.flash=o;SP.lock=true;spDraw();setTimeout(()=>{SP.lock=false;SP.flash=null;if(SP.state=='run'){SP.it=spItem();spDraw()}},700)}}
