// 🟢 HOW IT WORKS: one island and the rules on it. There is no drawing in here, so the tests can play without a screen.
// A map is made of letters:   .  ground    o  dark lamp    O  lamp that is on    *  gem    1-9  sign with a number    #  rock    T  tree
//                             > < ^ v  here Wick starts, and looks this way    space  water
// 🟣 BEGINNER TIP: a new command for Wick is one row in COMMANDS and one case in call(). Every language knows it at once.
// 🔴 DEBUG: "is won" is decided in problem(). It gives back null when everything is done, or the words for the player.
"use strict";
(function (CI) {
  // act: Wick moves, so the game shows it. gives: what kind of value comes back.
  CI.COMMANDS = {
    walk: { act: true, what: "one step ahead" }, turn_left: { act: true, what: "turn to the left" }, turn_right: { act: true, what: "turn to the right" },
    light: { act: true, what: "switch the lamp here on, or off" }, grab: { act: true, what: "take the gem here" },
    can_walk: { gives: "bool", what: "Is there ground ahead?" }, is_dark: { gives: "bool", what: "Is there a dark lamp here?" }, gem_here: { gives: "bool", what: "Is there a gem here?" }, read_sign: { gives: "int", what: "the number on the sign here" },
  };
  const WAYS = [[0, -1], [1, 0], [0, 1], [-1, 0]];   // north, east, south, west

  CI.World = class {
    constructor(map) {
      this.ground = new Map(); this.lamps = new Map(); this.gems = new Set(); this.signs = new Map(); this.blocks = new Map(); this.said = []; this.taken = 0;
      map.forEach((row, y) => [...row].forEach((c, x) => {
        if (c === " ") return;
        const key = x + "," + y; this.ground.set(key, true);
        if (c === "o" || c === "O") this.lamps.set(key, c === "O"); else if (c === "*") this.gems.add(key); else if (/\d/.test(c)) this.signs.set(key, +c); else if (c === "#" || c === "T") this.blocks.set(key, c);
        const way = "^>v<".indexOf(c); if (way >= 0) Object.assign(this, { x, y, way });
      }));
      this.wide = Math.max(...map.map(r => r.length)); this.high = map.length; this.allGems = this.gems.size; this.allLamps = this.lamps.size;
    }
    get here() { return this.x + "," + this.y; }
    get ahead() { return (this.x + WAYS[this.way][0]) + "," + (this.y + WAYS[this.way][1]); }
    free(key) { return this.ground.has(key) && !this.blocks.has(key); }

    // What the running program may ask: does this command exist, and please do it.
    can(name) { return Object.hasOwn(CI.COMMANDS, name) ? CI.COMMANDS[name] : null; }
    list() { return Object.keys(CI.COMMANDS); }
    print(text) { this.said.push(text); }
    call(name, args, oops) {
      switch (name) {
        case "walk": if (!this.free(this.ahead)) oops(this.ground.has(this.ahead) ? "Bonk! Something is in the way." : "Splash! There is only water ahead."); [this.x, this.y] = this.ahead.split(",").map(Number); return;
        case "turn_left": this.way = (this.way + 3) % 4; return;
        case "turn_right": this.way = (this.way + 1) % 4; return;
        case "light": if (!this.lamps.has(this.here)) oops("There is no lamp here to light."); this.lamps.set(this.here, !this.lamps.get(this.here)); return this.lamps.get(this.here);
        case "grab": if (!this.gems.has(this.here)) oops("There is no gem here."); this.gems.delete(this.here); this.taken++; return;
        case "can_walk": return this.free(this.ahead);
        case "is_dark": return this.lamps.get(this.here) === false;
        case "gem_here": return this.gems.has(this.here);
        case "read_sign": if (!this.signs.has(this.here)) oops("There is no sign here to read."); return this.signs.get(this.here);
      }
    }

    // What is still missing, in words. Nothing missing means: won.
    problem(say) {
      const dark = [...this.lamps.values()].filter(on => !on).length;
      if (dark) return dark === 1 ? "One lamp is still dark." : `${dark} lamps are still dark.`;
      if (this.gems.size) return this.gems.size === 1 ? "One gem is still there." : `${this.gems.size} gems are still there.`;
      if (say) {
        for (let i = 0; i < say.length; i++) if (this.said[i] !== say[i]) return i >= this.said.length ? `Wick should also print: ${say[i]}` : `Line ${i + 1} should be "${say[i]}", but Wick printed "${this.said[i]}".`;
        if (this.said.length > say.length) return `Wick printed one line too many: "${this.said[say.length]}"`;
      }
      return null;
    }
  };

  // Plays a program on one map, as fast as possible. Used by the tests, and to try the other maps of a level.
  CI.play = (code, lang, level, n = 0, most = 5000) => {
    const world = new CI.World(level.maps[n]);
    try {
      let steps = 0;
      for (const s of CI.run(code, lang, world)) if (++steps > most) return { world, words: "This program never stops. Something in the loop must change, so that it can end.", line: s.line };
      return { world, words: world.problem(level.say?.[n]) };
    } catch (e) { if (!(e instanceof CI.Oops)) throw e; return { world, words: e.message, line: e.line, broken: true }; }
  };
})(globalThis.CI ??= {});
