/* ---------- setup ---------- */
let SK=new Set();
function openSetup(){SK=new Set(KC.size?KC:CORDER.slice(0,120));drawSetup();$('setup').classList.add('on')}
function drawSetup(){$('sg').innerHTML=CORDER.slice(0,400).map(c=>`<button class="${SK.has(c)?'on':''}" data-c="${esc(c)}" lang="zh-CN" title="${esc(CH.get(c)?.p)}">${esc(c)}</button>`).join('');$('sc').textContent=SK.size+' characters selected'}
$('sg').addEventListener('click',e=>{const c=e.target.closest('[data-c]')?.dataset.c;if(!c)return;SK.has(c)?SK.delete(c):SK.add(c);e.target.closest('button').classList.toggle('on');$('sc').textContent=SK.size+' characters selected'});
$('sa').addEventListener('click',()=>{SK=new Set(CORDER.slice(0,Math.max(0,+$('sn').value||0)));drawSetup()});
$('sgo').addEventListener('click',()=>{KC=new Set(SK);autoKnown();lvCheck(true);S.setup=true;save();$('setup').classList.remove('on');pushAll();if(SA)setTimeout(gsync,300);route();if(!localStorage.mgr1tour)setTimeout(tourOpen,350)});

