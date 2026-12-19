"""Stroke data for handwriting cards: writes strokes/NN.json (64 buckets, key = code point % 64).
Source: hanzi-writer-data (npm; from Make Me a Hanzi, Arphic Public License).
Usage: python3 src/build/mkstrokes.py [path/to/hanzi-writer-data/package]
Without a path it downloads the package with `npm pack`. Covers HSK 1-6 characters plus every
character in the texts and units. Re-run when texts add new characters."""
import json, os, re, subprocess, sys, tarfile, tempfile
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, 'src')
H = re.compile(r'[\u3400-\u9fff]')
if len(sys.argv) > 1:
    pkg = sys.argv[1]
else:
    tmp = tempfile.mkdtemp()
    subprocess.run(['npm', 'pack', 'hanzi-writer-data@2.0.1', '--silent'], cwd=tmp, check=True)
    tgz = [f for f in os.listdir(tmp) if f.endswith('.tgz')][0]
    tarfile.open(os.path.join(tmp, tgz)).extractall(tmp)
    pkg = os.path.join(tmp, 'package')
cs = set()
for e in json.load(open(os.path.join(SRC, 'data', 'words.json'))):
    if len(e) > 2 and isinstance(e[2], int) and e[2] <= 6:
        cs.update(c for c in e[0] if H.match(c))
cs.update(c for c in json.dumps(json.load(open(os.path.join(SRC, 'texts.json'))), ensure_ascii=False) if H.match(c))
cs.update(c for c in open(os.path.join(SRC, 'data', 'survival.txt'), encoding='utf-8').read() if H.match(c))
B = [{} for _ in range(64)]
for c in sorted(cs):
    p = os.path.join(pkg, c + '.json')
    if os.path.exists(p):
        d = json.load(open(p, encoding='utf-8'))
        B[ord(c) % 64][c] = [d['strokes'], d['medians']]
out = os.path.join(ROOT, 'strokes')
os.makedirs(out, exist_ok=True)
for i, b in enumerate(B):
    with open(os.path.join(out, '%02d.json' % i), 'w', encoding='utf-8') as f:
        json.dump(b, f, ensure_ascii=False, separators=(',', ':'))
print(sum(len(b) for b in B), 'characters')
