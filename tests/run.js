// 🟢 HOW IT WORKS: plays every level in every language. The answer must win on all maps, the code at the beginning must not.  node tests/run.js
"use strict";
const CI = require("../code/load.js");
let bad = 0, count = 0;
const check = (what, ok, more = "") => { count++; if (!ok) { bad++; console.log("BAD: " + what, more); } };
for (const c of CI.chapters) for (const l of c.levels) for (const lang of Object.keys(CI.languages)) {
  const name = `${l.id} in ${lang}`;
  let answer, start;
  try { answer = CI.translate(l.solve, lang); start = CI.translate(l.start, lang); l.teach.forEach(t => t.code && CI.piece(t.code, lang)); } catch (e) { check(name + " can be written", false, e.stack.split("\n").slice(0, 3).join(" ")); continue; }
  l.maps.forEach((m, n) => { try { const r = CI.play(answer, lang, l, n); check(`${name}: the answer wins on map ${n + 1}`, r.words === null, `${r.words} (line ${r.line})\n${answer}`); } catch (e) { check(name, false, e.stack.split("\n").slice(0, 4).join(" ")); } });
  try { const all = l.maps.map((m, n) => CI.play(start, lang, l, n, 2000)); check(name + ": the start doesn't win yet", all.some(r => r.words)); if (l.start && lang !== "python") check(name + ": the start is real code", !all.some(r => r.broken && !/Bonk|Splash|lamp|gem|sign|list has/.test(r.words)), all.map(r => r.words).join() + "\n" + start); } catch (e) { check(name + " start", false, e.stack.split("\n").slice(0, 4).join(" ")); }
}
console.log(`${CI.chapters.length} chapters, ${CI.chapters.reduce((s, c) => s + c.levels.length, 0)} levels, ${count} checks`);
console.log(bad ? "BAD: " + bad : "ok"); process.exit(bad ? 1 : 0);
