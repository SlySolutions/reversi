#!/usr/bin/env python3
"""SlyReversi engine tests, run in Chrome without a window (runjs.py) and compared with reference.py.

    python3 test_engine.py            perft to depth 8 (8 x 8 and 6 x 6), random games, search and exact end
    python3 test_engine.py --deep     also perft 9 to 11 on 8 x 8 (about a minute and a half)

1. Perft from the start against the published numbers (8 x 8, aartbik.com, "Perft for Reversi") and against the slow
   second implementation (6 x 6, and 8 x 8 to depth 7).
2. 300 random games on both boards: at every step the legal moves and the board must be the same in both.
3. The search: the exact end agrees with a plain full search; the levels answer in time."""
import json, random, sys, time
import reference as ref
from runjs import run

PUBLISHED = [4, 12, 56, 244, 1396, 8200, 55092, 390216, 3005288, 24571284, 212258800]
fails = []


def say(ok, text, detail=''):
    print('  ' + ('ok  ' if ok else 'FAIL') + ' ' + text + (': ' + str(detail) if detail and not ok else ''))
    if not ok:
        fails.append(text)


deep = '--deep' in sys.argv
d8 = 11 if deep else 8
t = time.time()
got = run('return [%s].map(d => E.perft(d))' % ','.join(map(str, range(1, d8 + 1))), timeout=900)
say(got == PUBLISHED[:d8], 'perft 1..%d on 8 x 8 equals the published numbers (%.0f s)' % (d8, time.time() - t), got)
small = run('E.set(6, []); return [1,2,3,4,5,6,7,8].map(d => E.perft(d))')
say(small == [ref.perft(ref.start(6), 1, d) for d in range(1, 9)], 'perft 1..8 on 6 x 6 equals the second implementation', small)
say(got[:7] == [ref.perft(ref.start(8), 1, d) for d in range(1, 8)], 'perft 1..7 on 8 x 8 equals the second implementation')

# 2. random games, played by the engine, replayed by the reference
games = run('''
const out = [];
for (let g = 0; g < 300; g++) {
  const n = g % 3 === 0 ? 6 : 8; E.set(n, []); const steps = [];
  for (let k = 0; k < 80; k++) {
    const ls = E.legal().slice().sort((a, b) => a - b);
    if (!ls.length && !E.oppLegal().length) break;
    const m = ls.length ? ls[Math.random() * ls.length | 0] : -1;
    E.play(m); steps.push({ ls, m, b: E.board().join(','), side: E.side() });
  }
  out.push({ n, steps, over: E.over(), c: E.count() });
}
return out;''', timeout=300)
bad = []
for gi, g in enumerate(games):
    n, b, me = g['n'], ref.start(g['n']), 1
    for k, st in enumerate(g['steps']):
        ls = sorted(r * 8 + c for r, c in ref.moves(b, me))
        if ls != st['ls']:
            bad.append('game %d step %d: moves %s vs %s' % (gi, k, st['ls'], ls))
            break
        if st['m'] >= 0:
            b = ref.play(b, st['m'] // 8, st['m'] % 8, me)
        me = -me
        if ','.join(str(x) for row in b for x in row) != st['b'] or me != st['side']:
            bad.append('game %d step %d: board differs' % (gi, k))
            break
    else:
        if g['over'] != (not ref.moves(b, me) and not ref.moves(b, -me)):
            bad.append('game %d: end differs' % gi)
say(not bad, '%d random games (%d positions) agree with the second implementation' % (len(games), sum(len(g['steps']) for g in games)), bad[:3])

# 3. search
r = run('''
const out = [];
for (let g = 0; g < 12; g++) {
  /* a random game to 10 empty squares, then: exact score of every move, and a plain full-width search to the end */
  E.set(8, []); const ms = [];
  while (E.count().e > 10) { const ls = E.legal(); const m = ls.length ? ls[Math.random() * ls.length | 0] : -1; if (!ls.length && !E.oppLegal().length) break; E.play(m); ms.push(m); }
  if (E.over() || !E.legal().length) continue;
  const ex = E.think({ exact: 10, all: true });
  E.set(8, ms);
  const full = E.think({ depth: 30, all: true });
  out.push({ ex: ex.all.map(x => [x.m, x.s]).sort((a, b) => a[0] - b[0]), full: full.all.map(x => [x.m, x.s]).sort((a, b) => a[0] - b[0]), exact: ex.exact, fe: full.exact });
}
return out;''', timeout=300)
diff = [x for x in r if x['ex'] != x['full']]
say(r and not diff, 'exact end at 10 empty squares agrees with a full search to the end (%d positions)' % len(r), diff[:1])

r = run('''
const out = {};
for (const [name, o] of [['d4', { depth: 4 }], ['t1000', { depth: 60, time: 1000 }], ['exact14', { exact: 14, time: 8000 }], ['exact18', { exact: 18, time: 4000 }]]) {
  const times = [], depths = [], ex = [];
  for (let g = 0; g < 4; g++) {
    E.set(8, []); const want = name.startsWith('exact') ? +name.slice(5) : 40;
    while (E.count().e > want) { const ls = E.legal(); if (!ls.length && !E.oppLegal().length) break; E.play(ls.length ? ls[Math.random() * ls.length | 0] : -1); }
    if (!E.legal().length) continue;
    const r = E.think(o); times.push(r.ms); depths.push(r.depth); ex.push(!!r.exact);
  }
  out[name] = { times, depths, ex };
}
return out;''', timeout=300)
print('     search times (ms) and depths:', json.dumps(r))
say(max(r['d4']['times']) < 1500, 'depth 4 answers quickly')
say(max(r['t1000']['times']) < 1800, 'a search of 1 second stays near 1 second')
say(all(r['exact14']['ex']), 'the end is worked out exactly from 14 empty squares')
say(max(r['exact18']['times']) < 9000, 'an exact end that takes too long gives way to the normal search in time')

print('all good' if not fails else 'NOT good: ' + '; '.join(fails))
sys.exit(1 if fails else 0)
