// 🟢 HOW IT WORKS: the field for the code. You type into an invisible text field, and right behind it the same text is painted with colors.
// It helps with the spaces: Enter starts the next line at the right place, Tab moves a line to the right.
// 🔴 DEBUG: the cursor isn't where the letters are? The two layers have different fonts. See .editor in style.css.
"use strict";
(function (CI) {
  // Paints code. Everything goes in as text, never as HTML.
  CI.paint = (into, code, lang, now = 0) => {
    const L = CI.languages[lang], word = new RegExp(`(${L.comment === "//" ? "\\/\\/" : L.comment}.*$)|("(?:\\\\.|[^"\\\\])*"?|'(?:\\\\.|[^'\\\\])*'?)|(\\b\\d[\\d.]*\\b)|([\\p{L}_][\\p{L}\\p{N}_]*!?)`, "gu");
    into.replaceChildren(...code.split("\n").flatMap((line, i, all) => {
      const box = document.createElement("span"); if (i + 1 === now) box.className = "now"; let last = 0;
      for (const m of line.matchAll(word)) { if (m.index > last) box.append(line.slice(last, m.index)); const kind = m[1] ? "c" : m[2] ? "s" : m[3] ? "n" : L.words.includes(m[4]) ? "k" : /^\s*[(!]/.test(line.slice(m.index + m[0].length)) || m[4].endsWith("!") ? "f" : ""; const e = document.createElement("span"); if (kind) e.className = kind; e.textContent = m[0]; box.append(e); last = m.index + m[0].length; }
      box.append(line.slice(last) || (last ? "" : "\u200b")); return i < all.length - 1 ? [box, "\n"] : [box];
    }));
  };

  CI.Editor = class {
    constructor(change) {
      this.field = document.getElementById("edit"); this.paper = document.getElementById("paint"); this.numbers = document.getElementById("numbers"); this.lang = "python"; this.change = change; this.line = 0; this.bad = 0;
      this.field.addEventListener("input", () => {
        // Phones like to make quotes curly and turn -- into a long dash. Code needs the plain ones.
        if (/[“”„‘’—]/.test(this.text)) { const f = this.field, at = f.selectionStart, was = this.text, make = t => t.replace(/[“”„]/g, '"').replace(/[‘’]/g, "'").replace(/—/g, "--"); f.value = make(was); const now = make(was.slice(0, at)).length; f.setSelectionRange(now, now); }
        this.bad = this.line = 0; this.draw(); this.change(this.text); });
      this.field.addEventListener("keydown", e => this.key(e));
      this.field.addEventListener("focus", () => document.body.classList.add("typing")); this.field.addEventListener("blur", () => setTimeout(() => { if (document.activeElement !== this.field) document.body.classList.remove("typing"); }, 150));
    }
    get text() { return this.field.value; }
    get step() { return this.lang === "gdscript" ? "\t" : "    "; }
    show(text, lang) { this.field.value = text; this.lang = lang; this.bad = this.line = 0; this.draw(); }
    // Marks the line that runs now, and the line with a mistake.
    mark(line, bad = 0) { this.line = line; this.bad = bad; this.draw(); }
    draw() { CI.paint(this.paper, this.text, this.lang, this.line); this.numbers.replaceChildren(...this.text.split("\n").map((_, i) => { const b = document.createElement("b"); b.textContent = i + 1; if (i + 1 === this.bad) b.className = "bad"; return b; })); }

    // Puts text at the cursor. The browser's own way keeps undo working.
    type(text) {
      const f = this.field; f.focus({ preventScroll: true });
      let done = false; try { done = document.execCommand("insertText", false, text); } catch { /* the other way */ }
      if (!done) { f.setRangeText(text, f.selectionStart, f.selectionEnd, "end"); f.dispatchEvent(new Event("input")); }
    }
    // A snippet from the row of words. Full lines get a line of their own, with the right space in front.
    insert(text, whole) {
      const f = this.field, at = f.selectionStart, before = this.text.slice(0, at), start = before.lastIndexOf("\n") + 1, line = this.text.slice(start).split("\n")[0], here = /^[ \t]*/.exec(line)[0];
      if (!whole) return this.type(text);
      const lines = text.split("\n").map((l, i) => i ? here + l : l).join("\n");
      if (!line.trim()) { f.setSelectionRange(start + here.length, start + line.length); this.type(lines); return; }
      f.setSelectionRange(start + line.length, start + line.length); this.type("\n" + this.deeper(line, here) + text.split("\n").map((l, i) => i ? this.deeper(line, here) + l : l).join("\n"));
    }
    // The space for the next line: one step further after : or { or then.
    deeper(line, here) { const l = line.replace(/\s*(#|\/\/|--).*$/, "").trimEnd(), b = CI.languages[this.lang].blocks; return here + ((b === "indent" && l.endsWith(":")) || (b === "brace" && l.endsWith("{")) || (b === "end" && /(\b(then|do|else)|^\s*(local )?function .*\))$/.test(l)) ? this.step : ""); }
    key(e) {
      const f = this.field, at = f.selectionStart, start = this.text.lastIndexOf("\n", at - 1) + 1, line = this.text.slice(start, at), here = /^[ \t]*/.exec(line)[0];
      if (e.key === "Enter" && !e.isComposing) {
        if (e.ctrlKey || e.metaKey) return;
        e.preventDefault(); const next = this.deeper(line, here), rest = this.text.slice(at).split("\n")[0];
        if (rest.startsWith("}") && next !== here) { this.type("\n" + next + "\n" + here); f.setSelectionRange(at + 1 + next.length, at + 1 + next.length); } else this.type("\n" + next);
      }
      if (e.key === "Tab" && !e.shiftKey) { e.preventDefault(); this.type(this.step); }
      if (e.key === "Tab" && e.shiftKey) { e.preventDefault(); this.back(); }
      if (e.key === "Backspace" && at === f.selectionEnd && line && !line.trim() && line.endsWith(this.step)) { e.preventDefault(); f.setSelectionRange(at - this.step.length, at); this.type(""); if (f.selectionStart !== at - this.step.length) { f.setRangeText("", at - this.step.length, at, "end"); f.dispatchEvent(new Event("input")); } }
      if (e.key === "Escape") f.blur();
    }
    // Moves the line one step to the left.
    back() { const f = this.field, at = f.selectionStart, start = this.text.lastIndexOf("\n", at - 1) + 1, m = /^(\t| {1,4})/.exec(this.text.slice(start)); if (!m) return; f.setRangeText("", start, start + m[0].length, "preserve"); f.dispatchEvent(new Event("input")); }
  };
})(globalThis.CI ??= {});
