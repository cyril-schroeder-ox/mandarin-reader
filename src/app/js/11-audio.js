/* ---------- hands-free ---------- */
let HF=null,wakeR=null,wlock=null;
let enVoice=null;
function pickEn(){try{const v=speechSynthesis.getVoices().filter(x=>/^en[-_]/i.test(x.lang));const sc=x=>{const n=x.name;let r=/^en[-_](US|GB)/i.test(x.lang)?4:0;if(/premium/i.test(n))r+=12;if(/enhanced|neural|natural|online/i.test(n))r+=8;if(/google/i.test(n))r+=6;if(/samantha|daniel|ava|zoe/i.test(n))r+=3;return r};v.sort((a,b)=>sc(b)-sc(a));enVoice=v[0]||null}catch(e){}}
/* recorded audio: packs of opus clips, cached by the service worker; silence is played as audio so playback survives a locked screen */
const AU={idx:null,packs:{},el:null,state:'',got:0,tot:0};
const fnv=t=>{let h=0x811c9dc5;for(let i=0;i<t.length;i++){h^=t.charCodeAt(i);h=Math.imul(h,16777619)>>>0}return h.toString(16).padStart(8,'0')};
const auOK=()=>SA&&!!window.caches&&!!document.createElement('audio').canPlayType('audio/webm; codecs=opus');
/* Packs are served from the sibling mandarin-reader-audio site; 'audio/' here is only the cache key (and the old location). */
const AUB=['../mandarin-reader-audio/audio/','audio/'];
async function auLoad(){if(AU.idx||!auOK())return AU.idx;try{let r=null;for(const b of AUB){r=await fetch(b+'index.json',{cache:'no-cache'}).catch(()=>null);if(r&&r.ok){AU.base=b;break}}if(!(r&&r.ok))r=await caches.match('audio/index.json');if(r&&r.ok)AU.idx=await r.json()}catch(e){}return AU.idx}
async function auHave(){const i=await auLoad();if(!i)return false;const c=await caches.open('mgr-audio');for(const p of i.packs)if(!(await c.match('audio/'+p.f)))return false;return true}
async function auFetch(force){if(AU.state=='dl'||!auOK())return;const i=await auLoad();if(!i)return;const nc=navigator.connection;if(!force&&nc&&(nc.saveData||nc.type=='cellular'))return;
 AU.state='dl';AU.tot=i.packs.reduce((a,p)=>a+p.n,0);AU.got=0;auUI();const c=await caches.open('mgr-audio');
 try{for(const p of i.packs){const u='audio/'+p.f;if(!(await c.match(u))){const r=await fetch((AU.base||'audio/')+p.f);if(!r.ok)throw 0;await c.put(u,r)}AU.got+=p.n;auUI()}
  await c.put('audio/index.json',new Response(JSON.stringify(i),{headers:{'Content-Type':'application/json'}}));AU.state='ok';for(const k of await c.keys())if(!k.url.endsWith('index.json')&&!i.packs.some(p=>k.url.endsWith('/audio/'+p.f)))c.delete(k)}catch(e){AU.state='err'}auUI()}
function auUI(){const b=$('hfau');if(!b)return;b.hidden=AU.state=='ok';b.disabled=AU.state=='dl';b.textContent=AU.state=='dl'?`Downloading audio ${Math.round(AU.got/Math.max(1,AU.tot)*100)}%`:AU.state=='err'?'Audio download failed. Retry':`Download audio (${AU.idx?Math.round(AU.idx.mb):''} MB)`}
async function auBlob(lang,t){const i=AU.state=='ok'&&AU.idx;if(!i)return null;const e=i.c[lang+fnv(t)];if(!e)return null;
 const f=i.packs[e[0]].f;if(!AU.packs[f]){const r=await (await caches.open('mgr-audio')).match('audio/'+f);if(!r)return null;AU.packs[f]=await r.blob()}return AU.packs[f].slice(e[1],e[1]+e[2],'audio/webm')}
