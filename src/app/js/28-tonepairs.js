/* ---------- tone pairs: hear a two-syllable word, pick its tone pattern ---------- */
const TPK=[];for(let a=1;a<=4;a++)for(let b=1;b<=5;b++)TPK.push(a+'-'+b);
const tpLab=k=>k.split('-').map(t=>retone('ma',+t)).join(' ');
let TPW=null;
function tpWords(){if(TPW)return TPW;TPW={};const cl=w=>!(AU.idx&&AU.state=='ok')||AU.idx.c['zh'+fnv(w)];
 for(let i=0;i<WORDS.length&&i<3500;i++){const w=WORDS[i];if([...w].length!=2||!HAN.test(w)||/[一不]/.test(w))continue;
  const s=String(pyOf(w)).normalize('NFC').split(/\s+/).filter(Boolean);if(s.length!=2)continue;const t=s.map(tone);if(t[0]==5||!cl(w))continue;
  const k=t.join('-');(TPW[k]=TPW[k]||[]).push(w)}
 return TPW}
const tpOf=w=>String(pyOf(w)).normalize('NFC').split(/\s+/).filter(Boolean).map(tone).join('-');
const tpSt=k=>(S.tp||{})[k]||[0,0];
function tpAdd(k,ok){const s=S.tp=S.tp||{};const v=s[k]||[0,0];s[k]=[v[0]+(ok?1:0),v[1]+1];saveLocal()}
/* Weakest pairs first (unheard pairs count as weak), two words each. */
function tpPool(){const W=tpWords();const sc=k=>{const [o,n]=tpSt(k);return n?(o+1)/(n+2):.4+Math.random()*.1};
 const ks=TPK.filter(k=>W[k]?.length).sort((a,b)=>sc(a)-sc(b)).slice(0,12);return shuf(ks.flatMap(k=>shuf(W[k].slice(0,60)).slice(0,2)))}
const tpOn=()=>practice&&drillT?.[0]=='t:';
function tpQuiz(w){const ans=tpOf(w),[a,b]=ans.split('-');const sand=x=>(ans=='3-3'&&x=='2-3')||(ans=='2-3'&&x=='3-3');
 const one=TPK.filter(k=>k!=ans&&!sand(k)&&(k[0]==a||k[2]==b)),near=one.filter(k=>/[23]/.test(k[0]+k[2])&&(k[0]==a?/[23]/.test(b):/[23]/.test(a)));
 const o=[...new Set([...shuf(near).slice(0,1),...shuf(one)])].slice(0,3);
 return {mode:'tp',ear:1,zh:w,ans:tpLab(ans),k:ans,opts:shuf([tpLab(ans),...o.map(tpLab)]),picked:null}}
function tpHTML(){const W=tpWords();if(!Object.keys(W).length)return '';
 return `<h2 style="margin-top:26px">Tone pairs</h2><div class="tpg">${TPK.map(k=>{const [o,n]=tpSt(k);const r=n?o/n:-1;return `<span class="${n<3?'':r>=.8?'ok':r<.6?'bad':''}" title="${n?Math.round(r*100)+'% of '+n:''}">${tpLab(k)}</span>`}).join('')}</div><div class="row" style="margin-top:10px"><button class="btn ghost" id="tpd">Drill tone pairs</button></div>`}
