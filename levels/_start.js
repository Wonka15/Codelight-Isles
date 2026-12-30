// 🟢 HOW IT WORKS: the list of all chapters. Each file in levels/ adds one with CI.chapter(). All code in here is Python; the game writes it in the other languages.
// A level:  title, say what is new in `teach` (text, or { code: "..." } for an example), `goal`, `maps`, `start` (code at the beginning), `solve` (one answer), `hints`
//           `say`: what must be printed, one list for each map.   `fix: true`: the code at the beginning has a mistake to find.
// 🟣 BEGINNER TIP: more than one map? The program must work on all of them. That stops players from just counting steps.
// 🔴 DEBUG: after a change run  node tests/run.js  It plays every answer in every language.
"use strict";
(function (CI) {
  CI.chapters = [];
  CI.chapter = c => { c.levels.forEach((l, i) => { l.id = c.id + "-" + (i + 1); l.chapter = c; l.number = i + 1; }); CI.chapters.push(c); };
})(globalThis.CI ??= {});
