/* ---------- generate ---------- */
const UNITS=__UNITS__;
const THEMES=[['Essentials',['greetings','basics','questions','numbers','communicate','emergency']],['Food and shopping',['money','food','food2','shopping','colours']],['Getting around',['places','moving','transport2','hotel','home_city','countries']],['People',['people','family','body','health','feelings','talk','jobs']],['Time and weather',['time','time2','calendar','weather','nature']],['Daily life',['actions','verbs','adjectives','hobbies','home','school_work','misc','animals']]];
{const left=UNITS.map(u=>u.k).filter(k=>!THEMES.some(t=>t[1].includes(k)));if(left.length)THEMES.push(['More',left])}
const themeOf=k=>THEMES.find(t=>t[1].includes(k));
const okNew=w=>{const e=D.get(w);return !!e&&HAN.test(w)&&status(w)=='new'&&!/^[A-ZĀÁǍÀĒÉĚÈŌÓǑÒ]/.test(e.f[0][0])};
const uWords=u=>u.w.filter(w=>D.has(w));
function uProg(u){const ws=uWords(u);let k=0,l=0;for(const w of ws){const st=status(w);if(st=='known')k++;else if(st=='learn')l++}return {n:ws.length,k,l,done:k+l>=ws.length}}
const unitBy=k=>UNITS.find(u=>u.k==k);
function focusUnit(){const f=unitBy(S.set.unit);if(f&&!uProg(f).done)return f;return UNITS.find(u=>!uProg(u).done)||null}
function unitCheck(){if(!ready||!S?.setup||!S.g)return;const first=!S.g.ud;S.g.ud=S.g.ud||{};for(const u of UNITS)if(!S.g.ud[u.k]&&uProg(u).done){S.g.ud[u.k]=1;if(S.set.unit==u.k)S.set.unit=null;if(!first)toast(`Unit complete: ${u.n}!`)}}
const SURV0=__SURV__;const SURVB={1:3000,2:1500,3:700};let SURV=SURV0;const setOrd=()=>{SURV=S.set.ord=='fq'?{}:SURV0};
function targets(n){
 setOrd();const out=[];
 if(S.set.ord!='fq'){const f=focusUnit(),order=f?[f,...UNITS.filter(u=>u!=f)]:[];for(const u of order)for(const w of uWords(u))if(out.length<n&&status(w)=='new'&&!out.includes(w))out.push(w);
  if(out.length>=n)return out;const more=targets0(n*2).filter(w=>!out.includes(w));return out.concat(more).slice(0,n)}
 return targets0(n)}
function targets0(n){const out=[];
 for(let i=0;i<WORDS.length&&(out.length<n*6||i<4000);i++){const w=WORDS[i],e=D.get(w);
  if(status(w)!='new'||!HAN.test(w)||/^[A-ZĀÁǍÀĒÉĚÈŌÓǑÒ]/.test(e.f[0][0]))continue;
  const unk=[...w].filter(c=>!KC.has(c)).length;out.push({w,s:i+600*unk-(SURVB[SURV[w]]||0)})}
 return out.sort((a,b)=>a.s-b.s).slice(0,n).map(x=>x.w);
}
async function genText(topic){
 const n=S.set.n,pend=new Set(S.gen.filter(t=>!S.read[t.id]).flatMap(t=>t.tg||[]));
 const tg=targets(n+pend.size).filter(w=>!pend.has(w)).slice(0,n);
 const known=WORDS.filter(w=>status(w)=='known'||status(w)=='learn').slice(0,700);
 const prompt=`Write a short graded reading text in simplified Chinese for a learner.
The learner knows these characters: ${[...KC].join('')}
and these words: ${known.join(' ')}
New target words to teach (use EACH at least twice, in clear context): ${tg.join(' ')}
Rules: besides the target words, use only the known words and characters above (very common grammar particles are fine). Write 6 to 10 short, natural sentences that form one coherent ${topic?'text about: '+topic:'everyday story or dialogue'}. No pinyin in the Chinese.
Return JSON only: {"title": "short Chinese title", "title_en": "English title", "sentences": [{"zh": "one sentence with its punctuation", "en": "natural English translation"}], "glossary": [{"w": "any name or word you used that is not a standard dictionary word", "py": "pinyin with tone marks", "en": "meaning"}]}`;
 const r=await sample.json(prompt,{modelTier:'default'});
 if(!r||!Array.isArray(r.sentences)||!r.sentences.length)throw {code:'bad'};
 const gl={};(r.glossary||[]).forEach(g=>{if(g&&g.w&&HAN.test(g.w))gl[String(g.w)]=[String(g.py||''),String(g.en||'')]});
 const t={id:'g'+Date.now(),gen:true,title:String(r.title||'新课文'),en:String(r.title_en||'New text'),s:r.sentences.map(x=>[String(x.zh||''),String(x.en||'')]).filter(x=>x[0]),gl,tg};
 S.gen.unshift(t);save();pushText(t);return t;
}
$('genb').addEventListener('click',async()=>{
 const b=$('genb'),st=$('genst');b.disabled=true;st.textContent='Writing a text for you…';
 try{const t=await genText($('topic').value.trim());st.textContent='';S.set.cur=t.id;save();location.hash='#read'}
 catch(err){st.textContent=err?.code=='rate_limited'?'Too many requests right now. Try again in a minute.':err?.code=='not_granted'?'Text writing is turned off for this page.':'Something went wrong writing the text. Please try again.'}
 b.disabled=false;
});
/* keep a couple of fresh texts ready for offline reading, once the person has used text writing */
let topping=false;
async function topUp(){if(topping||!sample||!S.gen.length||!navigator.onLine)return;topping=true;
 try{while(S.gen.filter(t=>!S.read[t.id]).length<2)await genText('')}catch(e){}topping=false;if(location.hash=='#library')renderLib()}

