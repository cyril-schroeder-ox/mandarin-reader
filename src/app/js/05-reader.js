/* ---------- reader ---------- */
let cur=null,hist=[],hp=-1;
function renderRead(){
 applyFont();applyFs();
 cur=textById(S.set.cur);
 if(hist[hp]!==cur.id){hist=hist.slice(0,hp+1);hist.push(cur.id);hp=hist.length-1}$('prv').disabled=hp<=0;{const a=allTexts();$('tno').value=a.findIndex(t=>t.id==cur.id)+1;$('tno').max=a.length;$('tof').textContent='of '+a.length}
 $('rt').innerHTML=seg(cur.title,cur.gl).map(w=>status(w)=='p'?esc(w):`<span class="w" data-w="${esc(w)}" tabindex="0">${esc(w)}</span>`).join('');$('rt').lang='zh-CN';$('ren').textContent=cur.en+(cur.gen?' · written for you':'');
 document.querySelectorAll('#pym button').forEach(b=>b.classList.toggle('on',b.dataset.m==S.set.py));
 if(CZ&&CZ.id!=cur.id)CZ=null;if(CZ)CZ.k={};
 {const tr=S.set.tr||!!CZ;$('trc').checked=tr;$('trc').disabled=!!CZ;$('txt').classList.toggle('tr',tr)}spdSync();
 $('txt').classList.toggle('cz',!!CZ);const lo=!CZ&&LO==cur?.id;$('txt').classList.toggle('lo',lo);$('lof').textContent=lo?'Show text':'Listen only';rmore(lo||!!CZ);document.querySelector('#v-read .nwrow')?.classList.toggle('lo',lo);$('drl').hidden=!drillWords(cur).length;$('clz').textContent=CZ?'Back to reading':'Fill the gaps';
 $('txt').innerHTML=cur.s.map(([zh,en],i)=>`<span class="sen" data-i="${i}">${seg(zh,cur.gl).map(w=>{
   const st=status(w);if(st=='p')return esc(w);
   if(CZ){const gi=CZ.at[i+':'+(CZ.k[i]=(CZ.k[i]??-1)+1)];if(gi!=null){const g=CZ.g[gi];const cls=CZ.done?(g.f==g.w?'ok':g.f?'bad':'miss'):(CZ.sel==gi?'sel':'');
     return `<button class="gap ${cls}" data-gi="${gi}" lang="zh-CN" style="min-width:${[...g.w].length*1.1+.6}em">${g.f?esc(g.f):'&nbsp;'}${CZ.done&&g.f!=g.w?`<small>${esc(g.w)}</small>`:''}</button>`}}
   const showPy=S.set.py=='all'||(S.set.py=='new'&&st!='known');
   const inner=showPy?`<ruby>${esc(w)}<rt>${esc(String(pyOf(w,cur.gl)).normalize('NFC'))}</rt></ruby>`:esc(w);
   return `<span class="w ${st}" data-w="${esc(w)}" tabindex="0">${inner}</span>`}).join('')}<span class="en">${esc(en)}</span></span>`).join('');
 document.querySelector('.nwrow').hidden=!!CZ;$('czbank').hidden=!CZ;$('czrow').hidden=!CZ;$('finrow').hidden=!!CZ;
 if(CZ){const used=CZ.g.map(g=>g.f).filter(Boolean);const left=[...CZ.bank];for(const u of used){const i=left.indexOf(u);if(i>=0)left.splice(i,1)}
  $('czbank').innerHTML=CZ.done?`<span class="mute"><b>${CZ.g.filter(g=>g.f==g.w).length}</b> of ${CZ.g.length} right</span>`:left.map(w=>`<button data-cb="${esc(w)}" lang="zh-CN">${esc(w)}</button>`).join('')||'<span class="mute">All gaps filled</span>';
  $('czchk').hidden=CZ.done;$('czagain').hidden=!CZ.done}
 const nw=newWords(cur);$('nnew').textContent=nw.length;
 $('nl').innerHTML=nw.map(w=>`<button data-w="${esc(w)}" lang="zh-CN">${esc(w)}</button>`).join('')||'';
}


/* Phone: the reader keeps Pinyin and Listen in view; Translation, Listen only, Fill the gaps and Drill sit behind ⋯ (kept open while one of them is on). */
let RMORE=false;function rmore(force){const t=$('rmore').closest('.tool'),on=RMORE||!!force;t.classList.toggle('more',on);$('rmore').setAttribute('aria-expanded',on);$('rmore').classList.toggle('on',on)}
$('rmore').addEventListener('click',()=>{RMORE=!RMORE;rmore(LO==cur?.id||!!CZ)});
