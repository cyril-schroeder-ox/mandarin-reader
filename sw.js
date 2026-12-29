const V='r-139b87a355',F='fonts-1',K='strokes-1';
const CORE=["./", "manifest.webmanifest", "index.html", "words.json", "chars.json", "parts.json", "uses.json", "rads.json", "fonts/serif.woff2", "fonts/sans.woff2", "hanzi-writer.min.js", "icon-192.png", "icon-512.png", "any-192.png", "any-512.png"];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(CORE.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('r-')&&k!=V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
const FONT=/^https:\/\/(fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.jsdelivr\.net)\//;
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!='GET')return;const u=new URL(r.url);
 if(u.origin==location.origin&&u.pathname.includes('/audio/')){e.respondWith(u.pathname.endsWith('.json')?fetch(r).catch(()=>caches.match(r,{ignoreSearch:true})):caches.match(r,{ignoreSearch:true}).then(h=>h||fetch(r)));return}
 if(u.origin==location.origin&&/\/fonts\/(kai|xing|cao)\./.test(u.pathname)){e.respondWith(caches.open(F).then(async c=>{const hit=await c.match(r,{ignoreSearch:true});if(hit)return hit;const x=await fetch(r);if(x.ok)c.put(r,x.clone());return x}));return}
 if(u.origin==location.origin&&u.pathname.includes('/strokes/')){e.respondWith(caches.open(K).then(async c=>{const hit=await c.match(r,{ignoreSearch:true});if(hit)return hit;const x=await fetch(r);if(x.ok)c.put(r,x.clone());return x}));return}
 if(u.origin==location.origin){e.respondWith(caches.open(V).then(async c=>{const hit=await c.match(r,{ignoreSearch:true})||(r.mode=='navigate'?await c.match('index.html'):null);
  const net=fetch(u.href,{cache:'no-cache'}).then(x=>{if(x.ok)c.put(r,x.clone());return x}).catch(()=>hit);return hit||net}));return}
 if(FONT.test(r.url)){e.respondWith(caches.open(F).then(async c=>{const hit=await c.match(r);if(hit)return hit;try{const x=await fetch(r);if(x.ok||x.type=='opaque')c.put(r,x.clone());return x}catch(err){return new Response('',{status:504})}}))}
});
