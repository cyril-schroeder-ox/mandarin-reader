/* ---------- hands-free ---------- */
let HF=null,wakeR=null,wlock=null;
let enVoice=null;
function pickEn(){try{const v=speechSynthesis.getVoices().filter(x=>/^en[-_]/i.test(x.lang));const sc=x=>{const n=x.name;let r=/^en[-_](US|GB)/i.test(x.lang)?4:0;if(/premium/i.test(n))r+=12;if(/enhanced|neural|natural|online/i.test(n))r+=8;if(/google/i.test(n))r+=6;if(/samantha|daniel|ava|zoe/i.test(n))r+=3;return r};v.sort((a,b)=>sc(b)-sc(a));enVoice=v[0]||null}catch(e){}}
/* recorded audio: packs of opus clips, cached by the service worker; silence is played as audio so playback survives a locked screen */
const AU={idx:null,packs:{},el:null,state:'',got:0,tot:0};
const fnv=t=>{let h=0x811c9dc5;for(let i=0;i<t.length;i++){h^=t.charCodeAt(i);h=Math.imul(h,16777619)>>>0}return h.toString(16).padStart(8,'0')};
const auOK=()=>SA&&!!window.caches&&!!document.createElement('audio').canPlayType('audio/webm; codecs=opus');
/* Packs are served from the sibling mandarin-reader-audio site; 'audio/' here is only the cache key. */
const AUB=['../mandarin-reader-audio/audio/'];
async function auLoad(){if(AU.idx||!auOK())return AU.idx;try{let r=null;for(const b of AUB){r=await fetch(b+'index.json',{cache:'no-cache'}).catch(()=>null);if(r&&r.ok){AU.base=b;break}}if(!(r&&r.ok))r=await caches.match('audio/index.json');if(r&&r.ok)AU.idx=await r.json()}catch(e){}return AU.idx}
async function auHave(){const i=await auLoad();if(!i)return false;const c=await caches.open('mgr-audio');for(const p of i.packs)if(!(await c.match('audio/'+p.f)))return false;return true}
async function auFetch(force){if(AU.state=='dl'||!auOK())return;const i=await auLoad();if(!i)return;const nc=navigator.connection;if(!force&&nc&&(nc.saveData||nc.type=='cellular'))return;
 AU.state='dl';AU.tot=i.packs.reduce((a,p)=>a+p.n,0);AU.got=0;auUI();const c=await caches.open('mgr-audio');
 try{for(const p of i.packs){const u='audio/'+p.f;if(!(await c.match(u))){const r=await fetch((AU.base||'audio/')+p.f);if(!r.ok)throw 0;await c.put(u,r)}AU.got+=p.n;auUI()}
  await c.put('audio/index.json',new Response(JSON.stringify(i),{headers:{'Content-Type':'application/json'}}));AU.state='ok';for(const k of await c.keys())if(!k.url.endsWith('index.json')&&!i.packs.some(p=>k.url.endsWith('/audio/'+p.f)))c.delete(k)}catch(e){AU.state='err'}auUI()}
function auUI(){offUI();const b=$('hfau');if(!b)return;b.hidden=AU.state=='ok';b.disabled=AU.state=='dl';b.textContent=AU.state=='dl'?`Downloading audio ${Math.round(AU.got/Math.max(1,AU.tot)*100)}%`:AU.state=='err'?'Audio download failed. Retry':`Download audio (${AU.idx?Math.round(AU.idx.mb):''} MB)`}
async function auBlob(lang,t){const i=AU.state=='ok'&&AU.idx;if(!i)return null;const e=i.c[lang+fnv(t)];if(!e)return null;
 const f=i.packs[e[0]].f;if(!AU.packs[f]){const r=await (await caches.open('mgr-audio')).match('audio/'+f);if(!r)return null;AU.packs[f]=await r.blob()}return AU.packs[f].slice(e[1],e[1]+e[2],'audio/webm')}
let SIL={};function silence(ms){const sec=Math.max(.2,Math.round(ms/100)/10);if(SIL[sec])return SIL[sec];const sr=8000,n=sr*sec|0,b=new ArrayBuffer(44+n*2),v=new DataView(b);const w=(o,x)=>[...x].forEach((ch,i)=>v.setUint8(o+i,ch.charCodeAt(0)));
 w(0,'RIFF');v.setUint32(4,36+n*2,true);w(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,sr,true);v.setUint32(28,sr*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,n*2,true);
 return SIL[sec]=new Blob([b],{type:'audio/wav'})}
