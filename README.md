# Codelight Isles

A game that teaches real code. The lamps of the islands went out. You program Wick, a small lantern on two legs, and bring the light back.

![Wick on his way](docs/picture.png)

- **55 levels:** commands, loops, variables, decisions, functions, lists, and finding bugs
- **Six languages:** Python, GDScript, Lua, Processing, Rust and Swift. Change the language at any time and compare
- **Two workshops:** move a boat with real Godot scripts (`_process(delta)`, input, jumping), and paint with Processing
- **You see what the code does:** the line that runs lights up, and all variables are shown while they change
- **Mistakes are explained** in plain words: *Line 3: Splash! There is only water ahead.*
- Works on a phone, a tablet and a computer, without internet, without an account

## Play

**In the browser:** https://wonka15.github.io/Codelight-Isles/

**Without internet:** green button **Code**, *Download ZIP*, unzip it and open `index.html`. That is all.

## How it teaches

1. **Learn:** one new idea, with a short example
2. **Code:** a program that nearly works. Make it work. On a phone you can tap the words instead of typing them
3. **Run or Step:** watch it, or go line by line
4. Stuck? There are hints, and in the end one answer to study
5. After each level you see the same answer in all six languages

Many levels have two or three islands, and your program must work on all of them. So counting steps is not enough.

## Is it real code?

Yes. The game has its own small engine for the six languages. All answers and examples were also run in the real Python, Lua, Rust, Java (that is what Processing is made of)
and Godot 4.8, and the results were the same. Swift was not compared with the real one yet.

The engine knows what the lessons need. It has no classes, no dictionaries and no imports. Wick's commands, such as `walk()`, exist only in this game.

## Change it

- **Make your own level:** [docs/LEVELS.md](docs/LEVELS.md)
- **Something is broken:** [docs/DEBUGGING.md](docs/DEBUGGING.md)
- **You want an AI to help:** let it read [AGENTS.md](AGENTS.md)

The notes in the code have colors: 🟢 how it works, 🟣 safe to change, 🔴 when something breaks.

Made by Wonka15 and Claude. The 3D models come from the Low Poly Maker. [MIT license](LICENSE)
