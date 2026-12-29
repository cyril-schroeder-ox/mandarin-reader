"""Finds clips the voice would read with another reading than the app shows, and writes lexicon entries that fix them.

  PY=1 node src/build/audio/strings.mjs > /tmp/py.json
  python3 src/build/audio/lexfix.py /tmp/py.json /path/to/kokoro-multi-lang-v1_0 > src/build/audio/lexicon-fix.txt

The voice splits a sentence at punctuation and looks words up longest first in lexicon-zh.txt, so a lone
character gets one fixed reading (长 is always zhǎng). Each clause with a wrong reading gets its own entry with the
app's reading; gen.py loads this file last (later entries win) and re-records every clip that contains one.
Needs pip pypinyin (only to learn which sounds each syllable has).
"""
import json,os,re,sys,unicodedata,collections
from pypinyin import pinyin, Style
from pypinyin.contrib.tone_convert import to_tone3
L=os.path.join(sys.argv[2],'lexicon-zh.txt')
LEX={}
for ln in open(L,encoding='utf8'):
    a=ln.rstrip('\n').split(' ',1)
    if len(a)==2 and a[0] not in LEX: LEX[a[0]]=a[1].strip()
MAXL=max(len(k) for k in LEX)
TONES={'→':'1','↗':'2','↓':'3','↘':'4'}
# syllable map from single chars with one reading
SYL=collections.defaultdict(collections.Counter)
for k,v in LEX.items():
    if len(k)==1 and '\u4e00'<=k<='\u9fff':
        r=pinyin(k,style=Style.TONE3,heteronym=True,neutral_tone_with_five=True)[0]
        if len(r)==1:
            s=r[0]; base,t=s[:-1],s[-1]
            ph=[x for x in v.split() if x not in TONES]
            SYL[base.replace('ü','v')][' '.join(ph)]+=1
SYL={k:c.most_common(1)[0][0] for k,c in SYL.items()}
def t3(s):
    s=unicodedata.normalize('NFC',s.lower().replace('u:','ü'))
    r=to_tone3(s,neutral_tone_with_five=True)
    if not r[-1].isdigit(): r+='5'
    return r.replace('ü','v')
def ipa(sylls):
    out=[]
    for s in sylls:
        b,t=s[:-1],s[-1]
        if b not in SYL: return None
        out+= SYL[b].split()+([{'1':'→','2':'↗','3':'↓','4':'↘'}[t]] if t!='5' else [])
    return ' '.join(out)
def norm(p): return p.split()
def cmp(lexph,ours,chars):
    """True if same, ignoring neutral-vs-tone and 一/不 tones."""
    a=norm(lexph); b=norm(ours)
    pa=[x for x in a if x not in TONES]; pb=[x for x in b if x not in TONES]
    if pa!=pb: return False
    # tone check: compare per syllable using our syllable list
    return True
def tones_of(ph):  # sequence of tone marks
    return [TONES[x] for x in ph.split() if x in TONES]
PUN=re.compile(r'[，。？！：、；,.?!:;…“”"\'（）()\s\u200b]+')
def syl_ph(s):
    b=s[:-1]
    return SYL.get(b,'').split() if b in SYL else None
def fmm(text):
    i=0;out=[]
    while i<len(text):
        for l in range(min(MAXL,len(text)-i),0,-1):
            if text[i:i+l] in LEX: out.append((i,text[i:i+l]));i+=l;break
        else: out.append((i,text[i]));i+=1
    return out
SYL.setdefault('gei','k e i'); SYL.setdefault('neng','n ə ŋ')
def check(chars, lexph, sylls):
    toks=lexph.split(); i=0; bad=[]
    for ci,(c,s) in enumerate(zip(chars,sylls)):
        ph=syl_ph(s)
        if ph is None: return None
        got=[];lt='5'
        while len(got)<len(ph) and i<len(toks):
            if toks[i] in TONES: lt=TONES[toks[i]]
            else: got.append(toks[i])
            i+=1
        if got!=ph: return 'seg'
        if i<len(toks) and toks[i] in TONES: lt=TONES[toks[i]]; i+=1
        if c in '一不': continue
        if lt!='5' and s[-1]!='5' and lt!=s[-1]: bad.append(ci)
    if i!=len(toks): return 'seg'
    return bad

SKIP={'照片'}  # zhào piān is fine too
D=json.load(open(sys.argv[1]))
T2={'1':'→','2':'↗','3':'↓','4':'↘'}
def build(s):
    ph=syl_ph(s); t=s[-1]
    if t=='5': return ph
    if ph[-1] in ('n','ŋ'): return ph[:-1]+[T2[t],ph[-1]]
    return ph+[T2[t]]
fix={}
for z,toks in D:
    chars=[];syl=[]
    for w,py in toks:
        cs=[c for c in w if '\u4e00'<=c<='\u9fff']; sy=py.replace('\u00a0',' ').split()
        if not cs or len(sy)!=len(cs): chars+=list(w); syl+=[None]*len(w); continue
        k=0
        for c in w:
            if '\u4e00'<=c<='\u9fff': chars.append(c); syl.append(t3(sy[k])); k+=1
            else: chars.append(c); syl.append(None)
    text=''.join(chars); pos=0
    for chunk in re.split(r'([，。？！：、；…“”"（）()\s\u200b]+)',text):
        st=pos; pos+=len(chunk)
        if not chunk or PUN.fullmatch(chunk): continue
        out=[];bad=False
        for off,piece in fmm(chunk):
            a=st+off; ss=syl[a:a+len(piece)]
            good=True
            if piece in LEX and all(ss) and piece not in SKIP:
                r=check(piece,LEX[piece],ss)
                if r=='seg':
                    o=ipa(ss); good = not (o and [x for x in o.split() if x not in TONES]!=[x for x in LEX[piece].split() if x not in TONES])
                elif r: good=False
            if good: out.append(LEX.get(piece) or '')
            else:
                bad=True; out.append(' '.join(p for s in ss for p in build(s)))
        if bad:
            assert all(out),(chunk,out)
            fix[chunk]=' '.join(out)
for k,v in fix.items(): print(k,v)
print(len(fix),'entries:',', '.join(fix),file=sys.stderr)
