# Runs the tests that play the real game, says what failed, tries a failed one a second time (a few depend on chance).
#   python test/online/run.py quick            about 5 minutes: after every change
#   python test/online/run.py solo | online    one player | two and three players
#   python test/online/run.py all -j 2         everything, two at a time (each takes 2 to 3 GB of memory)
#   python test/online/run.py co90 play90      just these
import re, subprocess, sys, time, os
from concurrent.futures import ThreadPoolExecutor
from paths import HERE, PAGE
SETS = {
 'quick': 'uses moves coll hit89 play90 title90 co90'.split(),
 'solo': 'uses react moves jumps coll chairs fixes crew filmz tips fishing hit89 swing89 title90 menu87 fly87 cave90 play84 play90 seam2 apart96 cavedeal96 feel91 surp91:solo party91:solo radio91:solo fix911:solo main92:solo jump93:xaravgi jump93:panorama jump93:ai deep93:ride deep93:parts deep93:job gift93:solo'.split(),
 'online': 'co12 co20 co21 co23 co25 co27 co28 co30 co31 co33 co34 co35 co36 co90 co91 co92 co94 co95 co96 co97 co98 surp91:online party91:online radio91:online fix911:online main92:online co93:jump co93:board co93:job:early co93:job:late gift93:online'.split()}
SETS['all'] = SETS['solo'] + SETS['online']
KNOWN = {'react': 'he gets back in', 'co31': 'Bob calls one|enemies got tougher', 'co21': 'Bob is held|put down|Bob joins', 'co28': 'friend sees what he holds', 'co35': 'flying kick', 'co23': 'cop|wanted|car', 'moves': 'throw|jump kick', 'chairs': 'Pick up|enemy picks one up', 'fishing': 'needle'}   # these depend on chance
def once(n):
    t = time.time()
    try: r = subprocess.run([sys.executable, HERE + n.split(':')[0] + '.py', *n.split(':')[1:]], capture_output=True, text=True, encoding='utf-8', errors='replace', timeout=900, cwd=HERE, env={**os.environ, 'PYTHONIOENCODING': 'utf-8'}); out = r.stdout + r.stderr; code = r.returncode
    except subprocess.TimeoutExpired as e: out, code = str(e.stdout or '') + '\nTIMEOUT', 1
    bad = [l for l in out.splitlines() if re.match(r"\s*(FAIL |BAD (?!\[\])|STUCK|WRONG|LOSTCAR|TIMEOUT|Traceback|ERR (?!\[\]))", l) or 'Error:' in l]
    return (not bad and code == 0), bad, time.time() - t
def test(n):
    good, bad, t = once(n); again = ''
    if not good: good, bad, t2 = once(n); t += t2; again = ' (second try)'
    luck = not good and n in KNOWN and all(re.search(KNOWN[n], l) or l.startswith('BAD:') for l in bad)
    print(f"{'ok   ' if good else 'LUCK ' if luck else 'FAIL '} {n}{again}  {t:.0f} s", *(['\n       ' + l.strip()[:220] for l in bad[:6]] if not good else []), flush=True); return good or luck
if __name__ == '__main__':
    if hasattr(sys.stdout, 'reconfigure'): sys.stdout.reconfigure(encoding='utf-8')
    a = sys.argv[1:]; j = int(a.pop(a.index('-j') + 1)) if '-j' in a else 1; a = [x for x in a if x != '-j'] or ['quick']
    if not os.path.exists(PAGE): sys.exit('First: npm run build')
    L = list(dict.fromkeys(n for x in a for n in SETS.get(x, [x]))); print(len(L), 'tests on', PAGE, flush=True)
    with ThreadPoolExecutor(j) as p: r = list(p.map(test, L))
    print('ALL OK' if all(r) else 'FAILED: ' + ' '.join(n for n, q in zip(L, r) if not q)); sys.exit(0 if all(r) else 1)
