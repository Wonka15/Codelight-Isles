# When something is wrong

| What you see | Where to look |
| --- | --- |
| A white page | Press F12, Console. The first red line names the file. Mostly a comma or a bracket is missing |
| A level can't be solved | `node tests/run.js` plays all of them and names the wrong one |
| "The game doesn't understand this program" | Something our small engine can't do. The Console shows more. See the list below |
| A flat map instead of the 3D island | The browser has no WebGL. The game works anyway, see `flat()` in `game/stage.js` |
| Progress is gone | It lives in the browser. Private windows forget it. Use "Copy my progress" |
| Wrong colors in the code | `CI.paint` in `page/editor.js`, and the words of the language in `code/languages.js` |

Helpful addresses: `index.html?level=reef-2` opens one level, `index.html?all` shows everything as solved, `tests/look.html` shows many islands.

## Which file does what

| File | Its job |
| --- | --- |
| `code/languages.js` | what is special in each language |
| `code/tokens.js`, `parse.js`, `statements_*.js` | understand the code, and explain mistakes |
| `code/run.js` | runs it, line by line |
| `code/translate.js` | writes Python code in the other languages |
| `game/world.js` | the rules of the island and Wick's commands |
| `game/stage.js`, `looks.js` | the 3D picture |
| `game/labs.js` | the Godot and the Processing workshop |
| `levels/` | all lessons |
| `page/` | buttons, code field, sounds, saving |

## What the engine can't do yet

Classes, dictionaries, `match`, `try`, and imports. It is made for the lessons, not for big programs. For those take the real language, or an editor.
