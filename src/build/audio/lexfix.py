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
def flow(syl,wid,chars):
    """Tones as spoken: of two third tones in a row the first becomes a second, inside a word first (right to left),
    then from word to word while the next syllable is still a third (wǒ hěn hǎo is said wǒ hén hǎo).
    一 and 不 as spoken, as in 人生: yí before a fourth or neutral tone, yì before the others, yī in counting, dates and after 第;
    bú before a fourth tone; both neutral in a doubled verb (看一看)."""
    T=[x[-1] if x else None for x in syl];n=len(T)
    for i in range(n-2,-1,-1):
        if wid[i]==wid[i+1] and T[i]=='3' and T[i+1]=='3':T[i]='2'
    for i in range(n-2,-1,-1):
        if wid[i]!=wid[i+1] and T[i]=='3' and T[i+1]=='3':T[i]='2'
    for i,c in enumerate(chars):
        if c not in '一不' or not syl[i] or i+1>=n or not syl[i+1]:continue
        prev=chars[i-1] if i else '';nxt=''.join(chars[i+1:i+4]);twice=prev and prev==nxt[0];nt=syl[i+1][-1]
        if c=='不':T[i]='5' if twice else '2' if nt=='4' else T[i]
        elif re.match('[〇零一二三四五六七八九十第初两]',prev) or re.match('[二三四五六七八九〇零]|月(?!人)|号|楼|年级|等座|等奖',nxt):T[i]='1'
        else:T[i]='5' if twice else '2' if nt in '45' else '4'
    return [x[:-1]+t if x else x for x,t in zip(syl,T)]
fix={}
for z,toks in D:
    chars=[];syl=[];wid=[]
    for n,(w,py) in enumerate(toks):
        wid+=[n]*len(w)
        cs=[c for c in w if '\u4e00'<=c<='\u9fff']; sy=py.replace('\u00a0',' ').split()
        if not cs or len(sy)!=len(cs): chars+=list(w); syl+=[None]*len(w); continue
        k=0
        for c in w:
            if '\u4e00'<=c<='\u9fff': chars.append(c); syl.append(t3(sy[k])); k+=1
            else: chars.append(c); syl.append(None)
    syl=flow(syl,wid,chars)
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
