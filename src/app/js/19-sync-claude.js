/* ---------- sync (per-person, private) ---------- */
const hex=w=>[...w].map(c=>c.codePointAt(0).toString(16)).join('-');
const P=s=>`data/users/${uid}/${s}`;
function setSync(t){$('sync').textContent=t}
function fail(){if(!S.dirty){S.dirty=true;try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}setSync('Offline: your progress is saved here and will sync when you are back online.')}
async function pushProfile(){if(!db||!uid||!S.setup)return false;try{saveLocal();await db.doc(P('profile')).set({v:1,setup:true,kc:S.kc,kw:S.kw.join('|'),set:S.set,read:S.read,days:S.days,gx:JSON.stringify({log:S.log,g:S.g,tm:S.tm||{}}),rk:JSON.stringify(S.rk||{}),at:Date.now()});setSync('Progress is saved to your Claude account and syncs across devices.');return true}catch(e){fail();return false}}
async function pushCard(w,del,sy){if(!sy){if(del||!S.cards[w])(S.del=S.del||{})[w]=Date.now();else S.cards[w].m=Date.now()}if(!db||!uid)return true;try{const d=db.doc(P('lists/cards/'+hex(w)));del||!S.cards[w]?await d.delete():await d.set({w,...S.cards[w]});return true}catch(e){fail();return false}}
async function pushText(t){if(!db||!uid)return true;try{await db.doc(P('lists/texts/'+t.id)).set({j:JSON.stringify(t)});return true}catch(e){fail();return false}}
let syncing=false;
async function pushAll(){if(!db||!uid||syncing)return;syncing=true;let ok=await pushProfile();
 if(ok)try{const cs=await db.collection(P('lists/cards')).get();for(const x of cs.docs){const w=x.data().w;if(w&&!S.cards[w])ok=await pushCard(w,true,1)&&ok}}catch(e){ok=false}
 for(const w in S.cards){if(!ok)break;ok=await pushCard(w,0,1)}for(const t of S.gen){if(!ok)break;ok=await pushText(t)}
 if(ok&&S.dirty){S.dirty=false;saveLocal()}syncing=false}
addEventListener('online',()=>{if(S.dirty)pushAll()});
setInterval(()=>{if(S.dirty&&navigator.onLine)pushAll()},60000);
(async()=>{
 const use=window.claude?.use;if(!use)return;
 try{sample=await window.claude.use('sample');if(sample){$('genbox').hidden=false;setTimeout(topUp,8000)}}catch(e){}
 try{tts=await window.claude.use('tts')}catch(e){}
 try{
  const u=await window.claude.use('user');db=await window.claude.use('db');if(!u||!db){db=null;return}
  uid=await u.id();if(!uid){db=null;return}
  const p=await db.doc(P('profile')).get();
  if(p.metadata?.fromCache&&!p.exists)return;
  if(p.exists&&S.dirty){await pushAll()}
  else if(p.exists){
   const d=p.data();S.setup=true;S.kc=d.kc||'';S.kw=(d.kw||'').split('|').filter(Boolean);S.set=Object.assign(blank().set,d.set||{});S.read={...(d.read||{})};const dd=d.days||{};for(const k in dd)S.days[k]=Math.max(S.days[k]||0,dd[k]);mergeGx(d.gx);try{const rr=JSON.parse(d.rk||'{}');S.rk=S.rk||{};for(const k in rr){const a=S.rk[k],b=rr[k];if(!a||(b.m||0)>(a.m||0))S.rk[k]=b}}catch(e){}
   const cs=await db.collection(P('lists/cards')).get();const cards={};cs.docs.forEach(x=>{const c={...x.data()};if(c.w){const w=c.w;delete c.w;cards[w]=c}});S.cards=cards;
   const ts=await db.collection(P('lists/texts')).get();S.gen=ts.docs.map(x=>{try{return JSON.parse(x.data().j)}catch(e){return null}}).filter(Boolean).sort((a,b)=>b.id.localeCompare(a.id));
   KW=new Set(S.kw);KC=new Set(S.kc);saveLocal();$('setup').classList.remove('on');setSync('Progress is saved to your Claude account and syncs across devices.');route();
  }else if(S.setup){await pushAll()}
 }catch(e){db=null;setSync('Progress is saved in this browser.')}
})();

