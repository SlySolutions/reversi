/* Sly kit, clock: a clock per player that counts down, or a stopwatch that counts up (a puzzle for one player).
   clock = SlyKit.clock({
     side: () => 0,          // whose clock runs now: an index into clock.t, or -1 when no clock runs (game over, not
                             // started, looking back in the game). Asked ten times a second, so it follows the game.
     up: false,              // true: count up (stopwatch), there is no flag then
     onTick: clock => {},    // draw the clocks
     onFlag: i => {},        // the time of side i ran out
   });
   clock.t = [300000, 300000]   the times in milliseconds; set them at the start of a game and add the increment after
                                a move yourself (clock.t[i] += inc)
   clock.pause(true / false), clock.paused
   SlyKit.fmtClock(ms) gives 5:00, 1:02:03, and tenths of a second below twenty seconds (19.4). */
SlyKit.fmtClock = function (ms, tenths) {
  'use strict';
  if (ms < 0) ms = 0;
  if (tenths !== false && ms < 20000) return (Math.floor(ms / 100) / 10).toFixed(1);
  const s = Math.ceil(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), ss = String(s % 60).padStart(2, '0');
  return h ? h + ':' + String(m).padStart(2, '0') + ':' + ss : m + ':' + ss;
};
/* For a stopwatch: whole seconds, counting up (0:07, 12:40) */
SlyKit.fmtTime = function (ms) {
  'use strict';
  const s = Math.floor(Math.max(0, ms) / 1000), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), ss = String(s % 60).padStart(2, '0');
  return h ? h + ':' + String(m).padStart(2, '0') + ':' + ss : m + ':' + ss;
};
SlyKit.clock = function (o) {
  'use strict';
  const c = { t: [0, 0], paused: false };
  let last = performance.now();
  c.pause = p => { c.paused = !!p; last = performance.now(); if (o.onTick) o.onTick(c); };
  c.running = () => !c.paused && o.side() >= 0;
  c.timer = setInterval(() => {
    const now = performance.now(), i = c.paused ? -1 : o.side();
    if (i >= 0) {
      const was = c.t[i]; c.t[i] += (o.up ? 1 : -1) * (now - last);
      if (!o.up && c.t[i] <= 0) { c.t[i] = 0; if (was > 0 && o.onFlag) o.onFlag(i); }
      if (o.onTick) o.onTick(c);
    }
    last = now;
  }, 100);
  return c;
};
