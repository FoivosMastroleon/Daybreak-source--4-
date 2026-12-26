import re,sys
rx=re.compile(r"'((?:\\.|[^'\\\n])*)'|\"((?:\\.|[^\"\\\n])*)\"|`((?:\\.|[^`\\])*)`")
def strs(p):
    for n,l in enumerate(open(p).read().split('\n'),1):
        c=re.sub(r"(^|\s)//.*$","",l) if "//" in l and "'" not in l.split('//')[-1] else l
        out=[ (m.group(1) or m.group(2) or m.group(3) or '') for m in rx.finditer(c)]
        out=[s.replace("\\'","'") for s in out if len(s)>3 and (re.search(r'[A-Z ]',s))]
        if out: yield n,out
if __name__=='__main__':
    for p in sys.argv[1:]:
        print('#####',p)
        for n,o in strs(p): print(n,' | '.join(o))
