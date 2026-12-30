// 🟢 HOW IT WORKS: the first step of understanding code. Cuts it into small pieces, called tokens: names, numbers, texts and signs.
//   move(3)  becomes  name "move", sign "(", number 3, sign ")"
// 🔴 DEBUG: CI.tokens("x = 1", "python") in the browser console shows the pieces.
"use strict";
(function (CI) {
  const SIGNS = ["..=", "...", "..<", "**=", "//=", "==", "!=", "~=", "<=", ">=", "+=", "-=", "*=", "/=", "%=", "->", "=>", ":=", "::", "&&", "||", "++", "--", "..", "//", "**", "+", "-", "*", "/", "%", "=", "<", ">", "(", ")", "[", "]", "{", "}", ",", ":", ".", ";", "!", "#", "&", "@", "$", "|", "^", "?"];

  // Cuts a text into tokens. Each one has: k (kind), v (value), line, and `glued` when there is no space before it.
  CI.tokens = (code, lang) => {
    const L = CI.languages[lang], list = [], steps = [0], indent = L.blocks === "indent";
    let i = 0, line = 1, deep = 0, fresh = true, usesTabs = null;
    const oops = words => { throw new CI.Oops(words, line); }, add = (k, v, more) => list.push({ k, v, line, glued: i > 0 && !/\s/.test(code[i - 1] || " "), ...more });
    code = code.replace(/\r\n?/g, "\n");
    while (i < code.length) {
      if (fresh && indent && !deep) {   // The spaces at the start of a line tell which block it belongs to.
        const space = /^[ \t]*/.exec(code.slice(i))[0], after = code[i + space.length];
        if (after !== "\n" && after !== undefined && after !== "#") {
          if (space.includes(" ") && space.includes("\t")) oops("This line starts with spaces and tabs mixed. Use only one kind.");
          if (space && usesTabs !== null && usesTabs !== space.includes("\t")) oops("Some lines start with tabs and others with spaces. Use only one kind.");
          if (space) usesTabs = space.includes("\t");
          const wide = space.length;
          if (wide > steps[steps.length - 1]) { steps.push(wide); add("in", ""); }
          while (wide < steps[steps.length - 1]) { steps.pop(); add("out", ""); if (wide > steps[steps.length - 1]) oops("This line is not lined up with the lines above. Check the spaces at its start."); }
        }
        i += space.length; fresh = false; continue;
      }
      const c = code[i], rest = code.slice(i, i + 400);
      if (c === "\n") { if (!deep) { if (list.length && list[list.length - 1].k !== "nl") add("nl", "\n"); fresh = true; } i++; line++; continue; }
      fresh = false;
      if (/\s/.test(c)) { i++; continue; }
      if (rest.startsWith(L.comment) && !(lang === "rust" && rest.startsWith("//!"))) {
        const end = code.indexOf("\n", i), stop = end < 0 ? code.length : end;
        add("note", code.slice(i + L.comment.length, stop).trim(), { own: !list.length || ["nl", "in", "out", "note"].includes(list[list.length - 1].k) || list[list.length - 1].line !== line }); i = stop; continue;
      }
      if (/[“”‘’]/.test(c)) oops(`This is a curly quote: ${c} Code needs the straight ones: "`);
      const text = /^([fr&^]?)("""|"|')/.exec(rest);
      if (text && !(text[1] && !/^[f&^r]$/.test(text[1])) && !(text[2] === "'" && ["processing", "rust", "swift"].includes(lang))) {
        const quote = text[2]; let k = i + text[0].length, v = "";
        for (;;) {
          if (k >= code.length || (code[k] === "\n" && quote.length === 1)) oops(`This text starts with ${quote} but never ends. Put another ${quote} at its end.`);
          if (code.startsWith(quote, k)) break;
          if (code[k] === "\\") {
            const n = code[k + 1];
            if (lang === "swift" && n === "(") {   // Swift puts values into a text like this: "Hi \(name)"
              let depth = 1, e = k + 2; while (e < code.length && depth) { if (code[e] === "(") depth++; if (code[e] === ")") depth--; e++; }
              v += "\u0001" + code.slice(k + 2, e - 1) + "\u0002"; k = e; continue;
            }
            v += { n: "\n", t: "\t", "\\": "\\", '"': '"', "'": "'" }[n] ?? "\\" + n; k += 2; continue;
          }
          v += code[k++];
        }
        const start = line; line += (code.slice(i, k).match(/\n/g) || []).length;
        list.push({ k: "text", v, line: start, fill: text[1] === "f" || (lang === "swift" && v.includes("\u0001")), glued: i > 0 && !/\s/.test(code[i - 1]) }); i = k + quote.length; continue;
      }
      if (c === "'" && ["processing", "rust", "swift"].includes(lang)) oops(`Here a text needs double quotes: "`);
      const number = /^(\d[\d_]*)(\.\d+)?/.exec(rest);
      if (number) {
        i += number[0].length;
        const tail = /^(_?[if](?:8|16|32|64)|usize|f)\b/.exec(code.slice(i, i + 6)), v = +number[0].replace(/_/g, "");
        if (tail && ["rust", "processing"].includes(lang)) i += tail[0].length;
        else if (/[A-Za-z_]/.test(code[i] || "")) oops("A name can't start with a number.");
        list.push({ k: "num", v, real: !!number[2] || /^_?f/.test(tail?.[0] || ""), line }); continue;
      }
      const name = /^[\p{L}_][\p{L}\p{N}_]*/u.exec(rest);
      if (name) { add("name", name[0]); i += name[0].length; continue; }
      const sign = SIGNS.find(s => rest.startsWith(s));
      if (!sign) oops(`I don't know the sign ${c}`);
      if ("([{".includes(sign) && !(sign === "{" && L.blocks === "brace")) deep++;
      if (")]}".includes(sign) && !(sign === "}" && L.blocks === "brace")) deep = Math.max(0, deep - 1);
      add("sign", sign); i += sign.length;
    }
    if (list.length && list[list.length - 1].k !== "nl") add("nl", "\n");
    while (steps.length > 1) { steps.pop(); add("out", ""); }
    add("end", "");
    return list;
  };
})(globalThis.CI ??= {});
