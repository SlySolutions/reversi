/* Sly kit, history: take back and forward through a game. A list of steps with a pointer; a new step after going
   back replaces what came after it.
   hist = SlyKit.history(first)        first describes the starting position (anything the game likes)
   hist.push(step)                     a move was played
   hist.items, hist.cur                all steps and where we are now; hist.at() is the current step
   hist.last(), hist.atEnd()
   hist.go(i)                          jump to step i; gives true when that changed anything
   hist.back(ok), hist.forward(ok)     one step, or further until ok(i) holds (skip the moves of the computer:
                                       hist.back(i => humanToMove(i)))
   hist.canBack(), hist.canForward()   for the disabled state of the buttons */
SlyKit.history = function (first) {
  'use strict';
  const h = { items: [first], cur: 0 };
  h.at = () => h.items[h.cur];
  h.last = () => h.items.length - 1;
  h.atEnd = () => h.cur === h.items.length - 1;
  h.push = step => { h.items.length = h.cur + 1; h.items.push(step); h.cur++; };
  h.go = i => { i = Math.max(0, Math.min(h.last(), i)); if (i === h.cur) return false; h.cur = i; return true; };
  h.back = ok => { let i = h.cur - 1; while (i > 0 && ok && !ok(i)) i--; return h.go(i); };
  h.forward = ok => { let i = h.cur + 1; while (i < h.last() && ok && !ok(i)) i++; return h.go(i); };
  h.canBack = () => h.cur > 0;
  h.canForward = () => h.cur < h.last();
  return h;
};
