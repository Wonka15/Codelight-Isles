// 🟢 HOW IT WORKS: plays every level in every language. The answer must win on all maps, the code at the beginning must not.  node tests/run.js
"use strict";
const CI = require("../code/load.js");
let bad = 0, count = 0;
const check = (what, ok, more = "") => { count++; if (!ok) { bad++; console.log("BAD: " + what, more); } };
for (const c of CI.chapters) for (const l of c.levels) for (const lang of c.only ? [] : Object.keys(CI.languages)) {
  const name = `${l.id} in ${lang}`;
  let answer, start;
  try { answer = CI.translate(l.solve, lang); start = CI.translate(l.start, lang); l.teach.forEach(t => t.code && CI.piece(t.code, lang)); } catch (e) { check(name + " can be written", false, e.stack.split("\n").slice(0, 3).join(" ")); continue; }
  l.maps.forEach((m, n) => { try { const r = CI.play(answer, lang, l, n); check(`${name}: the answer wins on map ${n + 1}`, r.words === null, `${r.words} (line ${r.line})\n${answer}`); } catch (e) { check(name, false, e.stack.split("\n").slice(0, 4).join(" ")); } });
  try { const all = l.maps.map((m, n) => CI.play(start, lang, l, n, 2000)); check(name + ": the start doesn't win yet", all.some(r => r.words)); if (l.start && lang !== "python") check(name + ": the start is real code", !all.some(r => r.broken && !/Bonk|Splash|lamp|gem|sign|list has/.test(r.words)), all.map(r => r.words).join() + "\n" + start); } catch (e) { check(name + " start", false, e.stack.split("\n").slice(0, 4).join(" ")); }
}
// The Godot workshop: the answer must win, at every speed of the computer. A little robot presses the keys.
const sail = (l, code, rate) => { const g = new CI.GodotLab(code, l), keys = (l.bot || []).flatMap(([k, s]) => [[k, s]]); let r = null, left = 0, key = ""; for (let i = 0; i < rate * 12 && r === null; i++) { if (left <= 0 && keys.length) { if (key) g.press(key, false); [key, left] = keys.shift(); if (key) g.press(key, true); } left -= 1 / rate; g.frame(1 / rate); r = g.result(); } return r ?? "nothing happened"; };
for (const l of CI.chapters.find(c => c.id === "godot").levels) for (const rate of l.rates || [60]) { try { const r = sail(l, l.solve, rate); check(`${l.id} at ${rate}: the answer wins`, r === "", r); if (rate === 60) check(l.id + ": the start doesn't win yet", sail(l, l.start, rate) !== ""); } catch (e) { check(l.id, false, e.stack.split("\n").slice(0, 3).join(" ")); } }
// Mistakes that beginners make, and what the game must say about them.
const WRONG = [["python", "for i in range(3)\n    walk()", 1, /colon/], ["python", "for i in range(3):\nwalk()", 1, /further to the right/], ["python", "walk", 1, /add brackets/], ["python", "if x = 3:\n    walk()", 1, /use two/], ["python", "wal()", 1, /Did you mean walk/], ["python", "print(Hello)", 1, /quotes/],
  ["python", "x = 5\nprint(\"a\" + x)", 2, /str\(/], ["python", "while True:\n    turn_left()", 2, /never stops/], ["gdscript", "func _ready():\n\tx = 3", 2, /var x/], ["lua", "if can_walk() then\n walk()", 1, /end/], ["processing", "walk()", 1, /; missing/], ["processing", "turn_left();", 1, /turnLeft/], ["rust", "fn main() { let x = 1; x = 2; }", 1, /let mut x/], ["swift", "let x = 1\nx = 2", 2, /var/]];
for (const [lang, code, line, words] of WRONG) { const r = CI.play(code, lang, { maps: [[">...o"]] }, 0, 800); check(`mistake in ${lang}: ${JSON.stringify(code)}`, words.test(r.words || "") && r.line === line, `${r.line}: ${r.words}`); }
console.log(`${CI.chapters.length} chapters, ${CI.chapters.reduce((s, c) => s + c.levels.length, 0)} levels, ${count} checks`);
console.log(bad ? "BAD: " + bad : "ok"); process.exit(bad ? 1 : 0);
