# Where things are, on any PC. Every test starts here: nothing else in this folder knows a path.
#   CHROME=...  another Chrome      HTML=...  test another build of the page      GPU=1 / GPU=0  draw with the real graphics card / with the processor
import os, shutil, sys, tempfile
from pathlib import Path
_d = Path(__file__).resolve().parent; _r = _d
while not (_r / 'build.mjs').exists() and _r != _r.parent: _r = _r.parent
_p = lambda q: str(q).replace('\\', '/')
HERE, ROOT = _p(_d) + '/', _p(_r); APP = ROOT + '/app'; SHOTS = ROOT + '/shots3d/'; PAGE = _p(os.environ.get('HTML') or ROOT + '/dist/index.html'); TMP = _p(tempfile.gettempdir()) + '/'
os.makedirs(SHOTS, exist_ok=True); SAVE_ = TMP + 'daybreak-testsave.json'; BROKER = HERE + 'broker.mjs'
def furl(p):
    """a file as an address: file:///home/... or file:///C:/..."""
    return Path(p).resolve().as_uri()
URL_BLANK = furl(HERE + 'blank.html')
def _chrome():
    c = [os.environ.get('CHROME'), '/usr/bin/google-chrome', shutil.which('google-chrome'), shutil.which('chrome'), shutil.which('chromium'), '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome']
    c += [os.path.join(os.environ[k], 'Google/Chrome/Application/chrome.exe') for k in ('PROGRAMFILES', 'PROGRAMFILES(X86)', 'LOCALAPPDATA') if os.environ.get(k)]
    return next((x for x in c if x and os.path.exists(x)), None)   # None: the browser that comes with Playwright (python -m playwright install chromium)
CHROME = _chrome(); GPU = os.environ.get('GPU', '0' if sys.platform.startswith('linux') else '1') == '1'
GL = ['--ignore-gpu-blocklist'] if GPU else ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