let SIL={};function silence(ms){const sec=Math.max(.2,Math.round(ms/100)/10);if(SIL[sec])return SIL[sec];const sr=8000,n=sr*sec|0,b=new ArrayBuffer(44+n*2),v=new DataView(b);const w=(o,x)=>[...x].forEach((ch,i)=>v.setUint8(o+i,ch.charCodeAt(0)));
 w(0,'RIFF');v.setUint32(4,36+n*2,true);w(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,sr,true);v.setUint32(28,sr*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,n*2,true);
 return SIL[sec]=new Blob([b],{type:'audio/wav'})}
function elPlay(blob){return new Promise(res=>{const a=AU.el2||(AU.el2=new Audio());let done=false;const end=ok=>{if(!done){done=true;a.onended=a.onerror=null;res(ok!==false)}};wakeR=()=>{try{a.pause()}catch(e){}end()};
 if(a.src)URL.revokeObjectURL(a.src);a.src=URL.createObjectURL(blob);a.onended=()=>end();a.onerror=()=>end(false);a.play().catch(e=>end(e?.name=='AbortError'))})}
/* One endless stream: clips are mixed into an AudioContext that feeds a single playing <audio>, so a locked phone never has to start new media. */
function auUnlock(){if(AU.state!='ok')return;try{if(!AU.ac&&window.AudioContext&&window.MediaStreamAudioDestinationNode){AU.ac=new AudioContext();AU.dst=AU.ac.createMediaStreamDestination();AU.el=new Audio();AU.el.srcObject=AU.dst.stream}
 if(AU.ac){AU.ac.resume().catch(()=>{});AU.el.play().catch(()=>{})}else{const a=AU.el2||(AU.el2=new Audio());if(a.src)URL.revokeObjectURL(a.src);a.src=URL.createObjectURL(silence(200));a.play().catch(()=>{})}}catch(e){}}
function acPlay(buf){return new Promise(res=>{const n=AU.ac.createBufferSource();n.buffer=buf;n.connect(AU.dst);let done=false;const end=()=>{if(!done){done=true;n.onended=null;res(true)}};n.onended=end;wakeR=()=>{try{n.stop()}catch(e){}end()};n.start()})}
async function auPlay(blob){if(AU.ac&&AU.ac.state!='closed'){try{if(AU.el.paused)AU.el.play().catch(()=>{});return await acPlay(await AU.ac.decodeAudioData(await blob.arrayBuffer()))}catch(e){}}return elPlay(blob)}
const nap=async ms=>{const t=Date.now();if(AU.state=='ok'&&HF&&HF.on&&(AU.ac?await acPlay(AU.ac.createBuffer(1,Math.max(1,AU.ac.sampleRate*ms/1000|0),AU.ac.sampleRate)):await elPlay(silence(ms))))return;const left=ms-(Date.now()-t);if(left>50&&!(HF&&HF.jump))await new Promise(res=>{wakeR=res;setTimeout(res,left)})};
async function sayP(t,lang){if(lang=='zh')t=sayFix(t);const b=await auBlob(lang,t).catch(()=>null);if(b&&await auPlay(b))return;if(HF&&HF.jump)return;return sayTTS(t,lang)}
function sayTTS(t,lang){return new Promise(res=>{let ok=false;const end=()=>{if(!ok){ok=true;res()}};wakeR=end;
 const zh=lang=='zh';const est=1500+[...t].length*(zh?420:90);setTimeout(end,est*2.5);
 const v=zh?zhVoice:(enVoice||(pickEn(),enVoice));
 if(v||!tts){try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);if(v){u.voice=v;u.lang=v.lang}else u.lang=zh?'zh-CN':'en-US';u.rate=zh?.85:1;u.onend=u.onerror=end;speechSynthesis.speak(u);return}catch(e){}}
 tts.speak(t,{language:zh?'zh-CN':'en-US',rate:zh?.85:1}).then(end,end)})}
