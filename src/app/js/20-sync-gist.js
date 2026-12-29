/* ---------- standalone sync (private GitHub gist) ---------- */
const TK='mgr1tok',GK='mgr1gist',GH='https://api.github.com',GF='reader-progress.json';
let gsBusy=false,gsAgain=false;
const ghH=()=>({Authorization:'Bearer '+localStorage.getItem(TK),Accept:'application/vnd.github+json','Content-Type':'application/json'});
function packS(){saveLocal();const o={...S};delete o.set;delete o.dirty;return o}
function mergeIn(R){if(!R||!R.v)return;
 if((R.resetAt||0)>(S.resetAt||0)){const keep=S.set;S=Object.assign(blank(),R);S.set=keep;KW=new Set(S.kw);KC=new Set(S.kc);return}
 if((S.resetAt||0)>(R.resetAt||0))return;
 const mx=(a,b)=>{for(const k in b||{})if(typeof b[k]=='number')a[k]=Math.max(a[k]||0,b[k])};
 for(const f of ['ka','kx','del'])S[f]=S[f]||{};mx(S.ka,R.ka);mx(S.kx,R.kx);mx(S.del,R.del);
 const live=w=>!((S.kx[w]||0)>(S.ka[w]||0));
 KW=new Set([...KW,...(R.kw||[])].filter(live));KC=new Set([...KC,...(R.kc||'')].filter(live));
 const rc=R.cards||{};for(const w in rc){const a=S.cards[w],b=rc[w];if(!a||(b.m||0)>(a.m||0)||((b.m||0)==(a.m||0)&&(b.reps||0)>(a.reps||0)))S.cards[w]=b}
 for(const w in S.cards){const c=S.cards[w];if((S.del[w]||0)>(c.m||c.add||0))delete S.cards[w];else KW.delete(w)}
 mx(S.read,R.read);mx(S.days,R.days);
 S.rk=S.rk||{};const rr=R.rk||{};for(const k in rr){const a=S.rk[k],b=rr[k];if(!a||(b.m||0)>(a.m||0))S.rk[k]=b}
 const ids=new Set(S.gen.map(t=>t.id));for(const t of R.gen||[])if(!ids.has(t.id))S.gen.push(t);
 mergeGx(JSON.stringify({log:R.log||{},g:R.g||{},tm:R.tm||{}}));if(R.setup)S.setup=true}
async function gistId(){let id=localStorage.getItem(GK);if(id)return id;
 for(let pg=1;pg<6;pg++){const r=await fetch(`${GH}/gists?per_page=100&page=${pg}`,{headers:ghH(),cache:'no-store'});if(!r.ok)throw r.status;const a=await r.json();const g=a.find(x=>x.files&&x.files[GF]);if(g){localStorage.setItem(GK,g.id);return g.id}if(a.length<100)break}
 const r=await fetch(GH+'/gists',{method:'POST',headers:ghH(),body:JSON.stringify({description:'Mandarin reader progress',public:false,files:{[GF]:{content:JSON.stringify(packS())}}})});if(!r.ok)throw r.status;const g=await r.json();localStorage.setItem(GK,g.id);return g.id}
async function gsync(){if(!SA||!localStorage.getItem(TK))return;if(!navigator.onLine)return 'net';if(gsBusy){gsAgain=true;return}gsBusy=true;let res='ok';
 try{const id=await gistId();const r=await fetch(`${GH}/gists/${id}`,{headers:ghH(),cache:'no-store'});
  if(r.status==404)localStorage.removeItem(GK);if(!r.ok)throw r.status;
  const f=(await r.json()).files[GF];let txt=f?.content||'';if(f?.truncated)txt=await(await fetch(f.raw_url,{cache:'no-store'})).text();
  const before=JSON.stringify(packS());let R=null;try{R=JSON.parse(txt)}catch(e){}
  if(R&&R.setup&&!S.setup){mergeIn(R);S.set.cur=S.set.cur||'t01';$('setup').classList.remove('on')}else if(R)mergeIn(R);
  saveLocal();const out=JSON.stringify(packS());
  if(out!=txt&&S.setup){const p=await fetch(`${GH}/gists/${id}`,{method:'PATCH',headers:ghH(),body:JSON.stringify({files:{[GF]:{content:out}}})});if(!p.ok)throw p.status}
  if(out!=before){stats();if(location.hash!='#cards')route()}
  localStorage.removeItem('mgr1bad');$('syncwarn').hidden=true;setSync('Synced at '+new Date().toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})+'.')
 }catch(e){res=e==401||e==403?'auth':'net';if(res=='auth'&&S.setup){localStorage.removeItem(TK);localStorage.setItem('mgr1bad','1');$('syncwarn').hidden=false;renderGs()}setSync(e==401||e==403?'GitHub did not accept this key. Paste a new one.':'Not synced yet. Progress is saved here and syncs when you are back online.')}
 gsBusy=false;if(gsAgain){gsAgain=false;setTimeout(gsync,1000)}return res}
function renderGs(){if(!SA)return;$('syncwarn').hidden=!localStorage.getItem('mgr1bad');const on=!!localStorage.getItem(TK);$('gsrow').hidden=on;$('gsoff').hidden=!on;if(!on)setSync('Progress is saved on this device.')}
if(SA){
 let bip=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();bip=e;const b=$('inst');b.hidden=false;b.textContent='Install app';b.onclick=async()=>{b.hidden=true;try{bip.prompt();await bip.userChoice}catch(_){}bip=null}});addEventListener('appinstalled',()=>{$('inst').hidden=true});
 $('remrow').hidden=true;$('remst').hidden=true;$('remh').hidden=true;$('gsbox').hidden=false;
 $('gsgo').addEventListener('click',()=>{const v=$('gstok').value.trim();if(!v)return;localStorage.removeItem('mgr1bad');localStorage.setItem(TK,v);localStorage.removeItem(GK);$('gstok').value='';renderGs();setSync('Syncing…');gsync()});
 $('ssync').hidden=false;$('stgo').addEventListener('click',()=>{const v=$('stok').value.trim();if(!v)return;localStorage.setItem(TK,v);localStorage.removeItem(GK);$('stok').value='';$('stok').placeholder='Syncing…';renderGs();gsync().then(r=>{if(S.setup)return;if(r=='auth'){localStorage.removeItem(TK);renderGs();$('stok').placeholder='GitHub did not accept this key'}else if(r=='net')$('stok').placeholder='Could not reach GitHub. Try again online'; else{$('ssync').innerHTML='<span class="mute">Connected. This device will share its progress once you start.</span>'}})});
 $('gsoff').addEventListener('click',()=>{localStorage.removeItem(TK);localStorage.removeItem('mgr1bad');localStorage.removeItem(GK);renderGs()});
 addEventListener('online',gsync);
 document.addEventListener('visibilitychange',()=>gsync());
 setInterval(gsync,5*60000);
}

