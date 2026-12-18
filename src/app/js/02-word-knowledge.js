/* ---------- word knowledge ---------- */
function status(w){
 if(!HAN.test(w))return 'p';
 const c=S.cards[w];
 if(c)return c.ivl>=21?'known':'learn';
 if(KW.has(w))return 'known';
 if(w.length==1&&KC.has(w))return 'known';
 return 'new';
}
function autoKnown(){
 for(const [w,e] of D){if(e.lv&&e.lv<=3&&w.length>1&&[...w].every(c=>KC.has(c)))KW.add(w)}
}
function pyOf(w,gl){
 const e=D.get(w);if(e)return e.f[0][0];
 if(gl&&gl[w])return gl[w][0];
 return [...w].map(c=>(CH.get(c)?.p||'').split('/')[0]).join(' ');
}
function meanOf(w,gl){const e=D.get(w);if(e)return e.f.map(f=>f[1]).join('; ');if(gl&&gl[w])return gl[w][1];return [...w].map(c=>CH.get(c)?.d||'').join(' + ')}
function tone(s){const n=s.normalize('NFD');if(/̄/.test(n))return 1;if(/́/.test(n))return 2;if(/̌/.test(n))return 3;if(/̀/.test(n))return 4;return 5}
function pyHTML(p){return String(p).normalize('NFC').split(/\s+/).map(s=>`<span class="t${tone(s)}">${esc(s)}</span>`).join(' ')}

