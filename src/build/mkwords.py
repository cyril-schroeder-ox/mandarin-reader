import json,re,sys
src,out=sys.argv[1],sys.argv[2]
d=json.load(open(src));d.sort(key=lambda x:x['frequency'])
JUNK=re.compile(r"^(surname |(old |archaic |unofficial |euphemistic |erroneous )?variant of|used in |see |Taiwan pr\.|\(archaic\)|\(literary\)|\(onom\.\)|\(dialect\)|abbr\. for|old |\(Tw\)|Japanese variant|erhua variant of)")
words=[]
for x in d:
    lv=None
    for l in x['level']:
        if l.startswith('newest-'): lv=int(l.split('-')[1])
    fm={}
    for f in x['forms']:
        py=f['transcriptions']['pinyin'];k=py.lower()
        ms=f['meanings']
        if k in fm: fm[k][1]+=[m for m in ms if m not in fm[k][1]]
        else: fm[k]=[py,list(ms)]
    forms=list(fm.values())
    for f in forms:
        if f[0][:1].isupper() and any(m[:1].islower() for m in f[1]):
            f[0]=f[0].lower(); f[1]=sorted(f[1],key=lambda m:not m[:1].islower())
    forms.sort(key=lambda f:f[0][:1].isupper())
    words.append([x['simplified'],forms,lv])
D={x[0]:x for x in words}
P=json.load(open(sys.argv[3]))  # primary pinyin
PROM=json.load(open(sys.argv[4]))  # word -> [keyword or None, manual meaning or None]
good=lambda f:sum(1 for m in f[1] if not JUNK.match(m))
for x in words:
    fs=x[1]
    if x[0] in P:
        i=next((i for i,f in enumerate(fs) if f[0]==P[x[0]]),None)
        if i: fs.insert(0,fs.pop(i))
    elif len(fs)>1 and good(fs[0])==0:
        j=max(range(len(fs)),key=lambda i:good(fs[i]))
        if j: fs.insert(0,fs.pop(j))
    for f in fs:
        g=[m for m in f[1] if not JUNK.match(m)]
        f[1]=g or f[1]
    if len(fs)>1: x[1]=[fs[0]]+[f for f in fs[1:] if good(f)>0]
for k,(kw,manual) in PROM.items():
    x=D.get(k)
    if not x: print('no word',k);continue
    if kw:
        fi=next((i for i,f in enumerate(x[1]) if any(kw.lower() in m.lower() for m in f[1])),None)
        if fi is not None:
            if fi: x[1].insert(0,x[1].pop(fi))
            ms=x[1][0][1];pi=next(i for i,m in enumerate(ms) if kw.lower() in m.lower());ms.insert(0,ms.pop(pi));continue
    if manual: x[1][0][1].insert(0,manual)
    else: print('unresolved',k,kw)
for x in words:
    m=x[1][0][1]
    if m and m[0].startswith('erhua variant of '):
        base=m[0].split('erhua variant of ')[1].split(';')[0].strip()
        if base in D: x[1][0][1]=D[base][1][0][1][:4]
import unicodedata
TM='\u0304\u0301\u030c\u0300'
def fixsyl(s):  # source slips: 'lu:è', 'Oū', 'aò', '˙nu:'
    s=s.replace('˙','')
    if 'u:' not in s and not re.match(r'(?i)(aò|oū)',s): return s
    d=unicodedata.normalize('NFD',s.replace('u:','ü'));t=[c for c in d if c in TM];b=''.join(c for c in d if c not in TM);l=b.lower()
    if not t: return unicodedata.normalize('NFC',b)
    i=next((l.index(v) for v in 'ae' if v in l),None)
    if i is None: i=l.index('o') if 'ou' in l else max(l.rfind(v) for v in 'iouü')
    return unicodedata.normalize('NFC',b[:i+1]+t[0]+b[i+1:])
for x in words:
    for f in x[1]: f[0]=' '.join(fixsyl(y) for y in f[0].split(' '))
    if x[0]=='泄露': x[1][0][0]='xiè lòu'
    if x[0]=='下载': x[1][0]=['xià zài',['to download']]  # standard reading (proofread 2026-12-29)
res=[[x[0],[[f[0],'; '.join(f[1][:6])] for f in x[1]],x[2]] for x in words]
json.dump(res,open(out,'w'),ensure_ascii=False,separators=(',',':'))
print(len(res))
