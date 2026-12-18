#!/usr/bin/env python3
"""Sly kit share image helper: the 1200 x 630 picture for link previews (og-image.png), in the layout all Sly games
share. The text is on the left: a small line in capitals, the name with "Sly" in orange, a sentence, two short lines
and the address with an orange line under it. The right side (from x = 640) is for the game's own drawing.

Use, from the game's src/make_og.py:
    import og                         # after sys.path.insert(0, <src>/kit)
    card = og.Card(H)                 # reads game.json: the name and the address come from there
    card.text('CHESS · PRIVATE · IN YOUR BROWSER', 'Play chess against the computer',
              ['No account · no cookies', 'Nothing leaves your browser'])
    d, S = card.d, card.S             # draw the picture: ImageDraw at twice the size, so multiply every number by S
    d.rectangle([660 * S, 80 * S, 1130 * S, 550 * S], fill=og.DARK)
    card.save()                       # ../site/<slug>/og-image.png
The address on the picture is the address the page runs on: if that changes, the picture is made again. Needs Pillow."""
import os
from PIL import Image, ImageDraw, ImageFont
import slykit

BG, INK, MUTED, ORANGE, AMBER, LIGHT, DARK = '#14171B', '#E7E9EC', '#A6AEB8', '#F68712', '#FFB066', '#8C97A4', '#4B5562'
FONTS = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fonts')


def font(name, size, weight=None):
    """manrope.woff2 (weight 200 to 800), spacemono400.woff2 or spacemono700.woff2"""
    f = ImageFont.truetype(os.path.join(FONTS, name), size)
    if weight:
        f.set_variation_by_axes([weight])
    return f


class Card:
    S = 2                                # supersample for smooth text and edges
    LEFT, RIGHT = 72, 640                # the text starts at LEFT; the game's drawing starts at RIGHT

    def __init__(self, src):
        self.src = src
        self.c = slykit.config(src)
        self.im = Image.new('RGB', (1200 * self.S, 630 * self.S), BG)
        self.d = ImageDraw.Draw(self.im)

    def text(self, eyebrow, sentence, lines, room=None):
        """room: how many pixels the name may take (default: up to the drawing). A long name gets a smaller letter."""
        d, S, x0 = self.d, self.S, self.LEFT * self.S
        mono = font('spacemono700.woff2', 20 * S)
        tx = x0
        for ch in eyebrow:
            d.text((tx, 150 * S), ch, font=mono, fill=MUTED)
            tx += d.textlength(ch, font=mono) + 2 * S
        a, b = self.c['brand']
        room = (room or self.RIGHT - self.LEFT - 24) * S
        size = 118                                 # SlyChess; SlyCheckers needs 88 to stay clear of the board
        while size > 56 and d.textlength(a + b, font=font('manrope.woff2', size * S, 800)) > room:
            size -= 2
        big = font('manrope.woff2', size * S, 800)
        y = (180 + (118 - size) * 0.4) * S         # a smaller name starts a little lower, so it stays on the same base line
        d.text((x0 - 3 * S, y), a, font=big, fill=ORANGE)
        d.text((x0 - 3 * S + d.textlength(a, font=big), y), b, font=big, fill=INK)
        d.text((x0, 326 * S), sentence, font=font('manrope.woff2', 31 * S, 700), fill=INK)
        small = font('manrope.woff2', 27 * S, 500)
        for i, line in enumerate(lines[:2]):
            d.text((x0, (384 + 38 * i) * S), line, font=small, fill=MUTED)
        url = self.c['url'].split('://', 1)[1].rstrip('/')
        um = font('spacemono700.woff2', 24 * S)
        d.text((x0, 520 * S), url, font=um, fill=INK)
        d.rectangle([x0, 556 * S, x0 + d.textlength(url, font=um), 559 * S], fill=ORANGE)

    def save(self):
        os.makedirs(self.c['site_dir'], exist_ok=True)
        out = os.path.join(self.c['site_dir'], 'og-image.png')
        (self.im.resize((1200, 630), Image.LANCZOS)
         .quantize(colors=128, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).save(out, optimize=True))
        print('written', os.path.relpath(out, os.path.join(self.src, '..')), round(os.path.getsize(out) / 1024), 'KB')
        return out
