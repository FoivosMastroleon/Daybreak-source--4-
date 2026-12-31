# phone portrait + narrow desktop layout check
from hp import *
async def f(g):
    pg=g.pg
    await g.go('xaravgi',22,20,13); await g.shot('ph54',3,True)
    print(await g.E("JSON.stringify([...document.querySelectorAll('#touch .btn')].map(b=>{const r=b.getBoundingClientRect();return b.textContent.trim()+':'+Math.round(r.left)+'-'+Math.round(r.right)+','+Math.round(r.top)}))"), await g.E("document.getElementById('touch').offsetHeight+' '+getComputedStyle(document.getElementById('touch')).display"))
import hp as h
_o=h.boot
async def boot(p,**k):
    return await _o(p,w=390,h=844)
h.boot=boot
_l=None
run(f)
