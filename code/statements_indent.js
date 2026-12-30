// 🟢 HOW IT WORKS: reads whole lines of Python and GDScript. Both build blocks with a colon and spaces at the start of the lines.
// 🔴 DEBUG: "expected spaces" means: after a line with : the next lines must start further to the right.
"use strict";
(function (CI) {
  const P = CI.Parser.prototype;

  // Python and GDScript: everything until the end, or until the block ends.
  P.indentBlock = function (top) {
    const list = [];
    for (;;) {
      const raw = this.list[this.i];
      if (raw.k === "note") { list.push({ t: "note", v: raw.v, line: raw.line }); this.i++; continue; }
      if (raw.k === "nl") { this.i++; continue; }
      if (raw.k === "in") this.oops("This line starts too far to the right. Remove the spaces at its start.", this.list[this.i + 1]?.line || raw.line);
      if (raw.k === "end") return list;
      if (raw.k === "out") { if (top) { this.i++; continue; } this.i++; return list; }
      const s = this.indentLine();
      if (s) list.push(s);
      const t = this.list[this.i];
      if (!["nl", "out", "end", "note"].includes(t.k) && !["if", "while", "range", "each", "func"].includes(s?.t)) this.oops(t.v === "=" ? "There is one = too many." : `I don't understand "${t.v}" here. Does it belong on a new line?`, t.line);
    }
  };

  // The block after a colon. It may also stand in the same line: if x: move()
  P.colonBlock = function (what) {
    const line = this.before.line;
    if (!this.eat(":")) this.oops(`At the end of a line with "${what}" comes a colon :`, line);
    while (this.list[this.i].k === "note") this.i++;
    if (this.list[this.i].k !== "nl") { const s = this.indentLine(); return s ? [s] : []; }
    while (["nl", "note"].includes(this.list[this.i].k)) this.i++;
    if (this.list[this.i].k !== "in") this.oops(`After "${what}" the next line must start further to the right. Press the Tab key, or add 4 spaces.`, Math.max(line, 1));
    this.i++;
    return this.indentBlock(false);
  };

  // One statement of Python or GDScript.
  P.indentLine = function () {
    const t = this.now, line = t.line, gd = this.lang === "gdscript", w = t.k === "name" ? t.v : "";
    if (w === "if" || w === "elif" || w === "else") {
      if (w !== "if") this.oops(`"${w}" needs an "if" before it, and must start as far to the left as that "if".`, line);
      const tests = []; let other = null;
      this.next(); const c = this.condition(); tests.push([c, this.colonBlock("if")]);
      for (;;) {
        let k = this.i; while (["nl", "note"].includes(this.list[k].k)) k++;
        if (this.list[k].k !== "name" || !["elif", "else"].includes(this.list[k].v)) break;
        this.i = k;
        if (this.next().v === "elif") { const c2 = this.condition(); tests.push([c2, this.colonBlock("elif")]); }
        else { if (this.is("if")) this.oops(`In ${this.L.name} "else if" is one word: elif`); other = this.colonBlock("else"); break; }
      }
      return { t: "if", tests, other, line };
    }
    if (w === "while") { this.next(); const c = this.condition(); return { t: "while", test: c, body: this.colonBlock("while"), line }; }
    if (w === "for") {
      this.next(); const name = this.name("a name for the counter, such as i");
      this.need("in", `A loop goes like this: for ${name} in range(3):`);
      const v = this.value(), body = this.colonBlock("for");
      return this.loopOver(name, v, body, line);
    }
    if (w === "def" || w === "func" || w === "function") {
      if ((w === "def") === gd || w === "function") this.oops(`In ${this.L.name} a function starts with ${gd ? "func" : "def"}.`, line);
      this.next(); const name = this.name("the name of the function");
      if (!this.is("(")) this.oops(`After the name of a function come brackets: ${name}()`, line);
      const params = this.params(), ret = this.eat("->") ? this.next().v : null;
      return { t: "func", name, params, ret, body: this.colonBlock(w), line };
    }
    if (w === "return") { this.next(); const end = ["nl", "end", "out", "note"].includes(this.list[this.i].k); return { t: "return", value: end ? null : this.value(), line }; }
    if (w === "break" || w === "continue" || w === "pass") { this.next(); return { t: w, line }; }
    if (gd && w === "var" || gd && w === "const" || (gd && t.v === "@")) {
      if (t.v === "@") { this.next(); this.next(); if (this.is("(")) this.inside("(", ")"); if (!this.is("var")) this.oops("After @export or @onready comes var."); }
      this.next(); const name = this.name("the name of the variable"); let kind = null;
      if (this.eat(":")) kind = this.next().v; let value = null;
      if (this.eat(":=") || this.eat("=")) value = this.value();
      return { t: "let", name, kind, value, line };
    }
    if (gd && (w === "extends" || w === "class_name")) { this.next(); return { t: "extends", v: this.next().v, line }; }
    if (gd && w === "signal") { this.next(); const name = this.name(); if (this.is("(")) this.params(); return { t: "signal", name, line }; }
    if (!gd && (w === "import" || w === "from")) { while (!["nl", "end"].includes(this.list[this.i].k)) this.i++; return { t: "pass", line }; }
    if (!gd && w === "var" || w === "let") this.oops(`${this.L.name} needs no "${w}". Only write: name = value`, line);
    if (this.L.words.includes(w) && !["True", "False", "true", "false", "not", "None", "null", "self", "await"].includes(w)) this.oops(`This game can't do "${w}" yet.`, line);
    if (w === "print" && this.peek().k === "text") this.oops('print needs brackets: print("Hello")', line);
    return this.plain();
  };

  // What comes after if and while. A single = is the most common mistake here.
  P.condition = function () {
    const v = this.value();
    if (this.is("=")) this.oops("To ask if two things are the same, use two: ==");
    return v;
  };

  // The names in the brackets of a function, with or without a type.
  P.params = function () {
    const list = []; this.need("(");
    while (!this.is(")")) {
      const name = this.name("a name"); let kind = null, start = null;
      if (this.eat(":")) { kind = this.next().v; if (this.is("[")) this.inside("[", "]"); }
      if (this.eat("=")) start = this.value();
      list.push({ name, kind, start });
      if (!this.eat(",") && !this.is(")")) this.oops("Between two names comes a comma, or here is a ) missing.");
    }
    this.next(); return list;
  };

  // for x in ... : counting with range(), or one after the other from a list.
  P.loopOver = function (name, v, body, line) {
    if (v.t === "call" && v.name === "range") {
      const a = v.args; if (!a.length || a.length > 3) this.oops("range needs 1, 2 or 3 numbers: range(5) or range(1, 6)", line);
      return { t: "range", name, from: a.length > 1 ? a[0] : { t: "num", v: 0, line }, to: a.length > 1 ? a[1] : a[0], step: a[2] || null, body, line };
    }
    if (this.lang === "gdscript" && ["num"].includes(v.t)) return { t: "range", name, from: { t: "num", v: 0, line }, to: v, step: null, body, line };
    return { t: "each", name, list: v, body, line };
  };
})(globalThis.CI ??= {});
