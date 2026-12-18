/* SlyReversi's own check, run in the page by kit/check.py. Plays through the page: a game against the computer (the
   engine in a Worker), legal moves on and off, a hint in steps, take back and forward, the coach after a blunder, the
   small board, the share link, the analysis, and a series of random games to the end. Ends in 'ok'. */
const D = SlyReversiDebug, $ = s => document.querySelector(s), $$ = s => Array.from(document.querySelectorAll(s));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const need = (ok, why) => { if (!ok) throw new Error(why); };
const until = async (fn, why, n) => { for (let i = 0; i < (n || 120); i++) { if (fn()) return; await sleep(50); } throw new Error('waited in vain: ' + why); };
const cell = s => $('.cell[data-s="' + s + '"]');
const X = SlyReversiEngine();

/* 1. Against level 1 as dark: one move, the computer answers from a Worker */
$('#segOpp [data-v="cpu"]').click(); $('#segSize [data-v="8"]').click(); $('#segColor [data-v="d"]').click();
$('.lv[data-lv="1"]').click(); $('#bStart').click(); if (D.hist.last()) $('#bStart').click();
need(D.G.level === 1 && D.hist.last() === 0 && $$('.cell').length === 64, 'new game at level 1 on 8 x 8');
$('#oShow').checked = true; $('#oShow').dispatchEvent(new Event('change'));
need($$('.cell.mv').length === 4, 'four legal moves shown at the start, got ' + $$('.cell.mv').length);
$('#bShow').click(); need($$('.cell.mv').length === 0 && !D.S.show, 'legal moves hidden'); $('#bShow').click();
cell(19).click();                                                    // d3
need(D.hist.last() >= 1 && D.E.count().d === 4, 'd3 turns one disc');
await until(() => D.hist.last() >= 2 && !D.thinking, 'the answer of the computer');
need($('#term').textContent.indexOf('· worker') > 0, 'the engine did not run in a Worker');

/* 2. A hint in steps: the idea, then the square; counted once */
$('#rngHint').value = 1; $('#rngHint').dispatchEvent(new Event('input'));
$('#bHint2').click();
await until(() => D.hints.data && !D.hints.busy, 'the hint');
need($$('#hintOut .ln').length >= 2 && $$('.cell.hbest').length === 0, 'step 1 explains without showing the square');
$('#rngHint').value = 3; $('#rngHint').dispatchEvent(new Event('input'));
need($$('.cell.hbest').length === 1, 'step 3 marks one square');
$('#bHint2').click(); await sleep(80);
need(D.hints.used === 1, 'a hint for one position is counted once');
$('#rngHint').value = 4; $('#rngHint').dispatchEvent(new Event('input'));
need($$('.cell .lbl').length >= 1, 'step 4 shows scores on the board');

/* 3. Take back skips the move of the computer; forward brings it back */
const before = D.hist.last();
$('#bUndo').click(); need(D.hist.cur === before - 2 && !$('#bRedo').disabled, 'take back');
$('#bRedo').click(); need(D.hist.cur === before, 'forward');

/* 4. The coach: a position from a link where one move loses a lot; playing it brings the coach, take back undoes it */
let link = null;
for (let g = 0; g < 40 && !link; g++) {
  X.set(8, []); const ms = [];
  for (let k = 0; k < 22; k++) { const ls = X.legal(); if (!ls.length) break; const m = ls[Math.random() * ls.length | 0]; X.play(m); ms.push(m); }
  if (X.side() !== 1 || X.legal().length < 3) continue;
  const r = X.think({ depth: 4, all: true }); r.all.sort((a, b) => b.s - a.s);
  const worst = r.all[r.all.length - 1];
  if (r.all[0].s - worst.s >= 1200) link = { ms, bad: worst.m };
}
need(link, 'found a position with a clear blunder');
$('#oCoach').checked = true; $('#oCoach').dispatchEvent(new Event('change'));
location.hash = '#m=' + link.ms.map(X.name).join('') + '&o=c4d';
await until(() => D.G.level === 4 && D.hist.last() === link.ms.length && location.hash === '', 'the game from the link');
await until(() => D.pre, 'the computer looks at the position', 200);
cell(link.bad).click();
await until(() => !$('#coach').hidden, 'the coach after a blunder', 200);
need(D.coaching && !D.thinking, 'the computer waits while the coach speaks');
$('#cBack').click();
need(D.hist.cur === link.ms.length && $('#coach').hidden, 'take back from the coach');

/* 5. The small board, and the share link of a running game */
$('#segOpp [data-v="human"]').click(); $('#segSize [data-v="6"]').click(); $('#bStart').click(); if (D.hist.last()) $('#bStart').click();
need(D.G.size === 6 && $$('.cell').length === 36, 'board of 6 x 6');
for (let k = 0; k < 3; k++) D.play(D.E.legal()[0], 'human');
const url = D.shareUrl();
need(/#m=([a-f][1-6]){3}&o=h&s=6$/.test(url), 'share link: ' + url);

/* 6. Random games through the page to the end, both boards; the result link brings back the same end */
for (let g = 0; g < 8; g++) {
  D.S.opp = 'human'; D.S.size = g % 2 ? 6 : 8; D.newGame();
  for (let k = 0; k < 80 && !D.G.over; k++) { const ls = D.E.legal(); D.play(ls[Math.random() * ls.length | 0], 'human'); }
  need(D.G.over && D.G.over.why === 'end', 'game ' + g + ' ended');
  const c = D.E.count(), n = D.hist.last();
  need($('#status').classList.contains('end') && !$('#bShare').hidden, 'the end on the page');
  X.set(D.G.size, D.hist.items.slice(1).map(x => x.m));
  need(X.over() && X.count().d === c.d && X.count().w === c.w, 'game ' + g + ': a second engine replays the same end');
  location.hash = D.shareUrl(true).split('#')[1];
  await until(() => location.hash === '' && D.hist.last() === n && D.G.counted, 'game ' + g + ' from its link');
  need(D.E.count().d === c.d && D.G.over, 'game ' + g + ' from its link has the same end');
}
need(JSON.parse(localStorage.getItem('slyreversi_v1')).G.moves.length === D.hist.last(), 'the game is in storage');

/* 7. The analysis of a game on the small board (quick) */
D.S.size = 6; D.newGame();
for (let k = 0; k < 80 && !D.G.over; k++) { const ls = D.E.legal(); D.play(ls[Math.random() * ls.length | 0], 'human'); }
$('#bAnalyse').click();
await until(() => D.G.an, 'the analysis', 600);
need($$('#anOut .an').length === 2 && $('#anOut svg'), 'analysis for both players, with a graph');
D.S.opp = 'cpu'; D.S.size = 8; D.newGame();
return 'ok';
