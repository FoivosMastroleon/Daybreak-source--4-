# Prints the whole city as text, one letter per tile:  python tools/city.py [x0 y0 x1 y1]
#   r street  s pavement  p paving  d earth  n sand  ~ water  B building  = railing  # fence  ! barrier  X closed   ("place" lines: where each area's corner is)
import asyncio, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'test', 'online'))
from paths import CHROME, GL, PAGE, furl
from playwright.async_api import async_playwright
JS = "(()=>{const C=__near.city(game.maps),L=[];for(const p of C.l.values()){const m=game.maps[p.id];L.push({id:p.id,x:p.x,y:p.y,w:p.w,h:p.h,g:m.ground.map(r=>[...r]),b:m.blds.map(b=>[b.x,b.y,b.w,b.h]),o:m.objs.filter(o=>['railing','fence','barrier','jersey','barricade'].includes(o.t)).map(o=>[o.t,o.x,o.y])})}return {W:C.W,H:C.H,L}})()"
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox', *GL]); pg = await b.new_page(); await pg.goto(furl(PAGE)); await pg.wait_for_function('!!window.game&&!!window.__near', timeout=90000); d = await pg.evaluate(JS); await b.close()
    C = [[' '] * d['W'] for _ in range(d['H'])]
    for m in d['L']:
        for y, r in enumerate(m['g']):
            for x, c in enumerate(r): C[m['y'] + y][m['x'] + x] = c
        for t, x, y in m['o']: C[m['y'] + y][m['x'] + x] = {'railing': '=', 'fence': '#'}.get(t, '!')
        for x, y, w, h in m['b']:
            for j in range(h):
                for i in range(w): C[m['y'] + y + j][m['x'] + x + i] = 'B'
    a = [int(v) for v in sys.argv[1:5]] if len(sys.argv) > 4 else [0, 0, d['W'], d['H']]
    for m in d['L']: print('place', m['id'], m['x'], m['y'], m['w'], m['h'])
    print('    ' + ''.join(str(x // 10 % 10) if x % 10 == 0 else ' ' for x in range(a[0], a[2])))
    for y in range(a[1], a[3]): print('%3d ' % y + ''.join(C[y][a[0]:a[2]]))
asyncio.run(main())
