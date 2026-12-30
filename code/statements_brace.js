// 🟢 HOW IT WORKS: reads whole lines of Processing, Rust and Swift, which build blocks with { and }, and of Lua, which ends blocks with the word "end".
// 🔴 DEBUG: a message about a missing ; points at the line where the ; should be, not at the next one.
"use strict";
(function (CI) {
  const P = CI.Parser.prototype, TYPES = ["int", "float", "String", "boolean", "void", "double", "char", "color"];

  // Chooses the right way to read, and reads the whole program.
  P.program = function () {
    if (this.L.blocks === "indent") return { t: "program", lang: this.lang, body: this.indentBlock(true) };
    const body = this.many(() => this.now.k === "end" && true);
    return { t: "program", lang: this.lang, body };
  };

  // Many statements, until `stop` says so.
  P.many = function (stop) {
    const list = [];
    for (;;) {
      const raw = this.list[this.i];
      if (raw.k === "note") { list.push({ t: "note", v: raw.v, line: raw.line }); this.i++; continue; }
      if (raw.k === "nl" || (raw.k === "sign" && raw.v === ";")) { this.i++; continue; }
      if (stop()) return list;
      if (raw.k === "end") return list;
      list.push(this.lang === "lua" ? this.luaLine() : this.braceLine());
    }
  };

  // A block between { and }.
  P.braces = function (what) {
    while (this.list[this.i].k === "nl" || this.list[this.i].k === "note") this.i++;
    const start = this.before.line;
    if (!this.eat("{")) this.oops(`After "${what}" comes a block in curly brackets: { ... }`, start);
    const body = this.many(() => this.list[this.i].v === "}" && this.list[this.i].k === "sign");
    if (!this.is("}")) this.oops(`The { of this "${what}" is never closed. There is a } missing.`, start);
    this.i++; return body;
  };

  // The end of a statement. Processing and Rust want a ; there.
  P.stop = function (s) {
    const t = this.list[this.i];
    if (this.eat(";")) { s.semi = true; return s; }
    if (this.L.semi) {
      if (this.lang === "rust" && this.is("}") && s.t === "do") return s;   // In Rust the last value without ; is given back.
      this.oops(`There is a ; missing at the end of this line.`, this.before.line);
    }
    if (!["nl", "end", "note"].includes(t.k) && t.v !== "}") this.oops(`I don't understand "${t.v}" here. Does it belong on a new line?`, t.line);
    return s;
  };

  // One statement of Processing, Rust or Swift.
  P.braceLine = function () {
    const t = this.now, line = t.line, w = t.k === "name" ? t.v : "", L = this.lang, java = L === "processing";
    if (w === "if") {
      const tests = []; let other = null;
      do { this.next(); const c = this.test("if"); tests.push([c, this.braces("if")]); while (this.list[this.i].k === "nl") this.i++; } while (this.is("else") && this.peek().v === "if" && this.next());
      if (this.eat("else")) other = this.braces("else");
      return { t: "if", tests, other, line };
    }
    if (w === "while") { this.next(); const c = this.test("while"); return { t: "while", test: c, body: this.braces("while"), line }; }
    if (w === "loop" && L === "rust") { this.next(); return { t: "while", test: { t: "bool", v: true, line }, body: this.braces("loop"), line }; }
    if (w === "for") return this.braceFor(line);
    if ((w === "fn" && L === "rust") || (w === "func" && L === "swift")) {
      this.next(); const name = this.name("the name of the function"), params = this.typedParams(), ret = this.eat("->") ? this.kind() : null, body = this.braces(w);
      const last = body[body.length - 1];
      if (ret && last?.t === "do" && !last.semi) body[body.length - 1] = { t: "return", value: last.value, line: last.line };
      return { t: "func", name, params, ret, body, line };
    }
    if (["fn", "func", "def", "function"].includes(w) && (this.peek().k === "name")) this.oops(`In ${this.L.name} a function starts with ${java ? "its type, for example void" : L === "rust" ? "fn" : "func"}.`, line);
    if (java && (TYPES.includes(w) || w === "ArrayList")) return this.javaLine(line);
    if ((w === "let" && L !== "processing") || (w === "var" && L === "swift")) {
      this.next(); const change = L === "rust" ? this.eat("mut") : w === "var", name = this.name("the name of the variable"), kind = this.eat(":") ? this.kind() : null;
      return this.stop({ t: "let", name, kind, fixed: !change, value: this.eat("=") ? this.value() : null, line });
    }
    if (["var", "let", "const"].includes(w)) this.oops(java ? "In Processing a new variable starts with its type: int x = 3;" : "In Rust a new variable starts with let: let x = 3;", line);
    if (w === "return") { this.next(); return this.stop({ t: "return", value: this.is(";") || this.is("}") || this.now.k === "nl" ? null : this.value(), line }); }
    if (w === "break" || w === "continue") { this.next(); return this.stop({ t: w, line }); }
    if (w === "else") this.oops('"else" needs an "if" with its block before it.', line);
    if (t.v === "}") this.oops("There is one } too many.", line);
    if (t.v === "{") this.oops("A { can only come after if, for, while or a function.", line);
    if (this.L.words.includes(w) && ![this.L.yes, this.L.no].includes(w)) this.oops(`This game can't do "${w}" yet.`, line);
    return this.stop(this.plain());
  };

  // The question after if and while. Processing needs brackets around it.
  P.test = function (what) {
    if (this.lang === "processing" && !this.is("(")) this.oops(`In Processing the question stands in brackets: ${what} (x > 3) {`);
    const v = this.value();
    if (this.is("=")) this.oops("To ask if two things are the same, use two: ==");
    return v.t === "group" ? v.a : v;
  };

  // Processing: int x = 3;  or  void walk(int steps) { ... }
  P.javaLine = function (line) {
    const kind = this.kind(), name = this.name("a name");
    if (this.is("(")) {
      const params = []; this.next();
      while (!this.is(")")) { const k = this.kind(); params.push({ name: this.name("a name"), kind: k }); if (!this.eat(",") && !this.is(")")) this.oops("Between two names comes a comma, or here is a ) missing."); }
      this.next(); return { t: "func", name, params, ret: kind === "void" ? null : kind, body: this.braces("function"), line };
    }
    return this.stop({ t: "let", name, kind, value: this.eat("=") ? this.value() : null, line });
  };

  // The name of a type, for example int, Vec<i32>, [String] or &str.
  P.kind = function () {
    if (this.eat("&")) return this.kind();
    if (this.eat("[")) { const k = this.kind(); this.need("]"); return k + "[]"; }
    let k = this.next().v;
    if (this.eat("<")) { k = this.kind() + "[]"; this.need(">"); }
    if (this.is("[") && this.peek().v === "]") { this.next(); this.next(); k += "[]"; }
    return k;
  };

  // The names in the brackets of a Rust or Swift function. They need a type.
  P.typedParams = function () {
    const list = []; if (!this.is("(")) this.oops("After the name of a function come brackets: ()"); this.next();
    while (!this.is(")")) {
      if (this.lang === "swift" && this.peek().k === "name") this.next();   // Swift: the name outside, often _
      this.eat("mut"); const name = this.name("a name");
      if (!this.eat(":")) this.oops(`${this.L.name} wants to know the type: ${name}: ${this.lang === "rust" ? "i32" : "Int"}`);
      list.push({ name, kind: this.kind() });
      if (!this.eat(",") && !this.is(")")) this.oops("Between two names comes a comma, or here is a ) missing.");
    }
    this.next(); return list;
  };

  // The loops of the three languages.
  P.braceFor = function (line) {
    this.next();
    if (this.lang === "processing") {
      if (!this.eat("(")) this.oops("In Processing a loop goes like this: for (int i = 0; i < 3; i++) {");
      const kind = this.kind(), name = this.name("a name for the counter, such as i");
      if (this.eat(":")) { const list = this.value(); this.need(")"); return { t: "each", name, kind, list, body: this.braces("for"), line }; }
      this.need("="); const from = this.value(); this.need(";", "Between the three parts of a for loop comes a ;");
      const test = this.value(); this.need(";", "Between the three parts of a for loop comes a ;"); const step = this.plain(); this.need(")");
      return { t: "count", name, from, test, step, body: this.braces("for"), line };
    }
    if (this.lang === "rust") this.eat("&");
    const name = this.name("a name for the counter, such as i"); this.need("in", `A loop goes like this: for ${name} in 0..${this.lang === "swift" ? "<" : ""}3 {`);
    const from = this.value(), dots = this.now.v;
    if (["..", "..=", "...", "..<"].includes(dots) && this.now.k === "sign") {
      if ((this.lang === "rust") !== (dots === ".." || dots === "..=")) this.oops(this.lang === "rust" ? "Rust counts like this: 0..3 or 1..=3" : "Swift counts like this: 0..<3 or 1...3");
      this.next(); const to = this.value();
      return { t: "range", name, from: from.t === "group" ? from.a : from, to, last: dots === "..=" || dots === "...", step: null, body: this.braces("for"), line };
    }
    return { t: "each", name, list: from.t === "method" && from.name === "iter" ? from.of : from, body: this.braces("for"), line };
  };

  // Lua: everything until "end" (or another word).
  P.luaBlock = function (what, words = ["end"]) {
    const start = this.before.line, body = this.many(() => this.list[this.i].k === "name" && words.includes(this.list[this.i].v));
    if (this.now.k === "end") this.oops(`This "${what}" needs the word "end" after its last line.`, start);
    return body;
  };

  // One statement of Lua.
  P.luaLine = function () {
    const t = this.now, line = t.line, w = t.k === "name" ? t.v : "";
    if (w === "if") {
      const tests = []; let other = null;
      do { this.next(); const c = this.condition(); if (!this.eat("then")) this.oops('After the question comes the word "then".', line); tests.push([c, this.luaBlock("if", ["end", "else", "elseif"])]); } while (this.is("elseif"));
      if (this.eat("else")) { if (this.is("if") && this.list[this.i - 1].line === this.now.line) this.oops('In Lua "else if" is one word: elseif'); other = this.luaBlock("else"); }
      this.next(); return { t: "if", tests, other, line };
    }
    if (w === "while") { this.next(); const c = this.condition(); if (!this.eat("do")) this.oops('After the question comes the word "do".', line); const body = this.luaBlock("while"); this.next(); return { t: "while", test: c, body, line }; }
    if (w === "for") {
      this.next(); let name = this.name("a name for the counter, such as i"), s;
      if (this.eat(",")) name = this.name("a name");
      if (this.eat("=")) { const from = this.value(); this.need(","); const to = this.value(), step = this.eat(",") ? this.value() : null; s = { t: "range", name, from, to, last: true, step, line }; }
      else { this.need("in", `A loop goes like this: for ${name} = 1, 3 do`); const v = this.value(); if (v.t !== "call" || v.name !== "ipairs") this.oops("To go through a list, Lua needs ipairs: for _, x in ipairs(list) do", line); s = { t: "each", name, list: v.args[0], line }; }
      if (!this.eat("do")) this.oops('After the loop comes the word "do".', line);
      s.body = this.luaBlock("for"); this.next(); return s;
    }
    if (w === "function" || (w === "local" && this.peek().v === "function")) { if (w === "local") this.next(); this.next(); const name = this.name("the name of the function"); if (!this.is("(")) this.oops(`After the name of a function come brackets: ${name}()`, line); const params = this.params(), body = this.luaBlock("function"); this.next(); return { t: "func", name, params, ret: null, body, line }; }
    if (w === "local") { this.next(); const name = this.name("the name of the variable"); return { t: "let", name, value: this.eat("=") ? this.value() : null, line }; }
    if (w === "return") { this.next(); const stop = this.now.k === "end" || ["end", "else", "elseif"].includes(this.now.v); return { t: "return", value: stop ? null : this.value(), line }; }
    if (w === "break") { this.next(); return { t: "break", line }; }
    if (["end", "else", "elseif", "then", "do"].includes(w)) this.oops(w === "end" ? 'There is one "end" too many.' : `The word "${w}" can't stand here.`, line);
    if (["repeat", "goto"].includes(w)) this.oops(`This game can't do "${w}" yet.`, line);
    if (["var", "def", "func"].includes(w)) this.oops(w === "var" ? "In Lua a new variable starts with local." : "In Lua a function starts with function.", line);
    return this.plain();
  };
})(globalThis.CI ??= {});
