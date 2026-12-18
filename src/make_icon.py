#!/usr/bin/env python3
"""SlyReversi icon: writes icon-touch.png and icon-tab.png next to this script (the build inlines both in the page)
and icon-192.png, icon-512.png and icon-maskable-512.png in ../site/reversi/ (named by manifest.webmanifest).

Three drawings on a 12 x 12 grid were shown on 18 December 2026; Sylvester chose B. The others stay for comparison.
The sizes, the round corners and the dark ground come from the kit:
  A  the start position: four discs crossed in the middle, two orange and two light
  B  one disc halfway through turning: orange on the left, light on the right
  C  a capture on a diagonal: an orange disc has just been placed and the light discs between turn orange

    python3 make_icon.py [A|B|C]          write the icons (default B, the chosen one)
    python3 make_icon.py --sheet          also write ../docs/icon-sheet.png: the chosen icon at 180, 64, 32 and 16 pixels
    python3 make_icon.py --choices        write ../docs/icon-choices.png with all three side by side"""
import os, sys
H = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(H, 'kit'))
import icon
from PIL import Image, ImageDraw, ImageFont

GRIDS = {
    'A': ['............',
          '..oo....ii..',
          '.oooo..iiii.',
          '.oooo..iiii.',
          '..oo....ii..',
          '............',
          '............',
          '..ii....oo..',
          '.iiii..oooo.',
          '.iiii..oooo.',
          '..ii....oo..',
          '............'],
    'B': ['............',
          '....ooii....',
          '..oooooiii..',
          '..oooooiii..',
          '.ooooooiiii.',
          '.ooooooiiii.',
          '.ooooooiiii.',
          '.ooooooiiii.',
          '..oooooiii..',
          '..oooooiii..',
          '....ooii....',
          '............'],
    'C': ['............',
          '.oo.........',
          '.oo.........',
          '....aa......',
          '....aa......',
          '.......ii...',
          '.......ii...',
          '..........oo',
          '..........oo',
          '............',
          '............',
          '............'],
}
COLOURS = {'o': icon.ORANGE, 'a': icon.AMBER, 'i': icon.INK}
# C: the placed disc top left, two discs turning (amber, halfway), then the light ones still to turn, and orange again
GRIDS['C'] = ['............',
              '.oo.........',
              '.oo.........',
              '...aa.......',
              '...aa.......',
              '.....ii.....',
              '.....ii.....',
              '.......ii...',
              '.......ii...',
              '.........oo.',
              '.........oo.',
              '............']


def sheet(out):
    parts = []
    for k in 'ABC':
        p = out.replace('.png', '-' + k + '.png')
        icon.sheet(H, GRIDS[k], COLOURS, p)
        parts.append(Image.open(p))
        os.remove(p)
    w, h = parts[0].size
    im = Image.new('RGB', (w * 3 + 40, h + 50), '#F4F5F7')
    d = ImageDraw.Draw(im)
    f = ImageFont.truetype(os.path.join(H, 'kit', 'fonts', 'spacemono700.woff2'), 28)
    for i, p in enumerate(parts):
        im.paste(p, (i * (w + 20), 50))
        d.text((i * (w + 20) + 20, 8), 'ABC'[i], font=f, fill='#22282F')
    im.save(out, optimize=True)
    print('written', os.path.relpath(out, os.path.join(H, '..')))


if __name__ == '__main__':
    pick = next((a for a in sys.argv[1:] if a in GRIDS), 'B')
    icon.write(H, GRIDS[pick], COLOURS)
    docs = os.path.join(H, '..', 'docs')
    if '--sheet' in sys.argv:
        os.makedirs(docs, exist_ok=True)
        icon.sheet(H, GRIDS[pick], COLOURS, os.path.join(docs, 'icon-sheet.png'))
    if '--choices' in sys.argv:
        os.makedirs(docs, exist_ok=True)
        sheet(os.path.join(docs, 'icon-choices.png'))
