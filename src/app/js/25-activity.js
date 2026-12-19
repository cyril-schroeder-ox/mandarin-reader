/* ---------- activity: minutes studied per day (per device, merged by max), shown as a year grid ---------- */
const DEV=(()=>{try{let d=localStorage.mgr1dev;if(!d){d=Math.random().toString(36).slice(2,8);localStorage.mgr1dev=d}return d}catch(e){return 'x'}})();
let actT=Date.now(),actN=0;
['pointerdown','keydown','wheel','touchstart'].forEach(ev=>addEventListener(ev,()=>{actT=Date.now()},{passive:true,capture:true}));
setInterval(()=>{if(!ready||!S?.setup)return;const vis=document.visibilityState=='visible'&&Date.now()-actT<60e3,hf=HF&&HF.on;if(!vis&&!hf&&!REC.on)return;
 const k=dkey(0),t=S.tm=S.tm||{},d=t[k]=t[k]||{};d[DEV]=(d[DEV]||0)+15;if(++actN%8==0)save();else saveLocal()},15e3);
const daySec=k=>{const d=(S.tm||{})[k];return d?Object.values(d).reduce((a,b)=>a+b,0):0};
function mergeTm(T){if(!T)return;const t=S.tm=S.tm||{};for(const k in T){const d=t[k]=t[k]||{};for(const v in T[k])d[v]=Math.max(d[v]||0,T[k][v])}}
const fmtMin=s=>{const m=Math.round(s/60);return m<60?`${m} min`:`${Math.floor(m/60)} h ${m%60?m%60+' min':''}`.trim()};
function renderHeat(){const el=$('heat');if(!el)return;const W=53,end=new Date();end.setHours(12,0,0,0);
 const start=new Date(end);start.setDate(start.getDate()-(W-1)*7-((end.getDay()+6)%7));
 const lvl=(s,p)=>s>=1800?4:s>=900?3:s>=300?2:s>0||p?1:0;let cols='',mon='',lastM=-1,days=0,tot=0;
 for(let w=0;w<W;w++){let col='';for(let r=0;r<7;r++){const d=new Date(start);d.setDate(start.getDate()+w*7+r);if(d>end){col+='<i class="x"></i>';continue}
   const k=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'),s=daySec(k),p=(S.days[k]||0)>0,l=lvl(s,p);if(l){days++;tot+=s}
   col+=`<i class="l${l}" title="${d.toLocaleDateString([], {month:'short',day:'numeric'})}${s?' · '+fmtMin(s):p?' · studied':''}"></i>`}
  const fd=new Date(start);fd.setDate(start.getDate()+w*7);const m=fd.getMonth();mon+=`<span>${m!=lastM&&fd.getDate()<=7?fd.toLocaleDateString([], {month:'short'}):''}</span>`;if(fd.getDate()<=7)lastM=m;cols+=`<div>${col}</div>`}
 el.innerHTML=`<div class="hsc"><div class="hm">${mon}</div><div class="hg">${cols}</div></div><div class="hl"><span>${days} day${days==1?'':'s'}${tot?' · '+fmtMin(tot):''}</span><span class="hk">Less <i class="l0"></i><i class="l1"></i><i class="l2"></i><i class="l3"></i><i class="l4"></i> More</span></div>`;
 const sc=el.querySelector('.hsc');sc.scrollLeft=sc.scrollWidth;
 $('bestx').textContent=`Best streak: ${best()} day${best()==1?'':'s'}`}
