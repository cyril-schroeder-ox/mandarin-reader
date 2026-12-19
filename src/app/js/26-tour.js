/* ---------- first-run tour: a few cards, skippable, replayable from Settings ---------- */
const TOUR=[['读','Read','Tap any word to see its pinyin and meaning. Highlighted words are new to you.'],
 ['存','Keep what you meet','In that pop-up, add the word, or the whole sentence, to your flashcards.'],
 ['卡','Flashcards','Review cards when they are due. Try Listen first or Hands-free to practise by ear.'],
 ['今','Today','Pick 5, 10 or 20 minutes at the top for a guided session: reviews, new words, then a text.'],
 ['进','My words','Your progress, topic units to drill, and the days you studied.']];
let tourI=0;
function tourOpen(){tourI=0;tourDraw();$('tour').classList.add('on');$('hi').classList.remove('on')}
function tourDraw(){const [g,h,t]=TOUR[tourI];$('tg').textContent=g;$('th').textContent=h;$('tt').textContent=t;
 $('tdots').innerHTML=TOUR.map((_,i)=>`<i class="${i==tourI?'on':''}"></i>`).join('');$('tnext').textContent=tourI==TOUR.length-1?'Start':'Next';$('tskip').hidden=tourI==TOUR.length-1}
function tourEnd(){$('tour').classList.remove('on');try{localStorage.mgr1tour=1}catch(e){}}
$('tnext').addEventListener('click',()=>{if(++tourI<TOUR.length)tourDraw();else tourEnd()});
$('tskip').addEventListener('click',tourEnd);
$('tourb').addEventListener('click',tourOpen);
document.addEventListener('keydown',e=>{if(!$('tour').classList.contains('on'))return;if(e.key=='Escape')tourEnd();else if(e.key=='Enter'||e.key=='ArrowRight'){e.preventDefault();$('tnext').click()}else if(e.key=='ArrowLeft'&&tourI>0){tourI--;tourDraw()}});
