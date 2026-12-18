import json,glob,sys,re
import os
S=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),'')  # src/
R=S
T=json.load(open(R+'texts.json'));W=json.load(open(R+'data/words.json'));D={w[0]:w for w in W}
def seg(s):
    out=[];i=0
    while i<len(s):
        for L in range(min(6,len(s)-i),0,-1):
            if s[i:i+L] in D or L==1: out.append(s[i:i+L]);i+=L;break
    return out
new=[]
for f in sorted(glob.glob(R+'lib/b*.txt')):
    cur=None
    for ln in open(f):
        ln=ln.strip()
        if not ln:continue
        if ln.startswith('#'):
            a,b=ln[1:].split('|');cur={'title':a.strip(),'en':b.strip(),'s':[]};new.append(cur)
        else:
            a,b=ln.split('|',1);cur['s'].append([a.strip(),b.strip()])
for i,t in enumerate(new):t['id']='t%d'%(41+i)
used=set()
for t in T+new:
    for zh,en in t['s']:used.update(seg(zh))
print('new texts',len(new))
for lv in (1,2,3):
    m=[w[0] for w in W if w[2]==lv and w[0] not in used]
    print('L',lv,len(m),' '.join(m) if '-v' in sys.argv else '')
# hard words (HSK>3) used in new texts
hard={}
for t in new:
    for zh,en in t['s']:
        for w in seg(zh):
            if re.match(r'[\u4e00-\u9fff]',w) and (w not in D or (D[w][2] or 9)>3):hard[w]=hard.get(w,0)+1
print('hard',' '.join(sorted(hard,key=lambda w:-hard[w])))
if '-w' in sys.argv:
    json.dump([{'id':t['id'],'title':t['title'],'en':t['en'],'s':t['s']} for t in new],open(R+'lib/new.json','w'),ensure_ascii=False)
