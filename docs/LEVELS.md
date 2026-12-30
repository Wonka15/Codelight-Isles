# Make your own level

Levels are in the folder `levels/`, one file for each chapter. Copy a level, change it, and open `index.html`. The new one is there at once.

```js
{ title: "First light", goal: "Walk to the lamp and light it.",
  maps: [[">.o"]],
  teach: ["A program is a list of commands.", { code: "walk()\nlight()" }],
  start: "walk()\n",
  solve: "walk()\nwalk()\nlight()",
  hints: ["The lamp is two steps away."] },
```

| Word | What it is |
| --- | --- |
| `maps` | One or more islands. The program must work on all of them |
| `teach` | The lesson. `{ code: "..." }` is an example. Write all code in Python, the game makes the other languages |
| `start` | The code at the beginning. It must not solve the level |
| `solve` | One right answer. The test plays it in all languages |
| `say` | What must be printed, one list for each map: `[["7"], ["14"]]` |
| `fix: true` | The code at the beginning has a mistake to find |

## Letters of a map

| Letter | |
| --- | --- |
| `.` | ground |
| space | water |
| `o` and `O` | a dark lamp, and one that is already on |
| `*` | a gem |
| `1` to `9` | a sign with this number |
| `#` and `T` | a rock and a tree |
| `>` `<` `^` `v` | Wick starts here and looks this way |

## Good to know

- `{lang:rust}...{/lang}` in a text is only shown in Rust. `{lang:brace}` is for all languages with `{ }`.
- A new line inside of a text is `\n`. In front of a line in a block stand four spaces.
- After a change run `node tests/run.js`. It must end with `ok`.
