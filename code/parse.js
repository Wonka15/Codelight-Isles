// 🟢 HOW IT WORKS: the second step. Turns tokens into a tree that says what the code means. All six languages end up as the same kind of tree.
// That is why the game can run them all in the same way, and show the same program in another language.
//   if x > 3: move()   becomes   { t: "if", tests: [[ x > 3, [move()] ]] }
// Statements are read in statements_*.js, everything with a value is read here.
// 🟣 BEGINNER TIP: the friendly messages about mistakes are in here and in the statements files. Search for "oops(".
// 🔴 DEBUG: CI.parse(code, "python") in the browser console shows the tree.
"use strict";
(function (CI) {
  const POWER = { or: 1, and: 2, "==": 4, "!=": 4, "<": 4, ">": 4, "<=": 4, ">=": 4, in: 4, "..": 5, "+": 6, "-": 6, "*": 7, "/": 7, "//": 7, "%": 7, as: 9, "**": 10 };

  CI.Parser = class {
    // Gets the tokens ready. Notes are kept apart, so they don't disturb.
    constructor(code, lang) {
      this.lang = lang; this.L = CI.languages[lang]; this.code = code;
      this.list = CI.tokens(code, lang).filter(t => t.k !== "note" || t.own); this.i = 0;
      this.newlines = this.L.blocks === "indent" || lang === "swift";   // In these languages the end of a line means something.
    }
    // Jumps over things that mean nothing here: notes inside of brackets, and empty lines.
    skip() { while (this.list[this.i].k === "note" || (this.list[this.i].k === "nl" && !this.newlines)) this.i++; return this.list[this.i]; }
    get now() { return this.skip(); }
    get before() { let k = this.i - 1; while (k > 0 && ["nl", "note", "in", "out"].includes(this.list[k].k)) k--; return this.list[Math.max(k, 0)]; }
    peek(n = 1) { let k = this.i; for (; n > 0; n--) { k++; while (this.list[k] && (this.list[k].k === "note" || (this.list[k].k === "nl" && !this.newlines))) k++; } return this.list[k] || this.list[this.list.length - 1]; }
    next() { const t = this.now; this.i++; return t; }
    is(v, k = null) { const t = this.now; return t.v === v && (k ? t.k === k : t.k === "sign" || t.k === "name"); }
    eat(v) { if (this.is(v)) { this.i++; return true; } return false; }
    oops(words, line = this.now.line) { throw new CI.Oops(words, line); }
    // This sign must come now. If not, says so in plain words.
    need(v, words) { if (!this.eat(v)) this.oops(words || `I expected ${v} here${this.now.k === "nl" || this.now.k === "end" ? ", at the end of the line" : `, but found ${this.now.v}`}.`, this.now.k === "nl" || this.now.k === "end" ? this.before.line : this.now.line); }
    // A name must come now, for example after "def".
    name(what = "a name") { const t = this.now; if (t.k !== "name") this.oops(`Here should be ${what}.`); if (this.L.words.includes(t.v)) this.oops(`"${t.v}" is a word of ${this.L.name}. Choose another name.`); this.i++; return t.v; }

    // Which operator is it, in the words of the tree? For example && becomes "and".
    operator() {
      const t = this.now, v = t.v, L = this.lang;
      if (t.k === "name") {
        if ((v === "and" || v === "or") && this.L.blocks !== "brace") return v;
        if (v === "is" && L === "python") return "==";
        if (v === "in" && L === "python" && !this.noIn) return "in";
        if (v === "as" && L === "rust") return "as";
        if ((v === "and" || v === "or") && this.L.blocks === "brace") this.oops(`${this.L.name} writes ${v === "and" ? "&&" : "||"} instead of ${v}.`);
        return null;
      }
      if (t.k !== "sign") return null;
      if (v === "&&" || v === "||") { if (L === "python" || L === "lua") this.oops(`${this.L.name} writes ${v === "&&" ? "and" : "or"} instead of ${v}`); return v === "&&" ? "and" : "or"; }
      if (v === "~=") return L === "lua" ? "!=" : this.oops(`"Not the same" is written != in ${this.L.name}.`);
      if (v === "!=" && L === "lua") this.oops(`"Not the same" is written ~= in Lua.`);
      if (v === ".." && L !== "lua") return null;
      if (v === "//" && !["python", "lua"].includes(L)) return null;
      if (v === "**" && L !== "python") return null;
      return POWER[v] ? v : null;
    }

    // Reads something with a value: 3 + 4 * x. `least` is how strong an operator must be to go on.
    value(least = 0) {
      let left = this.front();
      for (;;) {
        const op = this.operator(), power = POWER[op];
        if (!op || power <= least) return left;
        const line = this.next().line;
        if (op === "as") { left = { t: "cast", to: this.next().v, a: left, line }; continue; }
        if (this.is("not") && op === "==") { this.next(); left = { t: "two", op: "!=", a: left, b: this.value(power), line }; continue; }
        const right = this.value(op === ".." || op === "**" ? power - 1 : power);
        left = { t: "two", op, a: left, b: right, line };
      }
    }

    // Things that stand in front of a value: not, minus.
    front() {
      const t = this.now;
      if (t.v === "not" && t.k === "name" && this.L.blocks !== "brace") { this.next(); return { t: "one", op: "not", a: this.value(this.lang === "lua" ? 8 : 3), line: t.line }; }
      if (t.v === "!" && t.k === "sign") { if (["python", "lua"].includes(this.lang)) this.oops(`${this.L.name} writes not instead of !`); this.next(); return { t: "one", op: "not", a: this.front(), line: t.line }; }
      if (t.v === "-" && t.k === "sign") { this.next(); return { t: "one", op: "-", a: this.value(8), line: t.line }; }
      if (t.v === "#" && this.lang === "lua") { this.next(); return { t: "call", name: "len", args: [this.front()], line: t.line }; }
      if ((t.v === "&" || t.v === "*") && this.lang === "rust") { this.next(); this.eat("mut"); return this.front(); }   // Borrowing: means nothing for our small programs.
      return this.after(this.first());
    }

    // Things that come after a value: brackets for calling, [ ] for lists, a dot.
    after(v) {
      for (;;) {
        const t = this.now, line = t.line;
        if (t.v === "(" && t.k === "sign" && (v.t === "name" || v.t === "dot")) { const args = this.inside("(", ")"); v = v.t === "name" ? { t: "call", name: v.name, args, line } : { t: "method", of: v.of, name: v.name, args, line }; }
        else if (t.v === "[" && t.k === "sign") { this.next(); const at = this.value(); this.need("]"); v = { t: "at", of: v, at, line }; }
        else if ((t.v === "." || (t.v === ":" && this.lang === "lua" && this.peek().k === "name" && this.peek(2).v === "(")) && t.k === "sign") { this.next(); const n = this.next(); if (n.k !== "name") this.oops("After a dot comes a name."); v = { t: "dot", of: v, name: n.v, line }; }
        else if (t.v === "::" && this.lang === "rust") { this.next(); const n = this.next().v; if (v.name === "String" && n === "from") { v = this.inside("(", ")")[0]; } else if (v.name === "String" && n === "new") { this.inside("(", ")"); v = { t: "text", v: "", line }; } else if (v.name === "Vec" && n === "new") { this.inside("(", ")"); v = { t: "list", of: [], line }; } else this.oops(`I don't know ${v.name}::${n} in this game.`); }
        else return v;
      }
    }

    // The values between two brackets, with commas.
    inside(open, close) {
      const list = [], start = this.now.line, was = this.newlines, noIn = this.noIn;
      this.need(open); this.newlines = false; this.noIn = false;
      while (!this.is(close)) {
        if (this.now.k === "end" || (this.now.k === "sign" && ";{".includes(this.now.v) && open === "(")) this.oops(`The bracket ${open} is never closed. Put a ${close} there.`, start);
        if (this.now.k === "name" && this.peek().v === ":" && this.lang === "swift") { this.next(); this.next(); }   // Swift may give the values names: walk(steps: 3)
        list.push(this.value());
        if (!this.eat(",") && !this.is(close)) this.oops(this.now.line !== start || this.now.k === "end" ? `The bracket ${open} is never closed. Put a ${close} there.` : `Between two values comes a comma, or here is a ${close} missing.`, start);
      }
      this.newlines = was; this.noIn = noIn; this.i++;
      return list;
    }

    // The smallest things: a number, a text, a name, a list, or something in brackets.
    first() {
      const t = this.next(), line = t.line, L = this.lang;
      if (t.k === "num") return { t: "num", v: t.v, real: t.real, line };
      if (t.k === "text") return t.fill ? this.filled(t) : { t: "text", v: t.v, line };
      if (t.k === "sign") {
        if (t.v === "(") { this.i--; const v = this.inside("(", ")"); if (v.length !== 1) this.oops("Here should be one value in brackets.", line); return { t: "group", a: v[0], line }; }
        if (t.v === "[" && ["python", "gdscript", "swift"].includes(L)) { this.i--; return { t: "list", of: this.inside("[", "]"), line }; }
        if (t.v === "{" && ["lua", "processing"].includes(L)) { this.i--; return { t: "list", of: this.inside("{", "}"), line }; }
        if (t.v === "=") this.oops("There is one = too many, or something is missing before it.", line);
      }
      if (t.k === "name") {
        if (t.v === this.L.yes || t.v === this.L.no) return { t: "bool", v: t.v === this.L.yes, line };
        if (/^(true|false)$/i.test(t.v)) this.oops(`${this.L.name} writes ${/true/i.test(t.v) ? this.L.yes : this.L.no}, with ${this.lang === "python" ? "a big" : "a small"} first letter.`, line);
        if (t.v === this.L.nothing) return { t: "nothing", line };
        if (L === "rust" && this.is("!") && ["println", "print", "format", "vec"].includes(t.v)) return this.macro(t);
        if (L === "rust" && ["println", "print"].includes(t.v) && this.is("(")) this.oops("In Rust it is println! with an exclamation mark.", line);
        if (this.L.words.includes(t.v)) this.oops(`The word "${t.v}" can't stand here.`, line);
        return { t: "name", name: t.v, line };
      }
      const last = this.list[Math.max(this.i - 2, 0)];
      if (t.k === "nl" || t.k === "end" || t.k === "out" || t.k === "in") throw new CI.Oops(`Something is missing after ${last?.v === "\n" ? "this line" : last?.v || "this"}.`, last?.line || line);
      this.oops(`I don't understand ${t.v} here.`, line);
    }

    // A text with values inside: f"Hi {name}" or "Hi \\(name)".
    filled(t) {
      const parts = [], cut = t.v.includes("\u0001") ? /\u0001([^\u0002]*)\u0002/ : /\{([^{}]*)\}/;
      let rest = t.v, m;
      while ((m = cut.exec(rest))) { if (m.index) parts.push({ t: "text", v: rest.slice(0, m.index), line: t.line }); const p = new CI.Parser(m[1], this.lang); parts.push(p.value()); rest = rest.slice(m.index + m[0].length); }
      if (rest) parts.push({ t: "text", v: rest, line: t.line });
      return { t: "fill", parts, line: t.line };
    }

    // Rust's println!, format! and vec!
    macro(t) {
      this.next();
      if (t.v === "vec") return { t: "list", of: this.inside("[", "]"), line: t.line };
      const args = this.inside("(", ")"), first = args[0];
      if (first && first.t !== "text") this.oops(`${t.v}! starts with a text: ${t.v}!("{}", value)`, t.line);
      let v = { t: "text", v: "", line: t.line };
      if (first) {
        const parts = []; let rest = first.v, n = 1, m;
        while ((m = /\{([a-z_]\w*)?(?::[^}]*)?\}/.exec(rest))) { if (m.index) parts.push({ t: "text", v: rest.slice(0, m.index), line: t.line }); if (!m[1] && n >= args.length) this.oops("There are more {} than values.", t.line); parts.push(m[1] ? { t: "name", name: m[1], line: t.line } : args[n++]); rest = rest.slice(m.index + m[0].length); }
        if (n < args.length) this.oops("There is a value without {} in the text.", t.line);
        if (rest) parts.push({ t: "text", v: rest, line: t.line });
        v = parts.length === 1 && parts[0].t === "text" ? parts[0] : { t: "fill", parts, line: t.line };
      }
      return t.v === "format" ? v : { t: "call", name: "print", args: [v], line: t.line };
    }

    // x = 3, x += 1, or only a value. Used by all languages.
    plain() {
      const start = this.now, target = this.value(), t = this.now;
      if (t.k === "sign" && ["=", "+=", "-=", "*=", "/=", "%=", "//="].includes(t.v)) {
        if (!["name", "at", "dot"].includes(target.t)) this.oops("Left of = must be a name.", start.line);
        if (t.v !== "=" && this.lang === "lua") this.oops(`Lua has no ${t.v}. Write it long: x = x ${t.v[0]} 1`);
        this.next();
        return { t: "set", target, op: t.v === "=" ? null : t.v.slice(0, -1), value: this.value(), line: start.line };
      }
      if (t.k === "sign" && (t.v === "++" || t.v === "--")) { if (this.lang !== "processing") this.oops(`${this.L.name} has no ${t.v}. Write: ${start.v} += 1`); this.next(); return { t: "set", target, op: t.v[0], value: { t: "num", v: 1, line: t.line }, line: start.line }; }
      if (target.t === "two" && target.op === "==" && this.lang !== "rust") this.oops("Two == ask if things are the same. To put a value into a name, use one =", start.line);
      if (!["call", "method"].includes(target.t)) {
        if (target.t === "name" && t.k !== "nl" && t.k !== "end" && t.v !== "}") this.oops(`I don't understand "${start.v} ${t.v}". Is there a bracket or a sign missing?`, start.line);
        if (target.t === "name") this.oops(`"${start.v}" alone does nothing. To call it, add brackets: ${start.v}()`, start.line);
        if (this.lang !== "rust") this.oops("This line has a value, but does nothing with it.", start.line);
      }
      return { t: "do", value: target, line: start.line };
    }
  };

  // Code in, tree out.
  CI.parse = (code, lang) => new CI.Parser(code, lang).program();
})(globalThis.CI ??= {});
