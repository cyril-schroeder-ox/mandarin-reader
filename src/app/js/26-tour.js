/* ---------- first-run tour: goes to each place and spotlights it; skippable, replayable from Settings ---------- */
const TOUR=[
 {v:'read',el:()=>document.querySelector('#txt .w.new')||document.querySelector('#txt .w'),h:'Tap a word',t:'See its pinyin and meaning. Highlighted words are new to you.'},
 {v:'read',el:()=>$('pop'),pre:()=>{const w=document.querySelector('#txt .w.new')||document.querySelector('#txt .w');if(w)showPop(w,true)},h:'Keep what you meet',t:'Add the word, or the whole sentence, to your flashcards.'},
 {v:'read',el:()=>$('quest'),h:'Today',t:'Pick 5, 10 or 20 minutes for a guided session: reviews, new words, then a text.'},
 {v:'cards',el:()=>$('fmode'),h:'Review',t:'Review what is due. Switch modes here, including Listen first, Write and Hands-free.'},
 {v:'words',el:()=>$('units'),h:'Topic units',t:'Learn words by topic. Every unit can be drilled or played hands-free.'},
 {v:'words',el:()=>innerWidth<=600?document.querySelector('.navg'):$('setb'),h:'Settings',t:'Backup, sync between devices, and this tour.'}];
let tourI=-1;
function tourOpen(){$('hi').classList.remove('on');tourI=0;$('tour').classList.add('on');tourGo()}
function tourGo(){const s=TOUR[tourI];hidePop();if(location.hash!='#'+s.v)location.hash='#'+s.v;
 setTimeout(()=>{if(tourI<0)return;s.pre?.();const el=s.el();if(el?.closest('header'))scrollTo(0,0);else if(el&&el.id!='pop')el.scrollIntoView({block:'center'});setTimeout(tourPlace,s.pre?320:180)},60);
 $('th').textContent=s.h;$('tt').textContent=s.t;$('tdots').innerHTML=TOUR.map((_,i)=>`<i class="${i==tourI?'on':''}"></i>`).join('');
 $('tnext').textContent=tourI==TOUR.length-1?'Done':'Next';$('tskip').hidden=tourI==TOUR.length-1}
function tourPlace(){if(tourI<0)return;const el=TOUR[tourI].el(),sp=$('tspot'),bx=$('tbox'),p=6;
 const e=el?el.getBoundingClientRect():{left:innerWidth/2,top:innerHeight*.4,width:0,height:0};
 const r={left:e.left-p,top:e.top-p,width:e.width+2*p,height:e.height+2*p};r.bottom=r.top+r.height;
 sp.style.cssText=`left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;
 const vh=innerHeight,vw=innerWidth,bh=bx.offsetHeight,bw=bx.offsetWidth;
 let top=r.bottom+12;if(top+bh>vh-8)top=r.top-12-bh;if(top<8)top=Math.max(8,(vh-bh)/2);
 const left=Math.min(Math.max(8,r.left+r.width/2-bw/2),vw-bw-8);bx.style.top=top+'px';bx.style.left=left+'px'}
function tourEnd(){tourI=-1;$('tour').classList.remove('on');hidePop();try{localStorage.mgr1tour=1}catch(e){}}
$('tnext').addEventListener('click',e=>{e.stopPropagation();if(++tourI<TOUR.length)tourGo();else tourEnd()});
$('tskip').addEventListener('click',e=>{e.stopPropagation();tourEnd()});
$('tour').addEventListener('click',e=>e.stopPropagation());
$('tourb').addEventListener('click',tourOpen);
addEventListener('resize',()=>{if(tourI>=0)tourPlace()});
document.addEventListener('keydown',e=>{if(tourI<0)return;e.stopImmediatePropagation();if(e.key=='Escape')tourEnd();else if(e.key=='Enter'||e.key=='ArrowRight'){e.preventDefault();$('tnext').click()}else if(e.key=='ArrowLeft'&&tourI>0){tourI--;tourGo()}},true);
/* Android back closes the welcome, after-text and tour panels instead of the app. A CloseWatcher, unlike a history entry
   pushed without a tap, is not skipped by Chrome's back button; the word pop-up keeps its own history levels. */
function ovWatch(id,close){const el=$(id);let w=null;new MutationObserver(()=>{const on=el.classList.contains('on');
 if(on&&!w&&window.CloseWatcher){try{w=new CloseWatcher();w.onclose=()=>{w=null;if(el.classList.contains('on'))close()}}catch(e){w=null}}
 else if(!on&&w){const x=w;w=null;x.destroy()}}).observe(el,{attributes:true,attributeFilter:['class']})}
ovWatch('hi',()=>$('hib').click());ovWatch('finish',()=>$('fcx').click());ovWatch('tour',tourEnd);
