"""Write src/data/uses.json: short combinations shown under "Used in" on the word page.

  pip install cedict-utils jieba pypinyin
  python3 src/build/mkuses.py

- Words in src/data/phrases.txt (HSK 1 and 2) use the phrases written there.
- Characters get up to 4 common words: HSK words by frequency, topped up from CC-CEDICT by jieba frequency.
- Longer words get common CC-CEDICT words that contain them.
"""
import json, os, re, pickle, unicodedata
from collections import defaultdict
import cedict_utils, jieba
from pypinyin import pinyin

DATA = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'data')
words = json.load(open(os.path.join(DATA, 'words.json'), encoding='utf-8'))
chars = [c[0] for c in json.load(open(os.path.join(DATA, 'chars.json'), encoding='utf-8'))]
HSK = {w[0]: w for w in words}
freq = {}
for ln in open(os.path.join(os.path.dirname(jieba.__file__), 'dict.txt'), encoding='utf-8'):
    a = ln.split(' ')
    freq[a[0]] = int(a[1])
MARK = {'1': '\u0304', '2': '\u0301', '3': '\u030c', '4': '\u0300'}


def tone(s):
    s = s.replace('u:', 'ü')
    if s[-1] not in '12345':
        return s
    b, t = s[:-1], s[-1]
    if t == '5':
        return b
    i = next((b.index(v) for v in 'ae' if v in b), None)
    if i is None:
        i = b.index('o') if 'ou' in b else max(b.rfind(v) for v in 'iouü')
    return b if i < 0 else unicodedata.normalize('NFC', b[:i + 1] + MARK[t] + b[i + 1:])


SKIP = re.compile(r'variant of|^see |surname|\(Tw|Taiwan|abbr|vulgar|slang|taboo|prostitut|sexual|\bsex\b|penis|breast|rape|suicide|archaic|\(old\)|old name|literary|classical|dialect|idiom|proverb|Japanese|dynasty|county|\bdistrict\b|municipal|CL:|also written|euphemis|lit\.|fig\.|[\[|]', re.I)


def gloss(defs):
    for d in defs.split('/'):
        d = d.split(';')[0]
        if not d.strip() or SKIP.search(d):
            continue
        d = re.sub(r'\s*\([^()]*\)', '', d).strip(' ,;')
        d = re.sub(r'\bsth\b', 'something', re.sub(r'\bsb\b', 'somebody', d))
        if 1 < len(d) <= 34:
            return d
    return None


ced = {}
raw = pickle.load(open(os.path.join(os.path.dirname(cedict_utils.__file__), 'data', 'dump.dat'), 'rb'))
for ln in raw:
    m = re.match(r'(\S+) (\S+) \[([^\]]+)\] /(.*)/', ln)
    if not m:
        continue
    zh, py, defs = m.group(2), m.group(3), m.group(4)
    if not re.fullmatch(r'[\u4e00-\u9fff]{2,4}', zh) or py != py.lower() or zh in ced or freq.get(zh, 0) < 20:
        continue
    g = gloss(defs)
    if g and zh != '老公公':
        ced[zh] = (' '.join(tone(s) for s in py.split()), g)
index = defaultdict(list)
for zh in ced:
    if zh not in HSK:
        for i in range(len(zh)):
            for j in range(i + 1, len(zh) + 1):
                if j - i < len(zh):
                    if j - i == 1 or i == 0 or j == len(zh):
                        index[zh[i:j]].append(zh)

NEUTRAL = {'王': 'Wáng', '的': 'de', '了': 'le', '吗': 'ma', '呢': 'ne', '吧': 'ba', '们': 'men', '个': 'gè', '子': 'zi', '地': 'de', '长': 'cháng', '还': 'hái', '都': 'dōu', '背': 'bēi', '把': 'bǎ', '没': 'méi', '累': 'lèi', '着': 'zhe'}


def phrase_py(zh, w):
    """Pinyin by word; the study word itself is always kept whole (不 + 便宜, not 不便 + 宜)."""
    if w in zh and zh != w:
        a, b = zh.split(w, 1)
        return ' '.join(x for x in (phrase_py(a, w), phrase_py(w, w), phrase_py(b, w)) if x)
    out, i = [], 0
    while i < len(zh):
        if not re.match(r'[\u4e00-\u9fff]', zh[i]):
            i += 1
            continue
        for n in (4, 3, 2):
            k = zh[i:i + n]
            if len(k) == n and k in HSK:
                out.append(HSK[k][1][0][0].replace(' ', '\u00a0'))
                i += n
                break
        else:
            c = zh[i]
            out.append(NEUTRAL.get(c) or pinyin(c)[0][0])
            i += 1
    return ' '.join(out)


uses = {}
for ln in open(os.path.join(DATA, 'phrases.txt'), encoding='utf-8'):
    w, rest = ln.strip().split(': ', 1)
    L = []
    for x in rest.split(' | '):
        zh, en = x.split(' ', 1)
        L.append([zh, phrase_py(zh, w), en])
    uses[w] = L
for w in chars + [x[0] for x in words if len(x[0]) > 1]:
    if w in uses:
        continue
    have = sum(1 for k in HSK if len(w) < len(k) <= 4 and w in k) if len(w) == 1 else 0
    need = 5 - have if len(w) == 1 else 4  # one spare: the page leaves out the word it was opened from
    if need > 0:
        L = sorted(set(index.get(w, [])), key=lambda k: (-freq[k], k))[:need]
        if L:
            uses[w] = [[k, ced[k][0].replace(' ', '\u00a0'), ced[k][1]] for k in L]
# CC-CEDICT readings that are dated or wrong (proofread 2026-12-29)
FIXPY = {'师兄弟': 'shī xiōng dì', '牡牛': 'mǔ niú', '茎干': 'jīng gàn', '溃散': 'kuì sàn', '黄澄澄': 'huáng dēng dēng',
         '绿莹莹': 'lǜ yíng yíng', '咋舌': 'zé shé', '间接选举': 'jiàn jiē xuǎn jǔ', '供应链': 'gōng yìng liàn',
         '像模像样': 'xiàng mú xiàng yàng', '粘连': 'zhān lián', '绿荫': 'lǜ yīn', '荫蔽': 'yīn bì'}
for L in uses.values():
    for x in L:
        if x[0] in FIXPY:
            it = iter(FIXPY[x[0]].split())
            x[1] = re.sub(r'[^\s\u00a0]+', lambda m: next(it), x[1])
json.dump(uses, open(os.path.join(DATA, 'uses.json'), 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, separators=(',', ':'))
print(len(uses), 'entries')
