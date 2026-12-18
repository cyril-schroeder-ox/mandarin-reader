/* ---------- segmentation ---------- */
const segCache=new Map();
function seg(s,gl){
 const k=s+'|'+(gl?Object.keys(gl).join(''):'');if(segCache.has(k))return segCache.get(k);
 const out=[];let i=0;const a=[...s];
 while(i<a.length){
  if(!HAN.test(a[i])){let j=i;while(j<a.length&&!HAN.test(a[j]))j++;out.push(a.slice(i,j).join(''));i=j;continue}
  let L=Math.min(MAXL,a.length-i);
  for(;L>1;L--){const p=a.slice(i,i+L).join('');if(D.has(p)||(gl&&gl[p]))break}
  out.push(a.slice(i,i+L).join(''));i+=L;
 }
 segCache.set(k,out);return out;
}
const allTexts=()=>[...TEXTS,...S.gen];
const textById=id=>allTexts().find(t=>t.id==id)||TEXTS[0];
function newWords(t){const s=new Set();for(const [zh] of t.s)for(const w of seg(zh,t.gl))if(status(w)=='new')s.add(w);return [...s]}
function unknownInText(t){const s=new Set();for(const [zh] of t.s)for(const w of seg(zh,t.gl)){const st=status(w);if(st=='new'||st=='learn')s.add(w)}return [...s]}

