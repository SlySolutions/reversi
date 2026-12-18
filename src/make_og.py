#!/usr/bin/env python3
"""SlyReversi share image (1200 x 630) for link previews: writes ../site/reversi/og-image.png.
The text, the name and the address come from the kit (kit/og.py) and game.json; this script draws only the board:
a game in the middle, where dark has just played (orange ring) and four light discs are turning over."""
import os, sys
H = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(H, 'kit'))
import og

card = og.Card(H)
card.text('REVERSI · PRIVATE · IN YOUR BROWSER', 'Reversi against the computer',
          ['Hints that explain why · a blunder coach', 'No account · nothing leaves your browser'])
d, S = card.d, card.S
# rows from the top; d dark, l light, n the new disc, f a disc turning (light to dark), . empty
POS = ['........',
       '........',
       '...dffn.',
       '..lldf..',
       '..ldfl..',
       '...dll..',
       '....l...',
       '........']
bx, by, sq, gap = 700, 85, 56, 4
d.rounded_rectangle([(bx - 10) * S, (by - 10) * S, (bx + 8 * sq + 7 * gap + 10) * S, (by + 8 * sq + 7 * gap + 10) * S], radius=16 * S, fill='#1E4A40')
for r, row in enumerate(POS):
    for c, ch in enumerate(row):
        x0, y0 = (bx + c * (sq + gap)) * S, (by + r * (sq + gap)) * S
        d.rounded_rectangle([x0, y0, x0 + sq * S, y0 + sq * S], radius=4 * S, fill='#2B6A58')
        m = 7 * S
        box = [x0 + m, y0 + m, x0 + sq * S - m, y0 + sq * S - m]
        if ch == 'd' or ch == 'n':
            d.ellipse(box, fill='#14171B', outline=og.ORANGE if ch == 'n' else '#4B5562', width=(4 if ch == 'n' else 2) * S)
        elif ch == 'l':
            d.ellipse(box, fill='#F7F7F4', outline='#C9CCD1', width=2 * S)
        elif ch == 'f':                                   # halfway through turning: a narrow ellipse, half dark half light
            cx = x0 + sq * S / 2
            d.ellipse([cx - 9 * S, box[1], cx + 9 * S, box[3]], fill='#F7F7F4', outline=og.AMBER, width=2 * S)
            d.chord([cx - 9 * S, box[1], cx + 9 * S, box[3]], 90, 270, fill='#14171B')
card.save()
