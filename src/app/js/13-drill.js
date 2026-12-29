function modesHTML(){return `<div class="row" style="justify-content:space-between;margin-bottom:10px">${txSw()}<select id="fmode" aria-label="Quiz mode" style="margin-left:auto">${MODES.map(([k,l])=>`<option value="${k}" ${curMode()==k?'selected':''}>${l}</option>`).join('')}</select></div>`}
let practice=false,drillT=null,pendingDrill=false;
/* Reviews in blocks (Settings): due cards come N at a time; a missed card comes back within its block. */
const blkN=()=>+S.set.blk||0;
/* Cards missed this session stay in the queue until answered right, even when the queue is rebuilt (block size changed, tab left and reopened). */
const MISS=new Set();
/* Loop a block (Settings): with S.set.bloop on, a block that had a miss runs again, shuffled, until one pass is all right. Repeat passes do not change the schedule. */
let BLK=null,LOOP=false;
const drillWords=t=>t?[...new Set([t.title,...t.s.map(x=>x[0])].flatMap(zh=>seg(zh,t.gl)))].filter(w=>S.cards[w]||D.has(w)&&okNew(w)).concat(Object.keys(S.cards).filter(k=>S.cards[k].s&&S.cards[k].tid==t.id)):[];
const drillPool=ids=>[...new Set(ids.flatMap(id=>id=='p:'?partPool():id=='t:'?tpPool():id=='g:'?gmPool():id=='x:'?txKeys():id=='w:'?weakList():id.startsWith('u:')?uWords(unitBy(id.slice(2))||{w:[]}):drillWords(allTexts().find(t=>t.id==id))))];
const drillName=ids=>{const a=ids[0]||'';if(a=='w:')return 'Weak spots';if(a=='p:')return 'Radicals';if(a=='t:')return 'Tone pairs';if(a=='g:')return 'Measure words and grammar';if(a=='x:')return `Sentences ${txDone()}/${TXS.length}`;return (a.startsWith('u:')?unitBy(a.slice(2))?.n||'':textById(a).title)+(ids.length>1?` +${ids.length-1}`:'')};
/* Unit drills: mostly words you know or are learning, with a new word every 4th card that comes back 2 and 6 cards later */
let DG=null;
function dgInit(ws){DG={fam:shuf(ws.filter(w=>status(w)!='new')),nw:ws.filter(w=>status(w)=='new'),soon:[],n:0,last:null}}
function dgNext(){const g=DG;if(!g)return null;g.n++;const intro=g.nw.length&&(g.fam.length<3||g.n%4==0),due=g.soon.findIndex(x=>x.at<=g.n&&x.w!=g.last);let w;
 if(intro){w=g.nw.shift();g.soon.push({w,at:g.n+2},{w,at:g.n+6});g.fam.push(w)}
 else if(due>=0)w=g.soon.splice(due,1)[0].w;
 else{const c=g.fam.filter(x=>x!=g.last);w=c.length?c[Math.random()*c.length|0]:g.fam[0]}
 g.last=w;return w||null}
function startDrill(){hfStop();const ws=drillPool(drillT);DRC={};for(const w of ws)if(w.startsWith('x:'))DRC[w]={ivl:0,ease:2.5,reps:1,lapses:0,due:0,zh:'',en:''};else if(!S.cards[w]){const [zh,en]=ctxFor(w);DRC[w]={ivl:0,ease:2.5,reps:1,lapses:0,due:0,zh,en}}if(!ws.length){drillT=null;startCards();return}practice=true;pendingDrill=false;if(drillT[0]=='x:')txInit();else dgInit(ws);if(curMode()=='listen'){renderHF();return}Q=DG?[dgNext(),dgNext()].filter(Boolean):shuf(ws);shown=false;done=0;quiz=buildQuiz(Q[0]);renderCard()}
const dueCount=()=>new Set([...dueList(),...(practice?[]:Q.filter(w=>S.cards[w]))]).size;
setInterval(()=>{if(!ready||!S?.setup)return;stats();if(location.hash=='#cards'&&!Q.length&&!(blkN()&&done)&&!(SP&&SP.state=='run')&&!['speed','listen'].includes(curMode())&&dueList().length)startCards()},20000);
function startCards(ahead){if(curMode()=='listen'){if(!(practice&&drillT))practice=false;renderHF();return}hfStop();practice=false;BLK=null;LOOP=false;if(curMode()=='speed'){renderSpeed();return}if(Array.isArray(ahead)){Q=ahead.filter(w=>S.cards[w]);shown=false;done=0;quiz=Q[0]?buildQuiz(Q[0]):null;renderCard();return}Q=ahead?Object.keys(S.cards).sort((a,b)=>S.cards[a].due-S.cards[b].due).slice(0,20):radMix(dueList());if(!ahead){const m=[...MISS].filter(w=>S.cards[w]&&!Q.includes(w));Q=Q.concat(m);if(blkN()){const dl=Q.filter(w=>!MISS.has(w)),ms=Q.filter(w=>MISS.has(w));Q=ms.concat(dl).slice(0,blkN());BLK={w:[...Q],miss:false,pass:1}}}shown=false;done=0;quiz=Q[0]?buildQuiz(Q[0]):null;renderCard()}
