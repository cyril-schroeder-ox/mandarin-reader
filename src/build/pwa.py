# Build the standalone offline web app (PWA) into ../pwa from index.html + data files.
import json,hashlib,shutil,os,sys
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));O=sys.argv[1] if len(sys.argv)>1 else os.path.join(os.path.dirname(R),'pwa')
os.makedirs(O,exist_ok=True)
s=open(os.path.join(R,'index.html'),encoding='utf-8').read()
head='''<link rel="manifest" href="manifest.webmanifest">
<meta name="theme-color" content="#c8281f">
<link rel="icon" href="any-192.png">
<link rel="apple-touch-icon" href="icon-192.png">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
'''
s=s.replace('<title>',head+'<title>',1)
s=s.replace('</body>','<script>if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js");try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}</script>\n</body>',1)
open(os.path.join(O,'index.html'),'w',encoding='utf-8').write(s)
for f in ['words.json','chars.json','parts.json']:shutil.copy(os.path.join(R,f),O)
for f in ['icon-192.png','icon-512.png','any-192.png','any-512.png']:shutil.copy(os.path.join(R,'build',f),O)
h=hashlib.sha1()
for f in ['index.html','words.json','chars.json','parts.json']:h.update(open(os.path.join(O,f),'rb').read())
V=h.hexdigest()[:10]
json.dump({"name":"Mandarin graded reader","short_name":"读","start_url":"./","scope":"./","display":"standalone","background_color":"#c8281f","theme_color":"#c8281f",
 "icons":[{"src":"any-192.png","sizes":"192x192","type":"image/png","purpose":"any"},{"src":"any-512.png","sizes":"512x512","type":"image/png","purpose":"any"},{"src":"icon-192.png","sizes":"192x192","type":"image/png","purpose":"maskable"},{"src":"icon-512.png","sizes":"512x512","type":"image/png","purpose":"maskable"}]},
 open(os.path.join(O,'manifest.webmanifest'),'w'),ensure_ascii=False)
open(os.path.join(O,'sw.js'),'w').write('''const V='r-%s',F='fonts-1';
const CORE=['./','index.html','words.json','chars.json','parts.json','manifest.webmanifest','icon-192.png','icon-512.png','any-192.png','any-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!=V&&k!=F).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
const FONT=/^https:\\/\\/(fonts\\.googleapis\\.com|fonts\\.gstatic\\.com|cdn\\.jsdelivr\\.net)\\//;
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!='GET')return;const u=new URL(r.url);
 if(u.origin==location.origin){e.respondWith(caches.open(V).then(async c=>{const hit=await c.match(r,{ignoreSearch:true})||(r.mode=='navigate'?await c.match('index.html'):null);
  const net=fetch(r).then(x=>{if(x.ok)c.put(r,x.clone());return x}).catch(()=>hit);return hit||net}));return}
 if(FONT.test(r.url)){e.respondWith(caches.open(F).then(async c=>{const hit=await c.match(r);if(hit)return hit;try{const x=await fetch(r);if(x.ok||x.type=='opaque')c.put(r,x.clone());return x}catch(err){return new Response('',{status:504})}}))}
});
'''%V)
open(os.path.join(O,'.nojekyll'),'w').write('')
print('built',O,V)
