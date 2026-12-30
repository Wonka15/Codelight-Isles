// 🟢 HOW IT WORKS: writes a tree as code again, in any of the six languages. All lessons are written once, in Python. This file makes the other five.
//   CI.translate("for i in range(3):\n    walk()", "rust")
// 🟣 BEGINNER TIP: to see how a language says something, look for its name in here. That is a nice dictionary.
// 🔴 DEBUG: tests/run.js gives the results to the real Python, Lua, Rust, Java and Godot.
"use strict";
(function (CI) {
  const POWER = { or: 1, and: 2, "==": 4, "!=": 4, "<": 4, ">": 4, "<=": 4, ">=": 4, in: 4, "+": 6, "-": 6, "*": 7, "/": 7, "//": 7, "%": 7, "**": 10 };
  const TYPE = { processing: { int: "int", float: "float", str: "String", bool: "boolean" }, rust: { int: "i32", float: "f32", str: "&str", bool: "bool" }, swift: { int: "Int", float: "Double", str: "String", bool: "Bool" } };

  // Everything below a statement or value, to search through it.
  const walk = function* (x) { if (Array.isArray(x)) { for (const y of x) yield* walk(y); } else if (x && typeof x === "object") { yield x; for (const k in x) if (k !== "line") yield* walk(x[k]); } };
  CI.walk = walk;

  CI.Writer = class {
    constructor(tree, lang) {
      this.lang = lang; this.L = CI.languages[lang]; this.tree = tree; this.kinds = new Map(); this.returns = new Map(); this.changes = new Set(); this.known = [new Set()];
      const seen = new Set();
      for (const n of walk(tree.body)) {
        if (n.t === "func") { this.returns.set(n.name, n.ret || null); n.params.forEach(p => this.kinds.set(p.name, this.plainKind(p.kind))); }
        if (n.t === "range") this.kinds.set(n.name, "int");
      }
      for (const n of walk(tree.body)) {
        if (n.t === "set" && n.target.t === "name") { if (seen.has(n.target.name) || n.op) this.changes.add(n.target.name); seen.add(n.target.name); if (!this.kinds.has(n.target.name)) this.kinds.set(n.target.name, this.kind(n.value)); }
        if (n.t === "set" && n.target.t === "at") this.changes.add(n.target.of.name);
        if (n.t === "each") this.kinds.set(n.name, (this.kind(n.list) || "int[]").replace("[]", ""));
        if (n.t === "method" && n.name === "append") this.changes.add(n.of.name);
      }
    }
    plainKind(k) { return k === "list" ? "int[]" : k || "int"; }

    // What kind of value this is: int, float, str, bool, or a list of them.
    kind(e) {
      switch (e.t) {
        case "num": return e.real ? "float" : "int"; case "text": case "fill": return "str"; case "bool": return "bool"; case "group": return this.kind(e.a);
        case "list": return (e.of.length ? this.kind(e.of[0]) : "int") + "[]"; case "name": return this.kinds.get(e.name) || "int"; case "one": return e.op === "not" ? "bool" : this.kind(e.a);
        case "at": return (this.kind(e.of) || "int[]").replace("[]", ""); case "two": return POWER[e.op] <= 4 ? "bool" : [e.a, e.b].map(x => this.kind(x)).includes("float") ? "float" : this.kind(e.a);
        case "call": return this.returns.get(e.name) || CI.COMMANDS?.[e.name]?.gives || "int";
      }
      return "int";
    }
    type(k) { const T = TYPE[this.lang] || TYPE.rust; if (!k?.endsWith("[]")) return T[k] || T.int; const one = T[k.slice(0, -2)]; return this.lang === "processing" ? one + "[]" : this.lang === "rust" ? `Vec<${one}>` : `[${one}]`; }

    // The whole program. Some languages want everything inside of a first function.
    program() {
      const body = this.tree.body, L = this.lang, funcs = body.filter(s => s.t === "func"), wrap = { gdscript: "func _ready():", rust: "fn main() {", processing: "void setup() {" }[L];
      if (!wrap || (L === "processing" && !funcs.length)) return this.lines(body, "").join("\n");
      const first = [], rest = []; let notes = [];
      for (const s of body) { if (s.t === "note") notes.push(s); else { (s.t === "func" ? first : rest).push(...notes, s); notes = []; } }
      rest.push(...notes);
      const step = L === "gdscript" ? "\t" : "    ", main = this.lines(rest, step), out = [];
      for (const s of first) { out.push(...this.lines([s], "")); if (s.t === "func") out.push(""); }
      if (!rest.some(s => s.t !== "note") && L === "gdscript") main.push(step + "pass");
      out.push(wrap, ...main); if (L !== "gdscript") out.push("}");
      return out.join("\n");
    }

    // A list of statements. Each block knows which names are new.
    lines(list, deep) { return list.flatMap(s => this.statement(s, deep)); }
    block(list, deep) { const step = this.lang === "gdscript" ? "\t" : "    "; this.known.push(new Set()); const r = this.lines(list, deep + step); if (this.L.blocks === "indent" && !list.some(s => s.t !== "note")) r.push(deep + step + "pass"); this.known.pop(); return r; }
    isKnown(name) { return this.known.some(s => s.has(name)); }

    // One statement.
    statement(s, deep) {
      const L = this.lang, b = this.L.blocks, end = this.L.semi ? ";" : "", v = e => this.value(e), open = b === "indent" ? ":" : b === "brace" ? " {" : "", close = b === "indent" ? [] : [deep + (b === "brace" ? "}" : "end")];
      switch (s.t) {
        case "note": return [s.v ? `${deep}${this.L.comment} ${s.v}` : `${deep}${this.L.comment}`];
        case "pass": return b === "indent" ? [deep + "pass"] : [];
        case "break": return [deep + "break" + end];
        case "continue": return L === "lua" ? [deep + "-- Lua has no continue"] : [deep + "continue" + end];
        case "return": return [deep + (s.value ? `return ${v(s.value)}` : "return") + end];
        case "do": return [deep + this.alone(s.value) + end];
        case "if": {
          const out = [], [ifs, elifs] = { python: ["if", "elif"], gdscript: ["if", "elif"], lua: ["if", "elseif"] }[L] || ["if", "} else if"];
          s.tests.forEach(([t, body], i) => out.push(deep + (i ? elifs : ifs) + " " + this.question(t) + (L === "lua" ? " then" : open), ...this.block(body, deep)));
          if (s.other) out.push(deep + (b === "brace" ? "} else {" : "else" + open), ...this.block(s.other, deep));
          return [...out, ...close];
        }
        case "while": return [deep + (L === "rust" && s.test.t === "bool" && s.test.v ? "loop {" : "while " + this.question(s.test) + (L === "lua" ? " do" : open)), ...this.block(s.body, deep), ...close];
        case "func": {
          const params = s.params.map(p => L === "processing" ? `${this.type(this.kinds.get(p.name))} ${this.name(p.name)}` : L === "rust" ? `${p.name}: ${this.type(this.kinds.get(p.name))}` : L === "swift" ? `_ ${this.name(p.name)}: ${this.type(this.kinds.get(p.name))}` : p.name).join(", ");
          const word = { python: "def ", gdscript: "func ", lua: "function ", rust: "fn ", swift: "func ", processing: (s.ret ? this.type(s.ret) : "void") + " " }[L];
          const keep = this.known; this.known = [new Set(s.params.map(p => p.name))];
          const out = [`${deep}${word}${this.name(s.name)}(${params})${s.ret && ["rust", "swift"].includes(L) ? ` -> ${this.type(s.ret)}` : ""}${open}`, ...this.block(s.body, deep), ...close];
          this.known = keep; return out;
        }
        case "range": {
          const used = [...walk(s.body)].some(n => n.t === "name" && n.name === s.name), i = this.name(s.name), from = v(s.from), zero = s.from.t === "num" && s.from.v === 0, step = s.step ? v(s.step) : null, down = s.step?.t === "one";
          let head;
          if (L === "python") head = `for ${i} in range(${zero && !step ? v(s.to) : `${from}, ${v(s.to)}${step ? ", " + step : ""}`}):`;
          else if (L === "gdscript") head = `for ${i} in range(${zero && !step ? v(s.to) : `${from}, ${v(s.to)}${step ? ", " + step : ""}`}):`;
          else if (L === "lua") { const less = s.to.t === "num" ? String(s.to.v + (down ? 1 : -1)) : s.to.t === "two" && s.to.op === "+" && s.to.b.t === "num" && s.to.b.v === 1 ? v(s.to.a) : `${this.value(s.to, 6)} ${down ? "+" : "-"} 1`; head = !used && zero && !step ? `for ${i} = 1, ${v(s.to)} do` : `for ${i} = ${from}, ${less}${step ? ", " + step : ""} do`; }
          else if (L === "processing") head = `for (int ${i} = ${from}; ${i} ${down ? ">" : "<"} ${v(s.to)}; ${step ? `${i} = ${i} ${down ? "-" : "+"} ${down ? v(s.step.a) : step}` : i + "++"}) {`;
          else if (step) { const c = down ? v(s.step.a) : step; head = L === "rust" ? (down ? `for ${i} in ((${v(s.to)} + 1)..=${from}).rev() {` : `for ${i} in (${from}..${v(s.to)}).step_by(${c}) {`) : `for ${i} in stride(from: ${from}, to: ${v(s.to)}, by: ${step}) {`; }
          else head = L === "rust" ? `for ${used ? i : "_" + i} in ${from}..${this.value(s.to, 6)} {` : `for ${used ? i : "_"} in ${from}..<${this.value(s.to, 6)} {`;
          this.known.push(new Set([s.name])); const body = this.block(s.body, deep); this.known.pop();
          return [deep + head, ...body, ...close];
        }
        case "each": {
          const i = this.name(s.name), list = v(s.list), again = L === "rust" && s.list.t === "name";
          const head = { python: `for ${i} in ${list}:`, gdscript: `for ${i} in ${list}:`, lua: `for _, ${i} in ipairs(${list}) do`, processing: `for (${L === "processing" ? this.type(this.kinds.get(s.name)) : ""} ${i} : ${list}) {`, rust: `for ${again ? "&" : ""}${i} in ${again ? "&" : ""}${list} {`, swift: `for ${i} in ${list} {` }[L];
          this.known.push(new Set([s.name])); const body = this.block(s.body, deep); this.known.pop();
          return [deep + head, ...body, ...close];
        }
        case "set": {
          const t = s.target, isNew = t.t === "name" && !s.op && !this.isKnown(t.name), left = t.t === "name" ? this.name(t.name) : v(t);
          if (s.op) { const op = s.op === "//" && !["python", "lua"].includes(L) ? "/" : s.op; return [deep + (L === "lua" ? `${left} = ${left} ${op} ${this.value(s.value, POWER[s.op])}` : `${left} ${op}= ${v(s.value)}`) + end]; }
          if (!isNew) return [`${deep}${left} = ${v(s.value)}${end}`];
          this.known[this.known.length - 1].add(t.name);
          const change = this.changes.has(t.name), k = this.kinds.get(t.name);
          const head = { python: "", gdscript: "var ", lua: "local ", processing: L === "processing" ? this.type(k) + " " : "", rust: change ? "let mut " : "let ", swift: change ? "var " : "let " }[L];
          return [`${deep}${head}${left} = ${v(s.value)}${end}`];
        }
      }
      throw new Error("Can't write " + s.t);
    }

    name(n) { return this.L.camel ? CI.camel(n) : n; }
    question(t) { return this.lang === "processing" ? `(${this.value(t)})` : this.value(t); }

    // A call that stands alone in a line.
    alone(e) {
      const L = this.lang;
      if (e.t === "method" && e.name === "append") { const of = this.value(e.of), x = this.value(e.args[0]); return { lua: `table.insert(${of}, ${x})`, rust: `${of}.push(${x})`, processing: `${of} = append(${of}, ${x})` }[L] || `${of}.append(${x})`; }
      if (e.t === "call" && e.name === "print") {
        const a = e.args[0];
        if (L === "rust") { if (!a) return "println!()"; if (a.t === "text") return `println!(${JSON.stringify(a.v)})`; return a.t === "fill" ? `println!(${this.rustText(a)})` : `println!("${this.kind(a).endsWith("[]") ? "{:?}" : "{}"}", ${this.value(a)})`; }
        return `${L === "processing" ? "println" : "print"}(${e.args.map(x => this.value(x)).join(", ")})`;
      }
      return this.value(e);
    }
    rustText(f) { return JSON.stringify(f.parts.map(p => p.t === "text" ? p.v : "{}").join("")) + f.parts.filter(p => p.t !== "text").map(p => ", " + this.value(p)).join(""); }

    // A value. `outer` is the strength of the operator around it, to know if brackets are needed.
    value(e, outer = 0) {
      const L = this.lang, v = x => this.value(x);
      switch (e.t) {
        case "num": return e.real ? (Number.isInteger(e.v) ? e.v.toFixed(1) : String(e.v)) : String(e.v);
        case "text": return JSON.stringify(e.v);
        case "bool": return e.v ? this.L.yes : this.L.no;
        case "nothing": return this.L.nothing;
        case "group": return `(${v(e.a)})`;
        case "name": return this.name(e.name);
        case "list": { const all = e.of.map(v).join(", "); return { lua: `{${all}}`, processing: `{${all}}`, rust: `vec![${all}]` }[L] || `[${all}]`; }
        case "one": return e.op === "-" ? "-" + this.value(e.a, 8) : (this.L.blocks === "brace" ? "!" + (["two"].includes(e.a.t) ? `(${v(e.a)})` : v(e.a)) : "not " + (L === "lua" && e.a.t === "two" ? `(${v(e.a)})` : this.value(e.a, 3)));
        case "at": return `${v(e.of)}[${L === "lua" ? (e.at.t === "num" ? e.at.v + 1 : `${this.value(e.at, 6)} + 1`) : L === "rust" && e.at.t !== "num" ? `${this.value(e.at, 9)} as usize` : v(e.at)}]`;
        case "fill": {
          const p = e.parts;
          if (L === "python") return 'f"' + p.map(x => x.t === "text" ? JSON.stringify(x.v).slice(1, -1) : `{${v(x)}}`).join("") + '"';
          if (L === "swift") return '"' + p.map(x => x.t === "text" ? JSON.stringify(x.v).slice(1, -1) : `\\(${v(x)})`).join("") + '"';
          if (L === "rust") return `format!(${this.rustText(e)})`;
          if (L === "gdscript") { const vs = p.filter(x => x.t !== "text"); return JSON.stringify(p.map(x => x.t === "text" ? x.v : "%s").join("")) + " % " + (vs.length === 1 ? this.value(vs[0], 7) : `[${vs.map(v).join(", ")}]`); }
          const parts = p[0].t === "text" || L === "lua" ? p : [{ t: "text", v: "" }, ...p];
          return parts.map(x => x.t === "text" ? JSON.stringify(x.v) : this.value(x, 6)).join(L === "lua" ? " .. " : " + ");
        }
        case "two": {
          const words = this.L.blocks === "brace" ? { and: "&&", or: "||" } : {}, power = POWER[e.op];
          let op = words[e.op] || e.op; if (op === "//" && !["python", "lua"].includes(L)) op = "/"; if (op === "!=" && L === "lua") op = "~=";
          const text = `${this.value(e.a, power - 1)} ${op} ${this.value(e.b, power)}`;
          return power <= outer ? `(${text})` : text;
        }
        case "call": {
          if (e.name === "len") return { python: `len(${v(e.args[0])})`, gdscript: `${v(e.args[0])}.size()`, lua: `#${v(e.args[0])}`, processing: `${v(e.args[0])}.length`, rust: `${v(e.args[0])}.len() as i32`, swift: `${v(e.args[0])}.count` }[L];
          return `${this.name(e.name)}(${e.args.map(a => L === "rust" && this.kind(a).endsWith("[]") && a.t === "name" ? v(a) + ".clone()" : v(a)).join(", ")})`;
        }
        case "method": case "dot": return this.alone(e);
      }
      throw new Error("Can't write " + e.t);
    }
  };

  // Python in, any language out.
  const kept = new Map();
  CI.translate = (python, lang) => {
    if (lang === "python") return python;
    const key = lang + python;
    if (!kept.has(key)) kept.set(key, new CI.Writer(CI.parse(python, "python"), lang).program());
    return kept.get(key);
  };
  // Only a few lines, without the function around them. For examples in the text.
  CI.piece = (python, lang) => { if (lang === "python") return python; const w = new CI.Writer(CI.parse(python, "python"), lang); return w.lines(w.tree.body, "").join("\n"); };
})(globalThis.CI ??= {});
