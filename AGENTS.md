# Working on Codelight Isles

A game that teaches code. The player programs Wick, a small lantern robot, in Python, GDScript, Lua, Processing, Rust or Swift. Plain HTML, CSS and JavaScript.
The owner is new to programming. Read `README.md` first.

1. No build step, no packages, no framework. The game must work when `index.html` is simply opened, also without internet.
2. A new script goes into `index.html` and, if it needs no screen, into `code/load.js`.
3. **The game must never teach something wrong.** Our small engine must behave like the real languages. After a change in `code/` or `levels/`: `node tests/real.js python lua java rust gdscript=PATH`
   compares it with the real ones, and `node tests/real_godot.js PATH` does it for the Godot workshop.
4. Lessons are written once, in Python, in `levels/`. `code/translate.js` writes the other languages. Names must not be words of any language (`double` is one in Java).
5. A level needs `start` (must not win), `solve` (must win on all maps), `hints`, and words in `teach`. How to write one: `docs/LEVELS.md`.
6. Messages about mistakes are part of the lesson: say what is wrong, where, and what to do. Plain words, no blame.
7. The player's code is never run as real JavaScript. No `eval`, no `Function`. It only goes through our own engine. Show it only with `textContent`.
8. Never lose code: it is saved while typing, and "Start again" has an Undo.
9. Claude is only asked after a press on a button. It gives questions and hints, not the finished answer.
10. Everything must be our own. No names, characters or levels from other games. No passwords, keys, emails or private names.
11. Before every commit: `node tests/run.js` must end with `ok`. After a change of the page: `sh tests/page.sh`, and look at it 390 pixels wide.
12. The 3D models come from `tools/make_art.js` and the Low Poly Maker. Change the wishes there, not `art/models.js`.
13. Every file starts with 🟢 `HOW IT WORKS`. Use 🟣 `BEGINNER TIP` where a change is safe and 🔴 `DEBUG` where things break. Plain words, one plain sentence above every function.
14. In a chat, don't rewrite whole files. Give the exact lines to find, and the exact lines to put there instead.
