#!/usr/bin/env python3
"""Sly kit icon helper: turns one drawing on a 12 x 12 grid into all the icons a Sly game needs.

In the game's src/, inlined in the page by the build: icon-touch.png (180 x 180, full square, for a shortcut on a
phone) and icon-tab.png (64 x 64, round corners on a transparent ground, for the browser tab). In site/<slug>/, named
by manifest.webmanifest: icon-192.png, icon-512.png and icon-maskable-512.png (the phone cuts its own shape, often a
circle, out of that one, so the drawing stays within the middle 80 percent).

Every cell of the grid is a whole number of pixels, so the drawing stays sharp, and at 16 pixels in a browser tab one
cell is exactly one pixel.

Use, from the game's src/make_icon.py:
    import icon                       # after sys.path.insert(0, <src>/kit)
    icon.write(H, ['............', ...twelve rows of twelve characters...], {'o': icon.ORANGE, 'a': icon.AMBER})
A '.' is empty; every other character is looked up in the colours. Needs Pillow."""
import os
from PIL import Image, ImageDraw
import slykit

BG, ORANGE, AMBER, INK = '#14171B', '#F68712', '#FFB066', '#E7E9EC'
S = 8                                    # supersample for the round corners of the tab icon
SIZES = (('src', 'icon-touch.png', 180, False, 10), ('src', 'icon-tab.png', 64, True, 4),
         ('site', 'icon-192.png', 192, False, 11), ('site', 'icon-512.png', 512, False, 30), ('site', 'icon-maskable-512.png', 512, False, 26))


def draw(grid, colours, size, rounded, cell):
    """One icon of size x size pixels. rounded: dark tile with round corners on a transparent ground (browser tab);
    otherwise a full dark square (phones cut their own shape out of it)."""
    assert len(grid) == 12 and all(len(r) == 12 for r in grid), 'the drawing is twelve rows of twelve characters'
    if rounded:
        big = Image.new('RGBA', (size * S, size * S), (0, 0, 0, 0))
        ImageDraw.Draw(big).rounded_rectangle([0, 0, size * S - 1, size * S - 1], radius=size * S * 0.22, fill=BG)
        im = big.resize((size, size), Image.LANCZOS)
    else:
        im = Image.new('RGBA', (size, size), BG)
    d = ImageDraw.Draw(im)
    o = (size - 12 * cell) // 2
    for y in range(12):
        for x in range(12):
            if grid[y][x] != '.':
                d.rectangle([o + x * cell, o + y * cell, o + (x + 1) * cell - 1, o + (y + 1) * cell - 1], fill=colours[grid[y][x]])
    return im


def write(src, grid, colours):
    """Writes the five icons of the game whose src folder is given."""
    c = slykit.config(src)
    os.makedirs(c['site_dir'], exist_ok=True)
    for where, name, size, rounded, cell in SIZES:
        im = draw(grid, colours, size, rounded, cell)
        if not rounded:
            im = im.convert('RGB')
        out = os.path.join(src if where == 'src' else c['site_dir'], name)
        im.save(out, optimize=True)
        print('written', name, os.path.getsize(out), 'bytes')


def sheet(src, grid, colours, out):
    """A sheet to show the design before anything goes live: the icon at 180, 64, 32 and 16 pixels on a light and a
    dark ground, as the browser tab and the phone will show it."""
    tab, touch = draw(grid, colours, 64, True, 4), draw(grid, colours, 180, False, 10)
    im = Image.new('RGB', (560, 440), '#F4F5F7')
    ImageDraw.Draw(im).rectangle([0, 220, 560, 440], fill='#14171B')
    for y in (20, 240):
        x = 20
        im.paste(touch, (x, y), touch); x += 200
        for size in (64, 32, 16):
            small = tab.resize((size, size), Image.LANCZOS) if size != 64 else tab
            im.paste(small, (x, y + 180 - size), small); x += size + 30
    im.save(out, optimize=True)
    print('written', os.path.relpath(out, os.path.join(src, '..')))
