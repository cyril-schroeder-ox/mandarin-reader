/* ---------- routing ---------- */
function stats(){unitCheck();
 if(!ready)return;renderQuest();const due=dueCount();
 const nk=WORDS.filter(w=>status(w)=='known').length;msCheck(nk);
 $('stats').innerHTML=`<div><b>${streak()}</b>day streak</div><div><b>${newToday()}</b>new words today</div><div><b>${nk}</b>words known</div>`;
 trayUpdate(due);
 dk?.app?.dock?.setBadge(due?String(due):'').catch(()=>{});
 const a=document.querySelector('nav a[data-v=cards]');a.innerHTML='Flashcards'+(due?`<span class="pill">${due}</span>`:'');
}
function route(){hfStop();if(isSpeaking())stopSpeak();
 if(!ready)return;hidePop();if(SP){clearInterval(SP.iv);SP=null}
 const v=(location.hash.slice(1)||'read');const ok=['read','library','cards','words','settings'].includes(v)?v:'read';
 document.querySelectorAll('.view').forEach(s=>s.classList.toggle('on',s.id=='v-'+ok));
 document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('on',a.dataset.v==ok));
 if(ok=='read')renderRead();if(ok=='library')renderLib();if(ok=='cards'){if(drillT&&(pendingDrill||practice))startDrill();else{drillT=null;startCards(pendingQ||undefined)}pendingQ=null}if(ok=='words')renderWords();if(ok=='settings')renderRem();stats();
}
addEventListener('hashchange',route);

