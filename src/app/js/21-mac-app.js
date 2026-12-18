/*<mac>*//* ---------- Mac app ---------- */
let dk=null,remT=null,trayOn=false;
function trayIcon(){const c=document.createElement('canvas');c.width=c.height=36;const x=c.getContext('2d');x.fillStyle='#000';x.font='700 30px "Noto Serif SC","Songti SC",serif';x.textAlign='center';x.textBaseline='middle';x.fillText('读',18,20);return c.toDataURL('image/png')}
function trayUpdate(due){if(!trayOn||!dk?.tray)return;dk.tray.set({icon:trayIcon(),title:due?String(due):'',toolTip:due?`${due} flashcards due · ${streak()}-day streak`:`${streak()}-day streak`,menu:[{label:'Open reader',click:()=>{dk.window.show();location.hash='#read'}},{label:due?`Review ${due} cards`:'Flashcards',click:()=>{dk.window.show();location.hash='#cards'}}]}).catch(()=>{trayOn=false})}
async function startRem(){
 if(!dk?.window)return;
 try{const st=await dk.permissions.state();if(st['menu-bar']=='granted'){trayOn=true;trayUpdate(dueList().length)}if(st.notifications!='granted')return}catch(e){return}
 clearInterval(remT);
 const tick=()=>{const r=S.set.rem;if(!r?.on)return;const [h,m]=(r.t||'08:00').split(':').map(Number);const n=new Date();
  if(n.getHours()*60+n.getMinutes()<h*60+m||r.last==dkey(0))return;
  S.set.rem={...r,last:dkey(0)};save();const due=dueList().length,st=streak();
  dk.notification.show({body:`早上好! ${due?`${due} flashcards are waiting. `:''}${st?`Keep your ${st}-day streak going`:'Start a streak today'} with a few minutes of reading.`}).catch(()=>{})};
 tick();remT=setInterval(tick,60000);
}
function appIcon(){const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.fillStyle='#c8281f';x.beginPath();x.roundRect(16,16,224,224,48);x.fill();x.strokeStyle='#fff';x.lineWidth=8;x.beginPath();x.roundRect(52,52,152,152,22);x.stroke();x.fillStyle='#fff';x.font='700 112px "Noto Serif SC","Songti SC",serif';x.textAlign='center';x.textBaseline='middle';x.fillText('读',128,134);return c.toDataURL('image/png')}
(async()=>{
 if(!window.claude?.use)return;
 try{dk=await window.claude.use('desktop')}catch(e){return}
 if(!dk)return;
 if(dk.window){document.documentElement.classList.add('inapp');
  try{await document.fonts.load('700 112px "Noto Serif SC"','读')}catch(e){}
  dk.app?.dock?.setIcon(appIcon()).catch(()=>{});
  dk.window.setOptions({titleBarStyle:'hiddenInset',dragHeight:36,width:1200,height:860,minWidth:420,minHeight:500}).catch(()=>{});
  stats();if(S.set.rem?.on)startRem();return}
 const b=$('inst');
 const offer=st=>{if(st=='opened'||st=='cancelled')return;const open=st=='installed'&&dk.install.open;
  if(open||st=='available'){b.hidden=false;b.textContent=open?'Open Mac app':'Install as Mac app';b.onclick=()=>dk.install[open?'open':'request']().then(offer,()=>{})}else b.hidden=true};
 try{offer(await dk.install.state())}catch(e){}
})();
/*</mac>*/
boot().catch(e=>{console.error(e);const l=$('load');if(l)l.textContent='Could not load the dictionary. Reload the page to try again.'});
