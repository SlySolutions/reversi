/* Sly kit, hints: a hint in steps, so that not everything is given away at once. A slider sets how much is told
   (which piece, the move, the plan: the game decides what every step means), and a hint is counted once per position.
   hints = SlyKit.hints({
     range: '#rngHint',            // <input type="range" min="1" max="3">
     ticks: '#hintTicks',          // optional: the words under the slider, one <span> per step
     solve: done => { ... },       // work out the hint for the position on the board and call done(data)
     draw: h => { ... },           // show it: h.busy, h.data (null: nothing asked), h.level() (the step of the slider)
     onLevel: n => { ... },        // optional: the slider moved (store the choice)
     onCount: h => { ... },        // optional: a hint was counted (store h.used and h.seen)
   });
   hints.ask(key)     key names the position (a move number, a position string): asking again for the same position
                      shows the answer that is already there, and counts only once
   hints.clear()      after a move: the hint goes away
   hints.used         how many positions got a hint in this game; hints.reset(used, seen) at the start of a game */
SlyKit.hints = function (o) {
  'use strict';
  const $ = SlyKit.$, range = $(o.range), ticks = o.ticks ? SlyKit.$$(o.ticks + ' span') : [];
  const h = { data: null, busy: false, key: null, used: 0, seen: [] };
  h.level = () => +range.value;
  h.setLevel = n => { range.value = n; h.draw(); };
  h.draw = () => { ticks.forEach((s, i) => s.classList.toggle('on', i + 1 === h.level())); o.draw(h); };
  h.ask = key => {
    key = String(key);
    if (h.key === key && (h.busy || h.data != null)) { h.draw(); return; }
    h.key = key; h.busy = true; h.data = null; h.draw();
    o.solve(data => {
      if (h.key !== key || !h.busy) return;
      h.busy = false; h.data = data;
      if (data != null && h.seen.indexOf(key) < 0) { h.seen.push(key); h.used++; if (o.onCount) o.onCount(h); }
      h.draw();
    });
  };
  h.clear = () => { h.key = null; h.busy = false; h.data = null; h.draw(); };
  h.reset = (used, seen) => { h.used = used || 0; h.seen = (seen || []).map(String); h.clear(); };
  range.addEventListener('input', () => { if (o.onLevel) o.onLevel(h.level()); h.draw(); });
  return h;
};
