// 🟢 HOW IT WORKS: all sounds are made while you play, there are no sound files. A sound is a list of notes: [when, how high, how long, how loud].
// 🟣 BEGINNER TIP: change the numbers and listen. 440 is the note A, 880 is one octave higher.
"use strict";
(function (CI) {
  const SOUNDS = { walk: [[0, 190, 0.05, 0.12, "triangle"]], turn: [[0, 260, 0.05, 0.08, "triangle"]], light: [[0, 660, 0.14, 0.16], [0.07, 990, 0.3, 0.16]], grab: [[0, 880, 0.08, 0.13], [0.06, 1320, 0.2, 0.13]], print: [[0, 520, 0.06, 0.09, "triangle"]], fail: [[0, 220, 0.16, 0.16, "triangle"], [0.13, 160, 0.26, 0.16, "triangle"]], win: [[0, 523, 0.2, 0.16], [0.12, 659, 0.2, 0.16], [0.24, 784, 0.2, 0.16], [0.36, 1047, 0.6, 0.18]] };
  let box = null;
  CI.sound = name => {
    if (!CI.save.get("sound") || !SOUNDS[name]) return;
    try {
      box ??= new (globalThis.AudioContext || globalThis.webkitAudioContext)(); if (box.state === "suspended") box.resume();
      for (const [at, high, long, loud, kind] of SOUNDS[name]) { const o = box.createOscillator(), g = box.createGain(), t = box.currentTime + at; o.type = kind || "sine"; o.frequency.value = high; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0008, t + long); o.connect(g).connect(box.destination); o.start(t); o.stop(t + long + 0.05); }
    } catch { /* no sound here */ }
  };
})(globalThis.CI ??= {});