function elPlay(blob,r=1){return new Promise(res=>{const a=AU.el2||(AU.el2=new Audio());a.preservesPitch=true;a.defaultPlaybackRate=r;let done=false;const end=ok=>{if(!done){done=true;a.onended=a.onerror=null;res(ok!==false)}};wakeR=()=>{try{a.pause()}catch(e){}end()};
 if(a.src)URL.revokeObjectURL(a.src);a.src=URL.createObjectURL(blob);a.playbackRate=r;a.onended=()=>end();a.onerror=()=>end(false);a.play().catch(e=>end(e?.name=='AbortError'))})}
/* One endless stream: clips are mixed into an AudioContext that feeds a single playing <audio>, so a locked phone never has to start new media. */
function auUnlock(){if(AU.state!='ok')return;try{if(!AU.ac&&window.AudioContext&&window.MediaStreamAudioDestinationNode){AU.ac=new AudioContext();AU.dst=AU.ac.createMediaStreamDestination();AU.el=new Audio();AU.el.srcObject=AU.dst.stream}
 if(AU.ac){AU.ac.resume().catch(()=>{});AU.el.play().catch(()=>{})}else{const a=AU.el2||(AU.el2=new Audio());if(a.src)URL.revokeObjectURL(a.src);a.src=URL.createObjectURL(silence(200));a.play().catch(()=>{})}}catch(e){}}
function acPlay(buf){return new Promise(res=>{const n=AU.ac.createBufferSource();n.buffer=buf;n.connect(AU.dst);let done=false;const end=()=>{if(!done){done=true;n.onended=null;res(true)}};n.onended=end;wakeR=()=>{try{n.stop()}catch(e){}end()};n.start()})}
/* Listening speed: WSOLA time-stretch keeps the voice's pitch while changing its tempo. */
const zr=()=>Math.min(1.25,Math.max(.5,+S.set.rate||1));
function stretch(buf,r){if(Math.abs(r-1)<.02)return buf;const sr=buf.sampleRate,N=Math.round(sr*.04)&~1,Hs=N/2,Ha=Hs*r,tol=Math.round(sr*.008),L=buf.length,ch=buf.numberOfChannels;
 const X=[...Array(ch)].map((_,c)=>buf.getChannelData(c)),x=X[0],w=new Float32Array(N);for(let i=0;i<N;i++)w[i]=.5-.5*Math.cos(2*Math.PI*i/N);
 const cap=Math.ceil(L/r)+2*N,Y=X.map(()=>new Float32Array(cap)),ws=new Float32Array(cap);let prev=0,end=0;
 for(let k=0;;k++){const so=k*Hs,ideal=Math.round(k*Ha);if(ideal+N>L||so+N>cap)break;let best=ideal;
  if(k){const nat=prev+Hs;if(nat+N<=L){let bc=-Infinity;for(let d=-tol;d<=tol;d+=2){const p=ideal+d;if(p<0||p+N>L)continue;let c=0;for(let i=0;i<N;i+=4)c+=x[p+i]*x[nat+i];if(c>bc){bc=c;best=p}}}}
  for(let c=0;c<ch;c++){const y=Y[c],xc=X[c];for(let i=0;i<N;i++)y[so+i]+=xc[best+i]*w[i]}for(let i=0;i<N;i++)ws[so+i]+=w[i];prev=best;end=so+N}
 if(!end)return buf;const out=AU.ac.createBuffer(ch,end,sr);for(let c=0;c<ch;c++){const y=Y[c];for(let i=0;i<end;i++)y[i]=ws[i]>.05?y[i]/ws[i]:y[i];out.copyToChannel(y.subarray(0,end),c)}return out}
