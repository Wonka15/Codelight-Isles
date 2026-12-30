// 🟢 HOW IT WORKS: runs a program step by step. It stops at every line and says where it is, so the game can show it: the line lights up, the robot moves.
//   for (const step of CI.run(code, "python", host)) { ... }    step = { line, names } or { act: "walk", line }
// `host` is the world: host.can("walk") says if a command exists, host.call("walk", values) does it.
// 🟣 BEGINNER TIP: the functions that are built into the languages (len, str, append ...) are at the end, in BUILT_IN and METHODS.
// 🔴 DEBUG: whole numbers are normal numbers here. Numbers with a dot are packed in Real, because Python shows 3.0 and not 3.
"use strict";
(function (CI) {
  class Real { constructor(v) { this.v = v; } }
  class Stop { constructor(kind, value) { this.kind = kind; this.value = value; } }
  CI.Real = Real;
  // Something from an engine with parts of its own, such as position in Godot.
  CI.Thing = class { constructor(kind, parts) { this.kind = kind; this.parts = parts; } };
  const isNumber = v => typeof v === "number" || v instanceof Real, plain = v => v instanceof Real ? v.v : v;
  CI.plain = plain;
  CI.kindOf = v => v === null || v === undefined ? "nothing" : typeof v === "string" ? "a text" : typeof v === "boolean" ? "a yes or no" : v instanceof Real ? "a number with a dot" : typeof v === "number" ? "a whole number" : Array.isArray(v) ? "a list" : v instanceof CI.Thing ? v.kind : "a function";

  // How a value looks when it is printed. Every language does this a little differently.
  CI.show = (v, lang, inside = false) => {
    const L = CI.languages[lang];
    if (v === null || v === undefined) return lang === "gdscript" ? "<null>" : L.nothing;
    if (typeof v === "boolean") return v ? L.yes : L.no;
    if (typeof v === "string") return inside ? (lang === "python" ? `'${v}'` : `"${v}"`) : v;
    if (typeof v === "number") return String(v);
    if (v instanceof Real) { const t = String(+v.v.toPrecision(lang === "processing" || lang === "rust" ? 9 : 14)); return /[.eNI]/.test(t) || lang === "rust" ? t : t + ".0"; }
    if (Array.isArray(v)) return "[" + v.map(x => CI.show(x, lang, true)).join(", ") + "]";
    if (v instanceof CI.Thing) return v.kind === "Vector2" ? `(${CI.show(v.parts.x, lang)}, ${CI.show(v.parts.y, lang)})` : v.kind;
    return "a function";
  };

  // How different two words are. For "Did you mean ...?"
  const apart = (a, b) => { let row = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const next = [i]; for (let k = 1; k <= b.length; k++) next[k] = Math.min(next[k - 1] + 1, row[k] + 1, row[k - 1] + (a[i - 1] === b[k - 1] ? 0 : 1)); row = next; } return row[b.length]; };
  CI.closest = (word, list) => { const best = list.map(w => [apart(word.toLowerCase(), w.toLowerCase()), w]).sort((a, b) => a[0] - b[0])[0]; return best && best[0] <= Math.max(1, Math.floor(word.length / 3)) ? best[1] : null; };

  CI.Runner = class {
    constructor(tree, lang, host) { this.tree = tree; this.lang = lang; this.L = CI.languages[lang]; this.host = host; this.functions = new Map(); this.deep = 0; this.all = { names: new Map(), up: null }; }
    oops(words, line) { throw new CI.Oops(words, line); }

    // Starts the program where the language starts: at the top, or in main, setup or _ready.
    *run() {
      const body = this.tree.body, start = { gdscript: "_ready", rust: "main", processing: "setup" }[this.lang];
      for (const s of body) if (s.t === "func") { if (this.functions.has(s.name)) this.oops(`There are two functions with the name ${s.name}.`, s.line); this.functions.set(s.name, s); }
      if (!start || (this.lang === "processing" && !this.functions.size)) { yield* this.block(body.filter(s => s.t !== "func"), this.all, true); return; }
      for (const s of body) {
        if (["func", "note", "extends", "signal", "pass"].includes(s.t)) continue;
        if (s.t !== "let") this.oops({ gdscript: "In Godot, code stands inside of a function, for example func _ready():", rust: "In Rust, code stands inside of fn main() { ... }", processing: "When there are functions, all other code belongs into void setup() { ... }" }[this.lang], s.line);
        yield* this.one(s, this.all);
      }
      if (!this.functions.has(start)) { if (this.host.later) return; this.oops({ gdscript: "Godot starts at func _ready(): and there is none.", rust: "Rust starts at fn main() and there is none.", processing: "Processing starts at void setup() and there is none." }[this.lang], 1); }
      yield* this.callOwn(this.functions.get(start), [], start);
    }

    // The names that exist here, for the backpack on the screen.
    names(at) { const list = {}; for (let e = at; e; e = e.up) for (const [k, v] of e.names) if (!(k in list)) list[k] = v.value; return list; }
    find(at, name) { for (let e = at; e; e = e.up) if (e.names.has(name)) return e.names.get(name); return null; }

    // Runs many statements. Most languages forget the names of a block when it ends. Python and Lua's globals don't.
    *block(list, at, same = false) {
      const here = same || this.lang === "python" ? at : { names: new Map(), up: at };
      for (const s of list) { const r = yield* this.one(s, here); if (r) return r; }
      return null;
    }

    // A question must be answered with yes or no.
    *yes(e, at) {
      const v = yield* this.value(e, at);
      if (typeof v === "boolean") return v;
      if (["processing", "rust", "swift"].includes(this.lang)) this.oops(`This question gives ${CI.kindOf(v)}, but ${this.L.name} wants ${this.L.yes} or ${this.L.no}.`, e.line);
      if (typeof v === "function") this.oops("To ask a function, add brackets: ()", e.line);
      if (this.lang === "lua") return v !== null;
      return !(v === null || v === "" || plain(v) === 0 || (Array.isArray(v) && !v.length));
    }

    // Runs one statement. Gives back a Stop when it was return, break or continue.
    *one(s, at) {
      if (["note", "pass", "extends", "signal", "func"].includes(s.t)) { if (s.t === "func") this.functions.set(s.name, s); return null; }
      yield { line: s.line, names: this.names(at) };
      switch (s.t) {
        case "do": yield* this.value(s.value, at, true); return null;
        case "let": {
          if (at.names.has(s.name) && ["swift", "processing", "gdscript"].includes(this.lang)) this.oops(`The name ${s.name} already exists. To change it, write only ${s.name} = ...`, s.line);
          let v = s.value ? yield* this.value(s.value, at) : this.empty(s.kind);
          v = this.fit(v, s.kind, s.name, s.line); at.names.set(s.name, { value: v, fixed: s.fixed, kind: s.kind }); return null;
        }
        case "set": yield* this.set(s, at); return null;
        case "if":
          for (const [test, body] of s.tests) if (yield* this.yes(test, at)) return yield* this.block(body, at);
          return s.other ? yield* this.block(s.other, at) : null;
        case "while":
          while (yield* this.yes(s.test, at)) { const r = yield* this.block(s.body, at); if (r?.kind === "break") break; if (r?.kind === "return") return r; yield { line: s.line, names: this.names(at), again: true }; }
          return null;
        case "range": case "each": case "count": return yield* this.loop(s, at);
        case "return": return new Stop("return", s.value ? yield* this.value(s.value, at) : null);
        case "break": case "continue": return new Stop(s.t);
      }
      this.oops("I can't do this yet.", s.line);
    }

    // All kinds of for loops.
    *loop(s, at) {
      const here = this.lang === "python" ? at : { names: new Map(), up: at };
      const turn = function* (v) { here.names.set(s.name, { value: v }); return yield* this.block(s.body, here); }.bind(this);
      if (s.t === "count") {   // Processing: for (int i = 0; i < 3; i++)
        here.names.set(s.name, { value: yield* this.value(s.from, at) });
        while (yield* this.yes(s.test, here)) { const r = yield* this.block(s.body, here); if (r?.kind === "break") break; if (r?.kind === "return") return r; yield* this.set(s.step, here); yield { line: s.line, names: this.names(here), again: true }; }
        return null;
      }
      let list;
      if (s.t === "each") {
        list = yield* this.value(s.list, at);
        if (typeof list === "string") list = [...list];
        if (typeof list === "number" && this.lang === "gdscript") list = Array.from({ length: Math.max(0, list) }, (_, i) => i);
        if (!Array.isArray(list)) this.oops(`A for loop goes through a list, but this is ${CI.kindOf(list)}.${this.lang === "python" && isNumber(list) ? " To count, use range( )." : ""}`, s.line);
      } else {
        const from = yield* this.value(s.from, at), to = yield* this.value(s.to, at), step = s.step ? yield* this.value(s.step, at) : 1;
        for (const n of [from, to, step]) if (typeof n !== "number") this.oops(`To count I need whole numbers, but this is ${CI.kindOf(n)}.`, s.line);
        if (!step) this.oops("Counting in steps of 0 never ends.", s.line);
        list = function* () { for (let i = from; step > 0 ? (s.last ? i <= to : i < to) : (s.last ? i >= to : i > to); i += step) yield i; }();
      }
      let first = true;
      for (const v of list) {
        if (!first) yield { line: s.line, names: this.names(here), again: true };
        first = false;
        const r = yield* turn(v);
        if (r?.kind === "break") break;
        if (r?.kind === "return") return r;
      }
      return null;
    }

    // Puts a value into a name, a list, or a part of a thing.
    *set(s, at) {
      const t = s.target;
      let v = yield* this.value(s.value, at);
      if (t.t === "name") {
        const old = this.find(at, t.name) || (this.host.has?.(t.name) ? { value: this.host.get(t.name), host: true } : null);
        if (!old) {
          if (s.op) this.oops(`${t.name} doesn't exist yet. Give it a value first: ${this.newName(t.name)}`, s.line);
          if (this.lang !== "python" && this.lang !== "lua") this.oops(`${t.name} is new, so it needs a start: ${this.newName(t.name)}`, s.line);
          if (this.host.can(CI.snake(t.name))) this.oops(`${t.name} is a command of the robot. Choose another name.`, s.line);
          (this.lang === "lua" ? this.all : at).names.set(t.name, { value: v }); return;
        }
        if (old.fixed) this.oops(this.lang === "rust" ? `${t.name} can't change. Make it with: let mut ${t.name} = ...` : `${t.name} was made with let, so it can't change. Use var instead.`, s.line);
        if (s.op) v = this.two(s.op, old.value, v, s.line);
        if (old.host) return this.host.set(t.name, v);
        const strict = ["processing", "rust", "swift"].includes(this.lang);
        if (strict && CI.kindOf(old.value) !== CI.kindOf(v) && old.value !== null) { if (old.value instanceof Real && typeof v === "number") v = new Real(v); else this.oops(`${t.name} is for ${CI.kindOf(old.value)}, but this is ${CI.kindOf(v)}.`, s.line); }
        // In Python a function gets its own names. Only reading reaches the outside.
        if (this.lang === "python" && !at.names.has(t.name)) { if (s.op) this.oops(`${t.name} lives outside of this function. Give it to the function in the brackets instead.`, s.line); at.names.set(t.name, { value: v }); return; }
        old.value = v; return;
      }
      const of = yield* this.value(t.of, at);
      if (t.t === "at") { const list = this.list(of, t.line), i = this.place(yield* this.value(t.at, at), list, t.line); list[i] = s.op ? this.two(s.op, list[i], v, s.line) : v; return; }
      if (!(of instanceof CI.Thing) || !(t.name in of.parts)) this.oops(`${CI.kindOf(of)} has no part with the name ${t.name}.`, t.line);
      if (s.op) v = this.two(s.op, of.parts[t.name], v, s.line);
      of.parts[t.name] = of.parts[t.name] instanceof Real && typeof v === "number" ? new Real(v) : v;
    }

    // How a new name is written in this language.
    newName(name) { return { python: `${name} = 0`, lua: `local ${name} = 0`, gdscript: `var ${name} = 0`, processing: `int ${name} = 0;`, rust: `let mut ${name} = 0;`, swift: `var ${name} = 0` }[this.lang]; }
    empty(kind) { return /^(int|Int|i32)$/.test(kind) ? 0 : /^(float|Float|Double|f32)$/.test(kind) ? new Real(0) : /^bool/i.test(kind) ? false : null; }

    // Checks if a value fits to its type, such as int or String.
    fit(v, kind, name, line) {
      if (!kind || kind.endsWith("[]") || v === null) return v;
      const want = /^(int|Int|i32|i64|u32|usize)$/.test(kind) ? "a whole number" : /^(float|Float|Double|double|f32|f64)$/.test(kind) ? "a number with a dot" : /^(String|str|string)$/.test(kind) ? "a text" : /^bool/i.test(kind) ? "a yes or no" : null, is = CI.kindOf(v);
      if (!want || is === want) return v;
      if (want === "a number with a dot" && typeof v === "number") { if (this.lang === "rust") this.oops(`${name} is a ${kind}. Write ${v}.0 instead of ${v}.`, line); return new Real(v); }
      if (want === "a whole number" && v instanceof Real && this.lang === "gdscript") return Math.trunc(v.v);
      if (this.lang === "python") return v;
      this.oops(`${name} has the type ${kind}, so it needs ${want}. This is ${is}.`, line);
    }

    list(v, line) { if (!Array.isArray(v) && typeof v !== "string") this.oops(`Only lists have numbered places. This is ${CI.kindOf(v)}.`, line); return v; }

    // The place in a list. Most languages start at 0, Lua starts at 1.
    place(n, list, line) {
      if (typeof n !== "number") this.oops("The place in a list must be a whole number.", line);
      let i = this.lang === "lua" ? n - 1 : n;
      if (i < 0 && ["python", "gdscript"].includes(this.lang)) i += list.length;
      if (i < 0 || i >= list.length) this.oops(`The list has ${list.length} ${list.length === 1 ? "thing" : "things"}, so there is no place ${n}. ${this.lang === "lua" ? "Lua counts from 1." : "The first place is 0" + (list.length ? `, the last is ${list.length - 1}.` : ".")}`, line);
      return i;
    }

    // Works out a value.
    *value(e, at, alone = false) {
      switch (e.t) {
        case "num": return e.real ? new Real(e.v) : e.v;
        case "text": case "bool": return e.v;
        case "nothing": return null;
        case "group": return yield* this.value(e.a, at);
        case "list": { const list = []; for (const x of e.of) list.push(yield* this.value(x, at)); return list; }
        case "fill": { let text = ""; for (const p of e.parts) text += CI.show(yield* this.value(p, at), this.lang); return text; }
        case "name": return this.lookUp(e, at);
        case "cast": { const v = plain(yield* this.value(e.a, at)); return /^f/.test(e.to) ? new Real(+v) : Math.trunc(v); }
        case "one": {
          if (e.op === "not") return !(yield* this.yes(e.a, at));
          const v = yield* this.value(e.a, at);
          if (!isNumber(v)) this.oops(`Minus needs a number, but this is ${CI.kindOf(v)}.`, e.line);
          return v instanceof Real ? new Real(-v.v) : -v;
        }
        case "two": {
          if (e.op === "and") return (yield* this.yes(e.a, at)) && (yield* this.yes(e.b, at));
          if (e.op === "or") return (yield* this.yes(e.a, at)) || (yield* this.yes(e.b, at));
          const a = yield* this.value(e.a, at), b = yield* this.value(e.b, at);
          return this.two(e.op, a, b, e.line);
        }
        case "at": { const of = this.list(yield* this.value(e.of, at), e.line); const n = yield* this.value(e.at, at); if (this.lang === "lua" && typeof n === "number" && (n < 1 || n > of.length)) return null; return of[this.place(n, of, e.line)]; }
        case "dot": {
          if (e.of.t === "name" && !this.find(at, e.of.name) && this.host.dot) { const r = this.host.dot(e.of.name, e.name); if (r !== undefined) return r; }
          const of = yield* this.value(e.of, at);
          if (Array.isArray(of) && ((this.lang === "processing" && e.name === "length") || (this.lang === "swift" && e.name === "count"))) return of.length;
          if (of instanceof CI.Thing && e.name in of.parts) return of.parts[e.name];
          this.oops(`${CI.kindOf(of)} has no part with the name ${e.name}.`, e.line);
        }
        case "call": return yield* this.call(e, at, alone);
        case "method": return yield* this.method(e, at);
      }
      this.oops("I don't understand this.", e.line);
    }

    // The value behind a name.
    lookUp(e, at) {
      const v = this.find(at, e.name);
      if (v) return v.value;
      if (this.host.has?.(e.name)) return this.host.get(e.name);
      if (this.functions.has(e.name) || this.host.can(CI.snake(e.name))) this.oops(`${e.name} is a function. To use it, add brackets: ${e.name}()`, e.line);
      if (this.lang === "lua") return null;
      const near = CI.closest(e.name, Object.keys(this.names(at)));
      this.oops(`I don't know the name ${e.name}.` + (near ? ` Did you mean ${near}?` : ` If it is a text, put it in quotes: "${e.name}"`), e.line);
    }

    // Two values and what is between them: +, -, <, == ...
    two(op, a, b, line) {
      const L = this.lang, x = plain(a), y = plain(b), real = a instanceof Real || b instanceof Real, numbers = isNumber(a) && isNumber(b), pack = n => real ? new Real(n) : n;
      if (op === "==" || op === "!=") {
        if (["rust", "swift", "processing"].includes(L) && CI.kindOf(a) !== CI.kindOf(b) && !(numbers && L === "processing")) this.oops(`${this.L.name} can't compare ${CI.kindOf(a)} with ${CI.kindOf(b)}.`, line);
        const same = Array.isArray(a) && Array.isArray(b) ? a.length === b.length && a.every((v, i) => this.two("==", v, b[i], line)) : x === y;
        return op === "==" ? same : !same;
      }
      if (op === "in") { if (typeof b === "string") return b.includes(a); if (!Array.isArray(b)) this.oops("After in comes a list or a text.", line); return b.some(v => this.two("==", a, v, line)); }
      if (op === "..") { for (const v of [a, b]) if (!isNumber(v) && typeof v !== "string") this.oops(`.. joins texts, but this is ${CI.kindOf(v)}. Use tostring( ).`, line); return CI.show(a, L) + CI.show(b, L); }
      if (a instanceof CI.Thing || b instanceof CI.Thing) { const r = this.host.math?.(op, a, b); if (r !== undefined) return r; }
      if (op === "+" && (typeof a === "string" || typeof b === "string")) {
        if (typeof a === "string" && typeof b === "string") { if (L === "lua") this.oops("Lua joins texts with two dots: ..", line); if (L === "rust") this.oops('Rust joins texts with format!("{}{}", a, b)', line); return a + b; }
        if (L === "processing") return CI.show(a, L) + CI.show(b, L);
        const other = typeof a === "string" ? b : a, how = { python: "str( )", gdscript: "str( )", swift: '"\\( )"', lua: ".. between them", rust: "format!" }[L];
        this.oops(`+ can't join a text with ${CI.kindOf(other)}. Turn it into a text first, with ${how}.`, line);
      }
      if (op === "+" && Array.isArray(a) && Array.isArray(b)) return [...a, ...b];
      if (op === "*" && L === "python" && ((typeof a === "string" && typeof b === "number") || (typeof b === "string" && typeof a === "number"))) return typeof a === "string" ? a.repeat(Math.max(0, b)) : b.repeat(Math.max(0, a));
      if (op === "%" && L === "gdscript" && typeof a === "string") { const list = Array.isArray(b) ? b.slice() : [b]; return a.replace(/%[sdf]|%\.\df/g, () => CI.show(list.shift(), L)); }
      if (["<", ">", "<=", ">="].includes(op) && (numbers || (typeof a === "string" && typeof b === "string"))) return op === "<" ? x < y : op === ">" ? x > y : op === "<=" ? x <= y : x >= y;
      if (!numbers) { const bad = isNumber(a) ? b : a; this.oops(bad === null ? `Here is nothing, but ${op} needs a number. Does the function give something back with return?` : `${op} needs two numbers, but this is ${CI.kindOf(bad)}.`, line); }
      if (["rust", "swift"].includes(L) && (a instanceof Real) !== (b instanceof Real)) this.oops(`${this.L.name} doesn't mix whole numbers with numbers with a dot. Write both the same way, for example 2.0`, line);
      switch (op) {
        case "+": return pack(x + y); case "-": return pack(x - y); case "*": return pack(x * y);
        case "**": return real || y < 0 ? new Real(x ** y) : x ** y;
        case "/": case "//": case "%":
          if (y === 0) this.oops("Nobody can divide by zero.", line);
          if (op === "%") return pack(["python", "lua"].includes(L) ? x - y * Math.floor(x / y) : x % y);
          if (op === "//") return pack(Math.floor(x / y));
          return real || ["python", "lua"].includes(L) ? new Real(x / y) : Math.trunc(x / y);
      }
      this.oops(`I don't know ${op}.`, line);
    }

    // Calls a function: one of the player's, one of the robot's, or one that is built in.
    *call(e, at, alone) {
      const args = []; for (const a of e.args) args.push(yield* this.value(a, at));
      const own = this.functions.get(e.name), word = CI.snake(e.name), right = CI.nameIn(word, this.lang);
      if (own) return yield* this.callOwn(own, args, e.name, e.line);
      if (this.host.can(word)) {
        if (right !== e.name) this.oops(`In ${this.L.name} it is written ${right}()`, e.line);
        this.asking = { name: word, args };
        const need = this.host.can(word).args ?? 0;
        if (args.length !== need) this.oops(need ? `${e.name} needs ${need} ${need === 1 ? "value" : "values"} in its brackets.` : `${e.name} needs nothing in its brackets: ${e.name}()`, e.line);
        const r = this.host.call(word, args, words => this.oops(words, e.line));
        if (this.host.can(word).act) yield { act: word, line: e.line, result: r };
        return r ?? null;
      }
      if (e.name === "print" || (e.name === "println" && this.lang === "processing")) {
        if (this.lang === "rust" && e.args[0]?.t === undefined) this.oops("print! needs a text.", e.line);
        const text = args.map(a => CI.show(a, this.lang)).join({ gdscript: "", lua: "\t" }[this.lang] ?? " ");
        this.host.print?.(text); yield { act: "print", line: e.line, text }; return null;
      }
      const make = BUILT_IN[this.lang]?.[e.name] || BUILT_IN.all[e.name];
      if (make) return make.call(this, args, e.line);
      const near = CI.closest(e.name, [...this.functions.keys(), ...this.host.list().map(n => CI.nameIn(n, this.lang)), this.lang === "processing" ? "println" : "print"]);
      this.oops(`I don't know the function ${e.name}().` + (near ? ` Did you mean ${near}()?` : ""), e.line);
    }

    // Runs a function that the player wrote.
    *callOwn(f, args, name, line) {
      const least = f.params.filter(p => !p.start).length;
      if (args.length < least || args.length > f.params.length) this.oops(`${name} needs ${f.params.length === 0 ? "nothing" : f.params.length + (f.params.length === 1 ? " value" : " values")} in its brackets, but there ${args.length === 1 ? "is 1" : "are " + args.length}.`, line);
      if (++this.deep > 60) this.oops(`${name} calls itself again and again and never stops.`, line);
      const here = { names: new Map(), up: this.all };
      for (let i = 0; i < f.params.length; i++) here.names.set(f.params[i].name, { value: i < args.length ? this.fit(args[i], f.params[i].kind, f.params[i].name, line) : yield* this.value(f.params[i].start, this.all) });
      const r = yield* this.block(f.body, here, true);
      this.deep--;
      return r?.kind === "return" ? r.value : null;
    }

    // Calls something with a dot: list.append(3)
    *method(e, at) {
      const args = [];
      if (e.of.t === "name" && !this.find(at, e.of.name)) {
        for (const a of e.args) args.push(yield* this.value(a, at));
        const key = e.of.name + "." + e.name;
        if (this.lang === "lua" && LUA[key]) return LUA[key].call(this, args, e.line);
        const r = this.host.method?.(e.of.name, e.name, args, words => this.oops(words, e.line));
        if (r !== undefined) return r;
        if (this.functions.has(e.of.name) || !this.host.has?.(e.of.name)) this.oops(`I don't know the name ${e.of.name}.`, e.of.line);
      } else for (const a of e.args) args.push(yield* this.value(a, at));
      const of = yield* this.value(e.of, at), m = METHODS[this.lang]?.[e.name];
      if (Array.isArray(of) && e.of.t === "name" && this.find(at, e.of.name)?.fixed && /^(push|append|insert|remove)/.test(e.name)) this.oops(this.lang === "rust" ? `${e.of.name} can't change. Make it with: let mut` : `${e.of.name} was made with let, so it can't change. Use var instead.`, e.line);
      if (m && (Array.isArray(of) || typeof of === "string" || isNumber(of))) return m.call(this, of, args, e.line);
      this.oops(`${CI.kindOf(of)} can't do ${e.name}().`, e.line);
    }
  };

  // --- BUILT IN: functions of the languages ---
  const need = (r, n, name, args, line) => { if (args.length !== n) r.oops(`${name} needs ${n} ${n === 1 ? "value" : "values"} in its brackets.`, line); };
  const toNumber = function (args, line) { const v = args[0]; if (isNumber(v)) return Math.trunc(plain(v)); if (typeof v === "string" && /^\s*-?\d+\s*$/.test(v)) return +v; this.oops(`I can't make a number out of ${CI.show(v, this.lang, true)}.`, line); };
  const number = f => function (args, line) { for (const a of args) if (!isNumber(a)) this.oops(`This needs numbers, but here is ${CI.kindOf(a)}.`, line); const v = f(...args.map(plain)); return args.some(a => a instanceof Real) ? new Real(v) : v; };
  const size = function (args, line) { need(this, 1, "This", args, line); if (!Array.isArray(args[0]) && typeof args[0] !== "string") this.oops(`Only lists and texts have a length. This is ${CI.kindOf(args[0])}.`, line); return args[0].length; };
  const text = function (args) { return args.map(a => CI.show(a, this.lang)).join(""); };
  const BUILT_IN = {
    all: { abs: number(Math.abs), min: number(Math.min), max: number(Math.max) },
    python: { len: size, str: text, int: toNumber, float: function (a) { return new Real(+plain(a[0])); }, sum: function (a) { return a[0].reduce((s, v) => this.two("+", s, v), 0); }, range: function (a) { const [f, t] = a.length > 1 ? a : [0, a[0]]; return Array.from({ length: Math.max(0, t - f) }, (_, i) => f + i); }, list: a => [...a[0]] },
    gdscript: { str: text, int: toNumber, float: function (a) { return new Real(+plain(a[0])); }, len: size, range: function (a) { const [f, t] = a.length > 1 ? a : [0, a[0]]; return Array.from({ length: Math.max(0, t - f) }, (_, i) => f + i); } },
    lua: { len: size, tostring: text, tonumber: toNumber },
    processing: { str: text, int: toNumber, append: function (a) { return [...a[0], a[1]]; } },
    rust: {}, swift: { String: text, Int: toNumber, Double: function (a) { return new Real(+plain(a[0])); } },
  };
  const LUA = { "table.insert": function (a) { a[0].push(a[1]); return null; }, "table.remove": a => a[0].pop() ?? null, "math.abs": number(Math.abs), "math.floor": a => Math.floor(plain(a[0])), "math.max": number(Math.max), "math.min": number(Math.min), "string.upper": a => a[0].toUpperCase(), "string.len": a => a[0].length };
  const push = (of, a) => { of.push(a[0]); return null; }, pop = of => of.pop() ?? null, len = of => of.length, up = of => of.toUpperCase(), down = of => of.toLowerCase(), has = function (of, a, line) { return typeof of === "string" ? of.includes(a[0]) : of.some(v => this.two("==", v, a[0], line)); };
  const METHODS = {
    python: { append: push, pop: function (of, a, line) { return a.length ? of.splice(this.place(a[0], of, line), 1)[0] : pop(of); }, upper: up, lower: down, reverse: of => { of.reverse(); return null; }, count: function (of, a) { return of.filter(v => this.two("==", v, a[0])).length; } },
    gdscript: { append: push, push_back: push, pop_back: pop, size: len, length: len, to_upper: up, to_lower: down, has, reverse: of => { of.reverse(); return null; } },
    processing: { length: len, toUpperCase: up, toLowerCase: down, equals: (of, a) => of === a[0] },
    rust: { push, pop, len, to_uppercase: up, to_lowercase: down, to_string: function (of) { return CI.show(of, "rust"); }, contains: has, iter: of => of, abs: of => Math.abs(plain(of)) },
    swift: { append: push, removeLast: pop, uppercased: up, lowercased: down, contains: has },
  };

  // Code in, steps out.
  CI.run = (code, lang, host) => new CI.Runner(CI.parse(code, lang), lang, host).run();
})(globalThis.CI ??= {});
