/* ---------- finish ---------- */
let finSel={};
/* Comprehension: up to 3 sentences of the text, pick the meaning (other lines of the same text first, so the Chinese has to be read). */
let CQ=null;
function cqBuild(t){const ss=t.s.map(unlabel).filter(x=>x[1]&&hanLen(x[0])>=5);if(ss.length<2)return [];
 const score=x=>seg(x[0],t.gl).filter(w=>status(w)!='known'&&HAN.test(w)).length*2+Math.min(hanLen(x[0]),16)/8+Math.random();
 const pick=ss.slice().sort((a,b)=>score(b)-score(a)).slice(0,3);
 const other=shuf(allTexts().filter(x=>x.id!=t.id).flatMap(x=>x.s).map(unlabel).filter(x=>x[1]));
 return pick.map(([zh,en])=>{const L=hanLen(zh),o=[];for(const x of [...shuf(ss.slice()),...other]){if(x[1]!=en&&!o.includes(x[1])&&(x[0].length<40)&&Math.abs(hanLen(x[0])-L)<=Math.max(4,L*.6))o.push(x[1]);if(o.length==3)break}return {zh,en,opts:shuf([en,...o]),picked:null}})}
function cqDraw(){const q=CQ.qs[CQ.i];$('finish').classList.add('cq');
 $('fsub').textContent=`${CQ.i+1} / ${CQ.qs.length}`;
 $('fl').innerHTML=`<div class="cqz" lang="zh-CN">${esc(q.zh)}</div><div class="opts txt one">${q.opts.map((o,i)=>`<button data-cq="${i}" lang="en" class="${q.picked!=null?(o==q.en?'ok':o==q.picked?'bad':''):''}" ${q.picked!=null?'disabled':''}><small>${i+1}</small>${esc(o)}</button>`).join('')}</div>`;
 $('fok').textContent='Next';$('fok').hidden=true}
$('fin').addEventListener('click',()=>{const qs=cqBuild(cur);if(qs.length){CQ={qs,i:0,right:0,tid:cur.id};$('finish').classList.add('on');cqDraw()}else finWords()});
function finWords(){CQ=null;$('finish').classList.remove('cq');$('fok').hidden=false;
 const nw=newWords(cur);finSel={};nw.forEach(w=>finSel[w]='card');
 $('fsub').textContent=nw.length?'Choose which new words go into your flashcards. Mark the ones you already knew.':'No new words in this text. It will be marked as read.';$('fok').textContent=nw.length?'Save words':'Done';
 $('fl').innerHTML=nw.length?nw.map(w=>`<div class="fin"><span class="hz" lang="zh-CN">${esc(w)}</span><div><span>${pyHTML(pyOf(w,cur.gl))}</span><br><small>${esc(meanOf(w,cur.gl).slice(0,90))}</small></div><span class="seg" data-w="${esc(w)}"><button data-c="card" class="on">Study</button><button data-c="know">Knew it</button></span></div>`).join(''):'';
 $('finish').classList.add('on');
}
function cqPick(i){const q=CQ?.qs[CQ.i];if(!q||q.picked!=null)return;q.picked=q.opts[i];if(q.picked==q.en)CQ.right++;else addSent(q.zh,q.en,CQ.tid);cqDraw();
 /* The first tap is the answer: a short look at right/wrong, then the next question. */
 const c=CQ;setTimeout(()=>{if(CQ===c&&c.qs[c.i]===q)$('fok').click()},q.picked==q.en?650:1500)}
document.addEventListener('keydown',e=>{if(!CQ||!$('finish').classList.contains('on'))return;if(/^[1-4]$/.test(e.key))cqPick(+e.key-1);else if(e.key=='Enter'&&!$('fok').hidden){e.preventDefault();$('fok').click()}});
$('fl').addEventListener('click',e=>{const c=e.target.closest('[data-cq]');if(c){cqPick(+c.dataset.cq);return}const b=e.target.closest('button[data-c]');if(!b)return;const sg=b.parentElement;finSel[sg.dataset.w]=b.dataset.c;sg.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x==b))});
$('fcx').addEventListener('click',()=>{$('finish').classList.remove('on','cq');CQ=null;$('fok').hidden=false});
$('fok').addEventListener('click',()=>{
 if(CQ){if(CQ.qs[CQ.i].picked==null)return;if(++CQ.i<CQ.qs.length){cqDraw();return}(S.cq=S.cq||{})[CQ.tid]=[CQ.right,CQ.qs.length];save();toast(`${CQ.right} of ${CQ.qs.length} understood`);finWords();return}
 for(const w in finSel){if(finSel[w]=='know'){KW.add(w);kStamp(w,1)}else{const s=cur.s.find(x=>x[0].includes(w));addCard(w,s?.[0],s?.[1],true)}}
 S.read[cur.id]=Date.now();planRead(cur.id);addXP(10);medalCheck();save();setTimeout(topUp,1500);$('finish').classList.remove('on');
 const t=recommend().find(t=>t.id!=cur.id&&!S.read[t.id]);
 if(t){S.set.cur=t.id;save()}
 location.hash='#cards';route();
});

