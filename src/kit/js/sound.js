/* Sly kit, sound: short synthesised sounds, no audio files. In the nerd theme everything is a square wave (8-bit).
   sfx = SlyKit.sound({ on: () => S.sound, sounds: { own: { normal: [[freq, at, length, wave, volume], ...], nerd: [[freq, at, length], ...] } } })
   sfx('move'). The standard sounds: move, cap (take), good (a small reward), end and win; a game can add or replace. */
SlyKit.sound = function (o) {
  'use strict';
  const STD = {
    move: { normal: [[240, 0, 0.07, 'triangle', 0.12]], nerd: [[523, 0, 0.04]] },
    cap: { normal: [[150, 0, 0.09, 'square', 0.06], [95, 0.03, 0.1, 'triangle', 0.12]], nerd: [[196, 0, 0.05], [131, 0.05, 0.08]] },
    good: { normal: [[660, 0, 0.08, 'triangle', 0.1], [880, 0.09, 0.12, 'triangle', 0.1]], nerd: [[784, 0, 0.05], [1047, 0.06, 0.05], [1319, 0.12, 0.09]] },
    end: { normal: [[523, 0, 0.14, 'triangle', 0.1], [659, 0.14, 0.14, 'triangle', 0.1], [784, 0.28, 0.3, 'triangle', 0.1]], nerd: [[392, 0, 0.13], [330, 0.14, 0.13], [262, 0.28, 0.13]] },
    win: { nerd: [523, 659, 784, 1047, 784, 1047, 1319, 1568].map((f, i) => [f, i * 0.1, i === 7 ? 0.35 : 0.09]) },
  };
  STD.win.normal = STD.end.normal;
  const sounds = Object.assign({}, STD, o.sounds);
  let ac = null;
  return function (kind) {
    if (o.on && !o.on()) return;
    const s = sounds[kind]; if (!s) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
      const nerd = SlyKit.theme.isNerd() && s.nerd;
      (nerd ? s.nerd : s.normal || []).forEach(n => {
        const osc = ac.createOscillator(), g = ac.createGain(), at = ac.currentTime + n[1];
        osc.type = nerd ? 'square' : n[3] || 'triangle'; osc.frequency.value = n[0];
        g.gain.setValueAtTime(nerd ? 0.05 : n[4] || 0.1, at); g.gain.exponentialRampToValueAtTime(0.0001, at + n[2]);
        osc.connect(g); g.connect(ac.destination); osc.start(at); osc.stop(at + n[2] + 0.02);
      });
    } catch (e) {}
  };
};
