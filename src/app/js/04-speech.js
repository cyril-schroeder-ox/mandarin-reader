/* ---------- speech ---------- */
let zhVoice=null;
function vScore(x){const n=x.name+' '+(x.voiceURI||'');let r=0;if(/^zh[-_]CN/i.test(x.lang))r+=4;if(/lili/i.test(n))r+=20;if(/premium/i.test(n))r+=12;if(/enhanced|neural|natural|online/i.test(n))r+=8;if(/google/i.test(n))r+=6;if(/xiaoxiao|yunxi|xiaoyi/i.test(n))r+=5;if(/tingting|meijia|sinji/i.test(n))r+=1;if(x.localService===false)r+=1;return r}
function pickVoice(){try{const v=speechSynthesis.getVoices().filter(x=>/^(zh|cmn)/i.test(x.lang)&&!/HK|yue/i.test(x.lang));v.sort((a,b)=>vScore(b)-vScore(a));zhVoice=v[0]||null}catch(e){}}
try{pickVoice();speechSynthesis.onvoiceschanged=pickVoice}catch(e){}
let sayT=0;
function setLsn(on){const b=$('lsn');if(b)b.textContent=on?'Stop':'Listen';clearInterval(sayT);if(on)sayT=setInterval(()=>{try{if(!speechSynthesis.speaking&&!speechSynthesis.pending)setLsn(false)}catch(e){setLsn(false)}},400)}
function setLsnRec(on){clearInterval(sayT);const b=$('lsn');if(b)b.textContent=on?'Stop':'Listen'}
function isSpeaking(){if(REC.on)return true;try{return speechSynthesis.speaking||speechSynthesis.pending}catch(e){return false}}
function stopSpeak(){if(REC.on){REC.tok++;REC.on=false;try{wakeR&&wakeR()}catch(e){}}try{speechSynthesis.cancel()}catch(e){}try{tts&&tts.stop&&tts.stop()}catch(e){}setLsn(false)}
/* A lone character with several readings is often voiced with the wrong one (还 as huán).
   Speak a single-reading character with the same sound instead (孩 for hái). */
let HOMO=null;
function sayFix(t){if([...t].length!=1)return t;const e=D.get(t);if(!e||new Set(e.f.map(f=>f[0].toLowerCase())).size<2)return t;
 const p=e.f[0][0].toLowerCase();if(!/[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/.test(p))return t;
 if(!HOMO){HOMO={};for(const c of CORDER){const x=CH.get(c);if(!x?.p||x.p.includes('/'))continue;const d=D.get(c);if(d&&new Set(d.f.map(f=>f[0].toLowerCase())).size>1)continue;const k=x.p.toLowerCase();if(!(k in HOMO))HOMO[k]=c}}
 return HOMO[p]||t}
/* Recorded clips first (the same voice as hands-free), device speech when a clip is missing. t may be a list of sentences. */
const REC={on:false,tok:0};
function speak(t,rate=.85,track){
 const parts=(Array.isArray(t)?t:[t]).map(sayFix);
 if(AU.state=='ok'&&AU.idx&&parts.every(x=>AU.idx.c['zh'+fnv(x)])){stopSpeak();auUnlock();const my=++REC.tok;REC.on=true;if(track)setLsnRec(true);
  (async()=>{for(const x of parts){const b=await auBlob('zh',x).catch(()=>null);if(my!=REC.tok)return;if(!b||!await auPlay(b,zr()))break;if(my!=REC.tok)return;if(parts.length>1)await new Promise(r=>setTimeout(r,250))}
   if(my==REC.tok){REC.on=false;if(track)setLsnRec(false)}})();return}
 t=parts.join('');
 const go=u=>{if(track){u.onend=u.onerror=()=>setLsn(false);setLsn(true)}speechSynthesis.speak(u)};
 if(zhVoice){try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.voice=zhVoice;u.lang=zhVoice.lang;u.rate=rate;go(u);return}catch(e){}}
 if(tts){tts.speak(t,{language:'zh-CN',rate:Math.max(.5,rate)}).catch(()=>{});return}
 try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='zh-CN';u.rate=rate;go(u)}catch(e){}
}
const SPK='<svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z"/></svg>';