const spdTxt=()=>zr().toFixed(2)+'×';
const spdHTML=()=>`<label class="spd"><input type="range" min="0.5" max="1.25" step="0.05" value="${zr()}" aria-label="Listening speed"><output>${spdTxt()}</output></label>`;
function spdSync(){const b=$('rsb');if(b)b.textContent=spdTxt();document.querySelectorAll('.spd').forEach(l=>{const i=l.querySelector('input');if(i!==document.activeElement)i.value=zr();l.querySelector('output').textContent=spdTxt()})}
document.addEventListener('click',e=>{const p=$('rspd');if(!p)return;if(e.target.closest('#rsb')){p.hidden=!p.hidden;$('rsb').setAttribute('aria-expanded',!p.hidden);return}if(!p.hidden&&!e.target.closest('#rspd')){p.hidden=true;$('rsb').setAttribute('aria-expanded',false)}});
let spdDrag=false,spdPend=false;
document.addEventListener('input',e=>{if(!e.target.closest?.('.spd'))return;S.set.rate=+e.target.value;spdSync()});
document.addEventListener('change',e=>{if(e.target.closest?.('.spd'))save()});
document.addEventListener('pointerdown',e=>{if(e.target.closest?.('.spd'))spdDrag=true});
const spdUp=()=>{if(!spdDrag)return;spdDrag=false;if(spdPend){spdPend=false;if(HF&&curMode()=='listen')hfDraw()}};document.addEventListener('pointerup',spdUp);document.addEventListener('pointercancel',spdUp);
async function auPlay(blob,r=1){if(AU.ac&&AU.ac.state!='closed'){try{if(AU.el.paused)AU.el.play().catch(()=>{});return await acPlay(stretch(await AU.ac.decodeAudioData(await blob.arrayBuffer()),r))}catch(e){}}return elPlay(blob,r)}
const nap=async ms=>{const t=Date.now();if(AU.state=='ok'&&HF&&HF.on&&(AU.ac?await acPlay(AU.ac.createBuffer(1,Math.max(1,AU.ac.sampleRate*ms/1000|0),AU.ac.sampleRate)):await elPlay(silence(ms))))return;const left=ms-(Date.now()-t);if(left>50&&!(HF&&HF.jump))await new Promise(res=>{wakeR=res;setTimeout(res,left)})};
async function sayP(t,lang){if(lang=='zh')t=sayFix(t);const b=await auBlob(lang,t).catch(()=>null);if(b&&await auPlay(b,lang=='zh'?zr():1))return;if(HF&&HF.jump)return;return sayTTS(t,lang)}
function sayTTS(t,lang){return new Promise(res=>{let ok=false;const end=()=>{if(!ok){ok=true;res()}};wakeR=end;
 const zh=lang=='zh';const est=1500+[...t].length*(zh?420:90);setTimeout(end,est*2.5);
 const v=zh?zhVoice:(enVoice||(pickEn(),enVoice));
 if(v||!tts){try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);if(v){u.voice=v;u.lang=v.lang}else u.lang=zh?'zh-CN':'en-US';u.rate=zh?.85*zr():1;u.onend=u.onerror=end;speechSynthesis.speak(u);return}catch(e){}}
 tts.speak(t,{language:zh?'zh-CN':'en-US',rate:zh?Math.max(.5,.85*zr()):1}).then(end,end)})}

/* Offline (PWA): after the first opening, stroke data and the three extra Chinese fonts are fetched once in the background, so Write mode and every font work with no connection. Audio follows the usual rule (not on mobile data) unless Download all is tapped. */
const OFF={got:0,tot:0,state:''};function offState(){return OFF.state}
const OFFU=[...Array(64).keys()].map(i=>'strokes/'+String(i).padStart(2,'0')+'.json').concat(['kai','xing','cao'].map(f=>'fonts/'+f+'.woff2'));
async function offFill(){if(!SA||!('caches' in window)||!navigator.serviceWorker?.controller||OFF.state=='dl')return;
 OFF.state='dl';OFF.tot=OFFU.length;OFF.got=0;offUI();
 try{for(const u of OFFU){const c=await caches.open(u.startsWith('strokes')?'strokes-1':'fonts-1');if(!(await c.match(u,{ignoreSearch:true}))){const r=await fetch(u);if(!r.ok)throw 0;await r.arrayBuffer()}OFF.got++;if(OFF.got%8==0)offUI()}OFF.state='ok'}catch(e){OFF.state='err'}offUI()}
function offUI(){const r=$('offr');if(!r)return;r.hidden=!SA;const au=AU.state=='ok'||!auOK(),ok=OFF.state=='ok'&&au;
 $('offs').textContent=ok?'Ready':OFF.state=='dl'?`Downloading ${Math.round(OFF.got/Math.max(1,OFF.tot)*100)}%`:AU.state=='dl'?`Downloading audio ${Math.round(AU.got/Math.max(1,AU.tot)*100)}%`:OFF.state=='err'||AU.state=='err'?'Download stopped':!au?'Audio not downloaded yet':'';
 $('offb').hidden=ok||OFF.state=='dl'||AU.state=='dl'}
$('offb').addEventListener('click',async()=>{await offFill();auFetch(true)});
{const go=()=>setTimeout(()=>{if(navigator.serviceWorker?.controller)offFill();else navigator.serviceWorker?.addEventListener('controllerchange',()=>setTimeout(offFill,3000),{once:true})},4000);if(document.readyState=='complete')go();else addEventListener('load',go)}
addEventListener('online',()=>{if(OFF.state=='err')offFill();if(AU.state=='err')auFetch()});
