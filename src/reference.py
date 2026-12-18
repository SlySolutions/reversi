#!/usr/bin/env python3
"""SlyReversi: a slow, plain second implementation of the rules, written apart from engine.js and on purpose in a
different way (a list of squares, walking every direction step by step, no bitboards). It is only there to check the
engine: the same move counts from the start, and the same legal moves and boards in random games.

    python3 reference.py 6            perft 1..6 on 8 x 8
    python3 reference.py 6 --small    the same on 6 x 6"""
import sys

DIRS = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]


def start(n):
    b = [[0] * n for _ in range(n)]
    a, c = n // 2 - 1, n // 2
    b[a][a] = b[c][c] = -1          # light
    b[a][c] = b[c][a] = 1           # dark
    return b


def turned(b, r, c, me):
    """The squares a disc of colour me on (r, c) turns over."""
    n, out = len(b), []
    if b[r][c] != 0:
        return out
    for dr, dc in DIRS:
        line, rr, cc = [], r + dr, c + dc
        while 0 <= rr < n and 0 <= cc < n and b[rr][cc] == -me:
            line.append((rr, cc))
            rr += dr
            cc += dc
        if line and 0 <= rr < n and 0 <= cc < n and b[rr][cc] == me:
            out += line
    return out


def moves(b, me):
    n = len(b)
    return [(r, c) for r in range(n) for c in range(n) if turned(b, r, c, me)]


def play(b, r, c, me):
    nb = [row[:] for row in b]
    for rr, cc in turned(b, r, c, me):
        nb[rr][cc] = me
    nb[r][c] = me
    return nb


def perft(b, me, d, passed=False):
    if d == 0:
        return 1
    ms = moves(b, me)
    if not ms:
        return 1 if passed else perft(b, -me, d - 1, True)
    return sum(perft(play(b, r, c, me), -me, d - 1) for r, c in ms)


if __name__ == '__main__':
    depth = int(sys.argv[1]) if len(sys.argv) > 1 else 6
    n = 6 if '--small' in sys.argv else 8
    print([perft(start(n), 1, d) for d in range(1, depth + 1)])
