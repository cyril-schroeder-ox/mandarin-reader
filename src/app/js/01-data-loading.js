/* ---------- data loading ---------- */
async function getJSON(u,label){
 const r=await fetch(u);const rd=r.body.getReader();let n=0,parts=[];
 for(;;){const {done,value}=await rd.read();if(done)break;parts.push(value);n+=value.length;$('lp').textContent=label+' '+Math.round(n/1024)+' KB'}
 const b=new Uint8Array(n);let o=0;for(const p of parts){b.set(p,o);o+=p.length}
 return JSON.parse(new TextDecoder().decode(b));
}
async function boot(){
 const w=await getJSON('words.json','words');
 w.forEach((x,i)=>{if(!D.has(x[0]))D.set(x[0],{f:x[1],lv:x[2],r:i})});WORDS=w.map(x=>x[0]);
 for(const k in EXTRA)D.set(k,{f:EXTRA[k],lv:D.get(k)?.lv??null,r:D.get(k)?.r??99999});
 const c=await getJSON('chars.json','characters');
 c.forEach((x,i)=>{CH.set(x[0],{p:x[1],d:x[2],h:x[3],r:i});CORDER.push(x[0])});
 try{radLoad(await getJSON('rads.json','radicals'))}catch(e){}
 ready=true;$("load").remove();if(SA){renderGs();gsync()}if(S.setup){applyFreeze();lvCheck(true)}
 if(!S.setup)openSetup();
 fetch('uses.json').then(r=>r.ok?r.json():{}).then(u=>{USES=u}).catch(()=>{});
 route();stats();hello();if(auOK())auLoad().then(async i=>{if(i){AU.state=(await auHave())?'ok':AU.state;if(AU.state!='ok')auFetch()}});
}

