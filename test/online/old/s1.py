import sys; sys.path.insert(0, '/home/claude'); from h import *
SP = [a.split(',') for a in sys.argv[2:]]
async def f(g):
    for i, q in enumerate(SP):
        await g.go(q[0], q[1], q[2], q[3] if len(q) > 3 else 15, q[4] if len(q) > 4 else None); await g.shot(f'{sys.argv[1]}{i}')
run(f)
