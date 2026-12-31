"""Build both versions of the reader from src/.

  python3 src/build/build.py

- Repository root: the standalone offline app (PWA) served by GitHub Pages.
- dist/claude/: the Claude artifact version (index.html + data files), not committed.
"""
import json, hashlib, shutil, os, re

SRC = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ROOT = os.path.dirname(SRC)
DIST = os.path.join(ROOT, 'dist', 'claude')
DATA = ['words.json', 'chars.json', 'parts.json', 'uses.json']
ICONS = ['icon-192.png', 'icon-512.png', 'any-192.png', 'any-512.png']
FONTS = ['fonts/serif.woff2', 'fonts/sans.woff2']
# Optional handwriting fonts (subset like the others), fetched only when chosen in Settings.
XFONTS = ['fonts/kai.woff2', 'fonts/xing.woff2', 'fonts/cao.woff2']


def rd(p):
    return open(p, encoding='utf-8').read()


def wr(p, s):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    open(p, 'w', encoding='utf-8', newline='\n').write(s)


src = rd(os.path.join(SRC, 'index.src.html'))
# The page is assembled from src/app/: '@@include <path>' lines are replaced by that file's content.
src = re.sub(r'^@@include (\S+)\n', lambda m: rd(os.path.join(SRC, m.group(1))), src, flags=re.M)
assert '@@include' not in src
# Version shown in Settings: a hash of the assembled page, so a device can tell which build it runs.
src = src.replace('@@VER', hashlib.sha1(src.encode()).hexdigest()[:7])
texts = json.dumps(json.load(open(os.path.join(SRC, 'texts.json'), encoding='utf-8')), ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c')
assert src.count('__TEXTS__') == 1
html = src.replace('__TEXTS__', texts)
tiers = {}
for ln in open(os.path.join(SRC, 'data', 'survival.txt'), encoding='utf-8'):
    m = re.match(r'^(\d) \w+: (.*)$', ln.strip())
    if m:
        for w in m.group(2).split():
            tiers[w] = min(tiers.get(w, 9), int(m.group(1)))
surv = json.dumps(tiers, ensure_ascii=False, separators=(',', ':'))
assert html.count('__SURV__') == 1
html = html.replace('__SURV__', surv)
# Topic units, in learning order, from the situation groups in survival.txt
UNIT_NAMES = {'greetings': 'Greetings', 'basics': 'Basics', 'questions': 'Questions', 'numbers': 'Numbers', 'money': 'Money',
              'food': 'Eating out', 'places': 'Places', 'moving': 'Getting around', 'time': 'Time', 'communicate': 'Communicating',
              'emergency': 'Emergencies', 'people': 'People', 'shopping': 'Shopping', 'food2': 'Food and drink', 'hotel': 'Hotel',
              'transport2': 'Directions', 'time2': 'When and how often', 'feelings': 'Feelings', 'health': 'Health', 'talk': 'Small talk',
              'weather': 'Weather', 'actions': 'Everyday verbs', 'home_city': 'Around town', 'misc': 'Out and about', 'colours': 'Colours', 'countries': 'Countries and languages',
              'adjectives': 'Describing things', 'verbs': 'Core verbs', 'family': 'Family', 'body': 'Body', 'animals': 'Animals', 'jobs': 'Jobs',
              'hobbies': 'Hobbies and sport', 'home': 'At home', 'calendar': 'Days and seasons', 'nature': 'Nature', 'school_work': 'School and work'}
units = []
for ln in open(os.path.join(SRC, 'data', 'survival.txt'), encoding='utf-8'):
    m = re.match(r'^(\d) (\w+): (.*)$', ln.strip())
    if m:
        units.append({'k': m.group(2), 'n': UNIT_NAMES.get(m.group(2), m.group(2).replace('_', ' ').capitalize()), 't': int(m.group(1)),
                      'w': list(dict.fromkeys(m.group(3).split()))})
assert html.count('__UNITS__') == 1
html = html.replace('__UNITS__', json.dumps(units, ensure_ascii=False, separators=(',', ':')))
# All 214 radicals in learning order (src/data/radicals.json, shared with 人生 from /mnt/project-files/shared/radicals/).
# Each: [main, Kangxi no., traditional, pinyin, meaning, [[form, name, pinyin]], [[form, kind, place, examples]], guess, characters, note]
def rad_row(r):
    """A row of rads.json from the shared list (/mnt/project-files/shared/radicals, 人生's compact format):
    [main, n, traditional, pinyin, meaning, names, [[form, kind m/v/t, place, examples]], guess, characters, note].
    An example is coded as character + place letter, upper case where the radical gives the meaning, '-' where it only shows the shape."""
    def chars(t):
        out = [x[:-1] if x[-1:].isascii() else x for x in t.split()]
        mean = [x[:-1] for x in t.split() if x[-1:].isupper()]
        return mean + [c for c in out if c not in mean]
    fs = [[f[0], f[1], f[2], ''.join(chars(f[3])[:6])] for f in r['f']]
    trad = ''.join(f[0] for f in r['f'] if f[1] == 't')[:1]
    return [r['m'], r['n'], trad, r['py'], r['en'], r['nm'], fs, ''.join(chars(r['g'])), r['a'][:12], r['nt']]
rads = [rad_row(r) for r in json.load(open(os.path.join(SRC, 'data', 'radicals.json'), encoding='utf-8'))]
assert len(rads) == 214
RADS_JSON = json.dumps(rads, ensure_ascii=False, separators=(',', ':'))  # served as rads.json

# ---- Claude artifact version
wr(os.path.join(DIST, 'index.html'), html)
for f in DATA:
    shutil.copy(os.path.join(SRC, 'data', f), DIST)
wr(os.path.join(DIST, 'rads.json'), RADS_JSON)
shutil.copy(os.path.join(SRC, 'assets', 'hanzi-writer.min.js'), DIST)
os.makedirs(os.path.join(DIST, 'fonts'), exist_ok=True)
for f in XFONTS:
    shutil.copy(os.path.join(SRC, 'assets', f), os.path.join(DIST, f))
shutil.rmtree(os.path.join(DIST, 'strokes'), ignore_errors=True)
shutil.copytree(os.path.join(ROOT, 'strokes'), os.path.join(DIST, 'strokes'))  # made by mkstrokes.py

# ---- Standalone PWA
s = html
# Mac-app-only code cannot run outside Claude: replace with stubs.
s, n = re.subn(r'/\*<mac>\*/.*?/\*</mac>\*/', 'let dk=null;function trayUpdate(){}function startRem(){}', s, flags=re.S)
assert n == 1
# Self-hosted, subset Chinese fonts instead of Google Fonts, so text renders offline.
gf = re.search(r'<link rel="preconnect" href="https://fonts.googleapis.com">\s*<link href="https://fonts.googleapis.com/css2\?family=Noto\+Sans\+SC[^"]*" rel="stylesheet">', s)
assert gf
s = s[:gf.start()] + ('<style>'
     '@font-face{font-family:"Noto Serif SC";src:url(fonts/serif.woff2) format("woff2");font-weight:500 700;font-display:swap}'
     '@font-face{font-family:"Noto Sans SC";src:url(fonts/sans.woff2) format("woff2");font-weight:400 700;font-display:swap}'
     '</style>') + s[gf.end():]
head = ('<link rel="manifest" href="manifest.webmanifest">\n<meta name="theme-color" content="#c8281f">\n'
        '<link rel="icon" href="any-192.png">\n<link rel="apple-touch-icon" href="icon-192.png">\n'
        '<meta name="mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-capable" content="yes">\n')
s = s.replace('<title>', head + '<title>', 1)
# Updates reach an installed app without user action: check on open, when the app comes back into view and
# every 30 min; a new version reloads at once if just opened or in the background, otherwise on the next return.
s = s.replace('</body>', '<script>if("serviceWorker" in navigator){const sw=navigator.serviceWorker,t0=Date.now(),had=!!sw.controller;let pend=false;'
              'const go=()=>{const l=+(sessionStorage.mgrup||0);if(Date.now()-l<15000)return;sessionStorage.mgrup=Date.now();location.reload()};'
              'sw.register("sw.js",{updateViaCache:"none"}).then(r=>{const up=()=>r.update().catch(()=>{});setInterval(up,18e5);'
              'document.addEventListener("visibilitychange",()=>{if(document.visibilityState!="visible")return;if(pend)go();else up()})}).catch(()=>{});'
              'sw.addEventListener("controllerchange",()=>{if(!had)return;if(Date.now()-t0<20000||document.visibilityState!="visible")go();else pend=true})}'
              'try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}</script>\n</body>', 1)
wr(os.path.join(ROOT, 'index.html'), s)
for f in DATA:
    shutil.copy(os.path.join(SRC, 'data', f), ROOT)
wr(os.path.join(ROOT, 'rads.json'), RADS_JSON)
for f in ICONS + ['hanzi-writer.min.js']:
    shutil.copy(os.path.join(SRC, 'assets', f), ROOT)
os.makedirs(os.path.join(ROOT, 'fonts'), exist_ok=True)
for f in FONTS + XFONTS:
    shutil.copy(os.path.join(SRC, 'assets', f), os.path.join(ROOT, f))

files = ['index.html'] + DATA + ['rads.json'] + FONTS + ['hanzi-writer.min.js']
h = hashlib.sha1()
for f in files:
    h.update(open(os.path.join(ROOT, f), 'rb').read())
V = h.hexdigest()[:10]
manifest = {"name": "Dú", "short_name": "Dú", "start_url": "./", "scope": "./", "display": "standalone",
            "background_color": "#c8281f", "theme_color": "#c8281f",
            "icons": [{"src": "any-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any"},
                      {"src": "any-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any"},
                      {"src": "icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "maskable"},
                      {"src": "icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"}]}
wr(os.path.join(ROOT, 'manifest.webmanifest'), json.dumps(manifest, ensure_ascii=False))
core = ['./', 'manifest.webmanifest'] + files + ICONS
wr(os.path.join(ROOT, 'sw.js'), '''const V='r-%s',F='fonts-1',K='strokes-1';
const CORE=%s;
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(CORE.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('r-')&&k!=V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
const FONT=/^https:\\/\\/(fonts\\.googleapis\\.com|fonts\\.gstatic\\.com|cdn\\.jsdelivr\\.net)\\//;
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!='GET')return;const u=new URL(r.url);
 if(u.origin==location.origin&&u.pathname.includes('/audio/')){e.respondWith(u.pathname.endsWith('.json')?fetch(r).catch(()=>caches.match(r,{ignoreSearch:true})):caches.match(r,{ignoreSearch:true}).then(h=>h||fetch(r)));return}
 if(u.origin==location.origin&&/\\/fonts\\/(kai|xing|cao)\\./.test(u.pathname)){e.respondWith(caches.open(F).then(async c=>{const hit=await c.match(r,{ignoreSearch:true});if(hit)return hit;const x=await fetch(r);if(x.ok)c.put(r,x.clone());return x}));return}
 if(u.origin==location.origin&&u.pathname.includes('/strokes/')){e.respondWith(caches.open(K).then(async c=>{const hit=await c.match(r,{ignoreSearch:true});if(hit)return hit;const x=await fetch(r);if(x.ok)c.put(r,x.clone());return x}));return}
 if(u.origin==location.origin){e.respondWith(caches.open(V).then(async c=>{const hit=await c.match(r,{ignoreSearch:true})||(r.mode=='navigate'?await c.match('index.html'):null);
  const net=fetch(u.href,{cache:'no-cache'}).then(x=>{if(x.ok)c.put(r,x.clone());return x}).catch(()=>hit);return hit||net}));return}
 if(FONT.test(r.url)){e.respondWith(caches.open(F).then(async c=>{const hit=await c.match(r);if(hit)return hit;try{const x=await fetch(r);if(x.ok||x.type=='opaque')c.put(r,x.clone());return x}catch(err){return new Response('',{status:504})}}))}
});
''' % (V, json.dumps(core)))
open(os.path.join(ROOT, '.nojekyll'), 'w').close()
print('built', V)
