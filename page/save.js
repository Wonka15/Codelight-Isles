// 🟢 HOW IT WORKS: remembers what was solved and the player's code, in this browser. If the browser forbids it, everything lives until the page is closed.
// 🔴 DEBUG: to start from zero: open the Console and type  localStorage.removeItem("codelight")
"use strict";
(function (CI) {
  const KEY = "codelight"; let data = { done: {}, code: {}, lang: "python", sound: true, last: null };
  // Only takes what looks right. A copied progress could contain anything.
  const clean = d => {
    const out = { done: {}, code: {}, lang: Object.hasOwn(CI.languages, d?.lang) ? d.lang : "python", sound: d?.sound !== false, last: typeof d?.last === "string" ? d.last : null };
    for (const l of CI.chapters.flatMap(c => c.levels)) { const langs = d?.done?.[l.id]; if (Array.isArray(langs)) out.done[l.id] = langs.filter(x => Object.hasOwn(CI.languages, x)); for (const lang in CI.languages) { const k = l.id + ":" + lang, c = d?.code?.[k]; if (typeof c === "string" && c.length < 20000) out.code[k] = c; } }
    return out;
  };
  try { data = clean(JSON.parse(localStorage.getItem(KEY) || "null")); } catch { /* starts fresh */ }
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* not allowed here */ } };
  CI.save = {
    get: k => data[k], set: (k, v) => { data[k] = v; keep(); },
    isDone: (id, lang) => (data.done[id] || []).some(l => !lang || l === lang), langs: id => data.done[id] || [],
    solve(id, lang) { const l = data.done[id] ??= []; if (!l.includes(lang)) l.push(lang); keep(); },
    code: (id, lang) => data.code[id + ":" + lang], keepCode(id, lang, c) { if (c === null) delete data.code[id + ":" + lang]; else data.code[id + ":" + lang] = c; keep(); },
    out: () => JSON.stringify(data), in(text) { data = clean(JSON.parse(text)); keep(); },
  };
})(globalThis.CI ??= {});
