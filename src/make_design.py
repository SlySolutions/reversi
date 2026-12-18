#!/usr/bin/env python3
"""SlyReversi: the design picture to show before anything goes live (../docs/design.png).
The page at 375 pixels wide in light, dark and nerd, in the middle of a game against level 4 (legal moves shown, the
evaluation bar on, a hint at step 3), with the icon sheet and the share image under it. Opens the built page from
disk in Chrome without a window; nothing is served and nothing is sent."""
import base64, io, json, os, sys, time
H = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(H, 'kit'))
from check import Chrome
from PIL import Image, ImageDraw, ImageFont
from runjs import run

SITE = os.path.normpath(os.path.join(H, '..', 'site', 'reversi'))
DOCS = os.path.normpath(os.path.join(H, '..', 'docs'))

# a game of 20 moves between two careful players, the same every time
moves = run('''E.set(8, []); const out = [];
for (let k = 0; k < 20; k++) { const r = E.think({ depth: 3 }); if (!r) break; E.play(r.move); out.push(E.name(r.move)); }
return out.join('');''')
url = 'file://' + SITE + '/index.html#m=' + moves + '&o=c4d'
settings = {'S': {'lang': 'nl', 'opp': 'cpu', 'size': 8, 'level': 4, 'color': 'd', 'clk': 0, 'sound': False, 'show': True, 'anim': True,
                  'evalbar': True, 'coach': True, 'coord': True, 'hd': 3, 'stats': {'8-4': [3, 1, 5]}}, 'G': None}


def shot(theme):
    ch = Chrome()
    try:
        target = ch.call('Target.createTarget', {'url': 'about:blank'})['targetId']
        s = ch.call('Target.attachToTarget', {'targetId': target, 'flatten': True})['sessionId']
        ch.call('Page.enable', session=s)
        ch.call('Emulation.setDeviceMetricsOverride', {'width': 375, 'height': 812, 'deviceScaleFactor': 2, 'mobile': True}, session=s)
        ch.call('Page.addScriptToEvaluateOnNewDocument', {'source': "localStorage.setItem('bb_theme', %s); if (!sessionStorage.getItem('x')) { sessionStorage.setItem('x', 1); localStorage.setItem('slyreversi_v1', %s); }"
                 % (json.dumps(json.dumps(theme)), json.dumps(json.dumps(settings)))}, session=s)
        ch.call('Page.navigate', {'url': url}, session=s)
        ch.wait('Page.loadEventFired')
        ch.pump(1.5)
        ev = lambda e: ch.call('Runtime.evaluate', {'expression': e, 'awaitPromise': True, 'returnByValue': True}, session=s)['result'].get('value')
        ev("document.querySelector('#bHint2').click()")
        for _ in range(60):
            if ev("!!(SlyReversiDebug.hints.data && SlyReversiDebug.pre)"):
                break
            ch.pump(0.2)
        ch.pump(3.6)                                   # until the message at the bottom has gone
        h = 1320
        data = ch.call('Page.captureScreenshot', {'format': 'png', 'captureBeyondViewport': True, 'clip': {'x': 0, 'y': 0, 'width': 375, 'height': h, 'scale': 1}}, session=s)['data']
        return Image.open(io.BytesIO(base64.b64decode(data))).convert('RGB')
    finally:
        ch.close()


shots = [shot(th) for th in ('light', 'dark', 'nerd')]
w, h = shots[0].size
icons = Image.open(os.path.join(DOCS, 'icon-choices.png')).convert('RGB')
og = Image.open(os.path.join(SITE, 'og-image.png')).convert('RGB')
pad = 40
W = 3 * w + 4 * pad
ic = icons.resize((W - 2 * pad, int(icons.size[1] * (W - 2 * pad) / icons.size[0])))
ogw = W - 2 * pad
ogi = og.resize((ogw, int(og.size[1] * ogw / og.size[0])))
im = Image.new('RGB', (W, 90 + h + 90 + ic.size[1] + 90 + ogi.size[1] + pad), '#E9EBEF')
d = ImageDraw.Draw(im)
f = ImageFont.truetype(os.path.join(H, 'kit', 'fonts', 'spacemono700.woff2'), 34)
for i, (sh, name) in enumerate(zip(shots, ('LICHT', 'DONKER', 'NERD'))):
    x = pad + i * (w + pad)
    d.text((x, 30), name + ' · 375 PX', font=f, fill='#22282F')
    im.paste(sh, (x, 90))
y = 90 + h + 30
d.text((pad, y), 'PICTOGRAM: DRIE VOORSTELLEN (180, 64, 32 EN 16 PX)', font=f, fill='#22282F')
im.paste(ic, (pad, y + 60))
y += 60 + ic.size[1] + 30
d.text((pad, y), 'DEELAFBEELDING (1200 X 630)', font=f, fill='#22282F')
im.paste(ogi, (pad, y + 60))
out = os.path.join(DOCS, 'design.png')
im.save(out, optimize=True)
print('written docs/design.png', im.size, round(os.path.getsize(out) / 1024), 'KB', '· game', moves)
