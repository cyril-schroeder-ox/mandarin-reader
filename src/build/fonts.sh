#!/bin/sh
# Rebuild the subset Chinese fonts in src/assets/fonts (needs: pip install fonttools brotli).
# Covers every character in the texts, HSK 1-6 words, chars.json and parts.json.
set -e
cd "$(dirname "$0")/.."
T=$(mktemp -d)
curl -sL -o "$T/serif.ttf" "https://raw.githubusercontent.com/google/fonts/main/ofl/notoserifsc/NotoSerifSC%5Bwght%5D.ttf"
curl -sL -o "$T/sans.ttf" "https://raw.githubusercontent.com/google/fonts/main/ofl/notosanssc/NotoSansSC%5Bwght%5D.ttf"
python3 - "$T/chars.txt" <<'PY'
import json,sys
cs=set()
for t in json.load(open('texts.json')):
  cs.update(t.get('title',''))
  for s in t['s']: cs.update(s[0])
for w in json.load(open('data/words.json')):
  if w[2] is not None and w[2]<=6: cs.update(w[0])
for c in json.load(open('data/chars.json')): cs.update(c[0])
p=json.load(open('data/parts.json'))
for k,v in p['p'].items():
  cs.update(k)
  for x in v: cs.update(x)
cs.update('，。！？、：；“”‘’（）《》…—·～＿　')
open(sys.argv[1],'w').write(''.join(sorted(c for c in cs if ord(c)>0x2000)))
PY
python3 -m fontTools.varLib.instancer "$T/serif.ttf" wght=500:700 -o "$T/serif-l.ttf" -q
python3 -m fontTools.varLib.instancer "$T/sans.ttf" wght=400:700 -o "$T/sans-l.ttf" -q
for f in serif sans; do pyftsubset "$T/$f-l.ttf" --text-file="$T/chars.txt" --unicodes="U+0020-007E" --flavor=woff2 --layout-features='*' --output-file="assets/fonts/$f.woff2"; done
rm -rf "$T"
