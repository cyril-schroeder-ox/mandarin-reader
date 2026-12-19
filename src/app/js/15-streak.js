/* ---------- streak & daily goal ---------- */
const dkey=off=>{const d=new Date();d.setDate(d.getDate()-off);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const goal=()=>1;
const newToday=()=>{const t=new Date();t.setHours(0,0,0,0);return Object.values(S.cards).filter(c=>c.add>=+t&&!c.s).length};
const pts=off=>S.days[dkey(off)]||0;
const okDay=off=>pts(off)>=goal()||!!S.g.frozen[dkey(off)];
function hello(){const k=dkey(0);if(!S.setup||localStorage.mgr1hi==k)return;const first=!localStorage.mgr1hi;localStorage.mgr1hi=k;if(first)return;
 const h=new Date().getHours(),st=streak(),due=dueList().length;
 $('hig').textContent=h<11?'早上好':h<18?'下午好':'晚上好';$('hih').textContent='Welcome back!';
 $('hit').textContent=st>1?`🔥 ${st}-day streak. Lovely work.`:st==1?'🔥 Your streak has started. Nice!':due?`${due} card${due==1?'':'s'} ready when you are.`:'Good to see you. Happy reading!';
 $('hi').classList.add('on')}
$('hib').addEventListener('click',()=>$('hi').classList.remove('on'));$('hi').addEventListener('click',e=>{if(e.target.id=='hi')$('hi').classList.remove('on')});
function streak(){let s=0,off=okDay(0)?0:1;while(okDay(off)){s++;off++}return s}
function applyFreeze(){let off=1;const gaps=[];while(off<8&&!okDay(off)){gaps.push(off);off++}
 if(gaps.length&&okDay(off)&&gaps.length<=S.g.frz){gaps.forEach(o=>S.g.frozen[dkey(o)]=1);S.g.frz-=gaps.length;save();toast(gaps.length>1?`${gaps.length} streak freezes used`:'Streak freeze used. Your streak is safe.')}}
const QUESTS=[{t:1,r:15},{n:5,r:10},{r:25},{t:2},{t:1,n:3},{r:20,n:3}];
const today0=()=>{const t=new Date();t.setHours(0,0,0,0);return +t};
function questNow(){const q=QUESTS[Math.floor((today0()-new Date(2026,0,1))/DAY)%QUESTS.length];const lg=S.log[dkey(0)]||[];
 const have={t:Object.values(S.read).filter(x=>x>=today0()).length,r:lg.length,n:newToday()};
 const lab={t:n=>`Read ${n} text${n>1?'s':''}`,r:n=>`${n} reviews`,n:n=>`Learn ${n} new words`};
 const parts=Object.keys(q).map(k=>({k,need:q[k],got:Math.min(have[k],q[k]),label:lab[k](q[k])}));return {parts,done:parts.every(p=>p.got>=p.need)}}
function renderQuest(){const el=$('quest');if(!el||!ready||!S.setup)return;const q=questNow(),k=dkey(0);
 if(q.done&&!S.g.qd[k]){S.g.qd[k]=1;saveLocal();clearTimeout(pt);pt=setTimeout(pushProfile,800);toast('Daily quest complete!')}
 el.innerHTML=`<b>Today</b>${q.parts.map(p=>`<span class="${p.got>=p.need?'qok':''}">${esc(p.label)} <i>${p.got>=p.need?'✓':`${p.got}/${p.need}`}</i></span>`).join('')}${S.g.frz?`<span class="mute qf">${S.g.frz} streak freeze${S.g.frz>1?'s':''}</span>`:''}${planHTML()}`;el.classList.toggle('done',q.done)}
function best(){const ks=Object.keys(S.days).filter(k=>S.days[k]>=goal()).sort();let b=0,r=0,prev=null;for(const k of ks){const d=new Date(k+'T12:00');r=prev&&(d-prev)<1.5*DAY?r+1:1;b=Math.max(b,r);prev=d}return b}
function addXP(n){const k=dkey(0),b=S.days[k]||0;S.days[k]=b+n;if(!b){const st=streak();if(st&&st%7==0&&!S.g.fe[k]){S.g.fe[k]=1;if(S.g.frz<2){S.g.frz++;toast(`${st}-day streak! You earned a streak freeze.`);return}}toast(`${st}-day streak!`)}}
function logReview(w,ok){const k=dkey(0);const c=S.cards[w];(S.log[k]=S.log[k]||[]).push(c&&c.reps>=2&&c.ivl>=1?[w,ok?1:0,1]:[w,ok?1:0]);const cut=dkey(14);for(const d in S.log)if(d<cut)delete S.log[d]}
function lvCheck(silent){const L=charLevels(),tot={},kn={};for(const [c,l] of L){if(l>6)continue;tot[l]=(tot[l]||0)+1;if(KC.has(c))kn[l]=(kn[l]||0)+1}
 for(const l in tot)if(kn[l]==tot[l]&&!S.g.lv.includes(+l)){S.g.lv.push(+l);if(!silent)toast(`All HSK ${l} characters known!`)}}
function msCheck(nk){if(!S.setup)return;const g=S.g,c=Math.floor(KC.size/50)*50,w=Math.floor(nk/100)*100;let m=null;
 if(g.mc==null)g.mc=c;else if(c>g.mc){g.mc=c;m=`${c} characters known!`}
 if(g.mw==null)g.mw=w;else if(w>g.mw){g.mw=w;m=m||`${w} words known!`}
 if(m)toast(m)}
const SUN='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/></svg>',MOON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/></svg>';
const isDark=()=>{const t=document.documentElement.dataset.theme;return t?t=='dark':matchMedia('(prefers-color-scheme: dark)').matches};
function drawThm(){const b=$('thm');if(b)b.innerHTML=isDark()?SUN:MOON}
$('thm').addEventListener('click',()=>{const t=isDark()?'light':'dark';document.documentElement.dataset.theme=t;try{localStorage.setItem('mgr1theme',t)}catch(e){}drawThm()});
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change',drawThm);drawThm();
let tt=null;function toast(m){const t=$('toast');t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),3500)}


/* Recall on mature reviews over the last 14 days scales review intervals toward the target recall. */
function recall(){let n=0,ok=0;for(let o=0;o<14;o++)for(const x of S.log[dkey(o)]||[])if(x[2]){n++;ok+=x[1]}return {n,r:n?ok/n:0}}
function ivlMul(){const {n,r}=recall();if(n<30)return 1;const T=S.set.tr||.9;const m=Math.log(T)/Math.log(Math.min(.99,Math.max(.5,r)));return 1+(Math.min(1.6,Math.max(.6,m))-1)*Math.min(1,n/100)}
