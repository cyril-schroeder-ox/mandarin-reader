/* ---------- finish ---------- */
let finSel={};
$('fin').addEventListener('click',()=>{
 const nw=newWords(cur);finSel={};nw.forEach(w=>finSel[w]='card');
 $('fsub').textContent=nw.length?'Choose which new words go into your flashcards. Mark the ones you already knew.':'No new words in this text. It will be marked as read.';$('fok').textContent=nw.length?'Save words':'Done';
 $('fl').innerHTML=nw.length?nw.map(w=>`<div class="fin"><span class="hz" lang="zh-CN">${esc(w)}</span><div><span>${pyHTML(pyOf(w,cur.gl))}</span><br><small>${esc(meanOf(w,cur.gl).slice(0,90))}</small></div><span class="seg" data-w="${esc(w)}"><button data-c="card" class="on">Study</button><button data-c="know">Knew it</button></span></div>`).join(''):'';
 $('finish').classList.add('on');
});
$('fl').addEventListener('click',e=>{const b=e.target.closest('button[data-c]');if(!b)return;const sg=b.parentElement;finSel[sg.dataset.w]=b.dataset.c;sg.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x==b))});
$('fcx').addEventListener('click',()=>$('finish').classList.remove('on'));
$('fok').addEventListener('click',()=>{
 for(const w in finSel){if(finSel[w]=='know'){KW.add(w);kStamp(w,1)}else{const s=cur.s.find(x=>x[0].includes(w));addCard(w,s?.[0],s?.[1],true)}}
 S.read[cur.id]=Date.now();planRead(cur.id);addXP(10);medalCheck();save();setTimeout(topUp,1500);$('finish').classList.remove('on');
 const t=recommend().find(t=>t.id!=cur.id&&!S.read[t.id]);
 if(t){S.set.cur=t.id;save()}
 location.hash='#cards';route();
});

