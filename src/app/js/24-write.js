/* ---------- Write: draw the word from memory, stroke by stroke (Hanzi Writer) ---------- */
let HWL=null;const SKB={};
const hwLib=()=>HWL||(HWL=window.HanziWriter?Promise.resolve():new Promise((res,rej)=>{const s=document.createElement('script');s.src='hanzi-writer.min.js';s.onload=res;s.onerror=()=>{HWL=null;rej()};document.head.appendChild(s)}));
function strokeData(c){const b=String(c.codePointAt(0)%64).padStart(2,'0');return (SKB[b]||(SKB[b]=fetch('strokes/'+b+'.json').then(r=>{if(!r.ok)throw 0;return r.json()}).catch(e=>{delete SKB[b];throw e}))).then(j=>j[c]||null)}
const canWrite=w=>{const cs=[...w];return cs.length>=1&&cs.length<=4&&cs.every(c=>HAN.test(c))};
let HW=null;
function hwStart(){const q=quiz;if(!q||q.mode!='write'||shown)return;const el=$('hwb');if(!el)return;const my=q;
 const alt=()=>{if(quiz!==my||shown)return;quiz={mode:'mcw',flip:1,ans:Q[0],opts:[Q[0]],picked:null};renderCard()};
 Promise.all([hwLib(),strokeData(q.chars[q.i])]).then(([,d])=>{if(quiz!==my||shown)return;if(!d){alt();return}
  el.innerHTML='';const st=getComputedStyle(el),sz=el.clientWidth||260;
  HW=HanziWriter.create(el,q.chars[q.i],{width:sz,height:sz,padding:14,showCharacter:false,showOutline:q.hint,strokeColor:st.color,drawingColor:st.color,outlineColor:st.borderTopColor,highlightColor:'#d4a72c',drawingWidth:Math.max(14,sz/18),charDataLoader:(c,ok)=>ok({strokes:d[0],medians:d[1],radStrokes:[]})});
  HW.quiz({leniency:1.1,showHintAfterMisses:3,highlightOnComplete:true,
   onMistake:()=>{q.miss++},
   onComplete:s=>{q.got.push(q.chars[q.i]);const g=$('hwg');if(g)g.textContent=q.got.join('');
    setTimeout(()=>{if(quiz!==my)return;if(++q.i<q.chars.length)hwStart();else hwDone(false)},450)}})
 }).catch(alt)}
function hwDone(fail){const q=quiz;if(!q||q.mode!='write'||shown)return;q.fail=fail;HW=null;
 const n=q.chars.length;q.g=fail||q.gave?1:q.miss==0?3:q.miss<=n*2?2:1;shown=true;renderCard();revSay()}
