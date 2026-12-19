function modesHTML(){return `<div class="row" style="justify-content:space-between;margin-bottom:10px">${!['mix','speed','tones','parts','write'].includes(curMode())?`<span class="seg sm" id="pyu"><button data-u="w" class="${S.set.pyu!='s'?'on':''}">Words</button><button data-u="s" class="${S.set.pyu=='s'?'on':''}">Sentences</button></span>`:''}${['mix','mcm','mcw'].includes(curMode())&&!weakOn()&&!partOn()&&!tpOn()&&!gmOn()?`<span class="seg sm" id="ansm"><button data-a="c" class="${!flipOn()?'on':''}">Choices</button><button data-a="f" class="${flipOn()?'on':''}">Flip</button></span>`:''}<select id="fmode" aria-label="Quiz mode" style="margin-left:auto">${MODES.map(([k,l])=>`<option value="${k}" ${curMode()==k?'selected':''}>${l}</option>`).join('')}</select></div>`}
let practice=false,drillT=null,pendingDrill=false;
const drillWords=t=>t?[...new Set([t.title,...t.s.map(x=>x[0])].flatMap(zh=>seg(zh,t.gl)))].filter(w=>S.cards[w]||D.has(w)&&okNew(w)).concat(Object.keys(S.cards).filter(k=>S.cards[k].s&&S.cards[k].tid==t.id)):[];
const drillPool=ids=>[...new Set(ids.flatMap(id=>id=='p:'?partPool():id=='t:'?tpPool():id=='g:'?gmPool():id=='w:'?weakList():id.startsWith('u:')?uWords(unitBy(id.slice(2))||{w:[]}):drillWords(allTexts().find(t=>t.id==id))))];
const drillName=ids=>{const a=ids[0]||'';if(a=='w:')return 'Weak spots';if(a=='p:')return 'Character parts';if(a=='t:')return 'Tone pairs';if(a=='g:')return 'Measure words and grammar';return (a.startsWith('u:')?unitBy(a.slice(2))?.n||'':textById(a).title)+(ids.length>1?` +${ids.length-1}`:'')};
/* Unit drills: mostly words you know or are learning, with a new word every 4th card that comes back 2 and 6 cards later */
let DG=null;
function dgInit(ws){DG={fam:shuf(ws.filter(w=>status(w)!='new')),nw:ws.filter(w=>status(w)=='new'),soon:[],n:0,last:null}}
function dgNext(){const g=DG;if(!g)return null;g.n++;const intro=g.nw.length&&(g.fam.length<3||g.n%4==0),due=g.soon.findIndex(x=>x.at<=g.n&&x.w!=g.last);let w;
 if(intro){w=g.nw.shift();g.soon.push({w,at:g.n+2},{w,at:g.n+6});g.fam.push(w)}
 else if(due>=0)w=g.soon.splice(due,1)[0].w;
 else{const c=g.fam.filter(x=>x!=g.last);w=c.length?c[Math.random()*c.length|0]:g.fam[0]}
 g.last=w;return w||null}
function startDrill(){hfStop();const ws=drillPool(drillT);DRC={};for(const w of ws)if(!S.cards[w]){const [zh,en]=ctxFor(w);DRC[w]={ivl:0,ease:2.5,reps:1,lapses:0,due:0,zh,en}}if(!ws.length){drillT=null;startCards();return}practice=true;pendingDrill=false;dgInit(ws);if(curMode()=='listen'){renderHF();return}Q=DG?[dgNext(),dgNext()].filter(Boolean):shuf(ws);shown=false;done=0;quiz=buildQuiz(Q[0]);renderCard()}
const dueCount=()=>new Set([...dueList(),...(practice?[]:Q.filter(w=>S.cards[w]))]).size;
setInterval(()=>{if(!ready||!S?.setup)return;stats();if(location.hash=='#cards'&&!Q.length&&!(SP&&SP.state=='run')&&!['speed','listen'].includes(curMode())&&dueList().length)startCards()},20000);
function startCards(ahead){if(curMode()=='listen'){if(!(practice&&drillT))practice=false;renderHF();return}hfStop();practice=false;if(curMode()=='speed'){renderSpeed();return}if(Array.isArray(ahead)){Q=ahead.filter(w=>S.cards[w]);shown=false;done=0;quiz=Q[0]?buildQuiz(Q[0]):null;renderCard();return}Q=ahead?Object.keys(S.cards).sort((a,b)=>S.cards[a].due-S.cards[b].due).slice(0,20):dueList();shown=false;done=0;quiz=Q[0]?buildQuiz(Q[0]):null;renderCard()}
