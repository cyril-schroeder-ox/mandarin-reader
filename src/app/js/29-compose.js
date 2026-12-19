/* ---------- write a sentence with recent words; Claude corrects it (Claude version only) ---------- */
let CMPW=null;
function cmpPick(){const ws=wKeys().filter(w=>D.has(w)).sort((a,b)=>(S.cards[b].add||0)-(S.cards[a].add||0)).slice(0,15);CMPW=shuf(ws).slice(0,2);return CMPW}
function composeHTML(){if(!sample||wKeys().length<2)return '';const ws=CMPW||cmpPick();
 return `<h2 style="margin-top:26px">Write a sentence</h2><div class="row cmpw" lang="zh-CN">${ws.map(w=>`<span title="${esc(pyOf(w))} · ${esc(mean3(w))}">${esc(w)}</span>`).join('')}<button class="icon" id="cmpn" aria-label="Other words"><svg viewBox="0 0 24 24" width="18" height="18" style="fill:none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5"/></svg></button></div><textarea id="cmpi" rows="2" lang="zh-CN" style="margin-top:10px"></textarea><div class="row" style="margin-top:10px"><button class="btn ghost" id="cmpc">Check</button></div><div id="cmpo"></div>`}
function composeWire(){
 $('cmpn')?.addEventListener('click',()=>{cmpPick();renderWords()});
 $('cmpc')?.addEventListener('click',async()=>{const t=$('cmpi').value.trim(),o=$('cmpo');if(!t)return;o.innerHTML='<p class="mute">Checking…</p>';
  const pr=`You correct a Mandarin learner's sentence. They know about ${KC.size} characters and were asked to use: ${CMPW.join(', ')}.\nTheir sentence (may contain pinyin or mistakes): ${t}\nReply with JSON only: {"ok":true|false,"zh":"the corrected sentence in simplified Chinese, as close to theirs as possible","en":"natural English translation","note":"one or two short sentences on what was wrong, or a short word of praise if nothing was"}`;
  try{const r=await sample(pr,{modelTier:'quick'});const j=JSON.parse(String(r.text).replace(/^[^{]*/,'').replace(/[^}]*$/,''));
   o.innerHTML=`<div class="cmpr ${j.ok?'ok':''}"><div class="ctx" lang="zh-CN">${zhWrap(j.zh||t)}</div><div class="mute">${esc(j.en||'')}</div><p>${esc(j.note||'')}</p><div class="row"><button class="btn ghost sm" id="cmpa">Add card</button><button class="icon" data-say="${esc(j.zh||t)}" aria-label="Listen">${SPK}</button></div></div>`;
   o.querySelector('[data-say]').addEventListener('click',e=>speak(e.currentTarget.dataset.say,.8));
   $('cmpa').addEventListener('click',e=>{addSent(j.zh||t,j.en||'');e.target.disabled=true;e.target.textContent='Added'})}
  catch(err){o.innerHTML=`<p class="mute">${err?.code=='rate_limited'?'Too many requests right now. Try again in a minute.':'Corrections are not available right now.'}</p>`}})}
