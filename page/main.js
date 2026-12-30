// 🟢 HOW IT WORKS: connects everything: the list of islands, the lesson, the code field, and Wick. go() plays the player's program.
// 🟣 BEGINNER TIP: the words of the page are in here and in index.html. The lessons are in levels/.
// 🔴 DEBUG: open the page with ?all to see every level as solved, or with ?level=reef-2 to start there.
"use strict";
(function (CI) {
  const $ = id => document.getElementById(id), S = CI.save, all = CI.chapters.flatMap(c => c.levels), wait = ms => new Promise(r => setTimeout(r, ms)), query = new URLSearchParams(location.search);
  const el = (tag, text, click) => { const e = document.createElement(tag); if (text !== undefined) e.textContent = text; if (tag === "button") e.type = "button"; if (click) e.addEventListener("click", click); return e; };
  let level = null, world = null, turn = 0, walking = false, stepping = null, hints = 0, tries = 0, lab = null, claude = null, speed = 1;
  const stage = new CI.Stage($("stage")), editor = new CI.Editor(text => { if (level) S.keepCode(level.id, lang(), text); stop(false); clear(); });
  // Which language counts here? The workshops have only one.
  const lang = () => level?.chapter.only || S.get("lang");

  // --- #MAP   the list of islands ---
  function showMap() {
    stop(); level = null; document.body.className = "map"; $("map").hidden = false; $("play").hidden = true; $("title").textContent = "Codelight Isles"; $("language").disabled = false; $("language").value = S.get("lang");
    const L = CI.languages[S.get("lang")], next = all.find(l => !solved(l)) || all[0], started = all.some(solved);
    $("intro").textContent = `The lamps of the islands went out. Wick, a small lantern on two legs, can light them again, and you tell him how, in ${L.name}. ${L.about}`;
    $("go").textContent = started ? `Go on: ${next.title}` : "Start"; $("go").onclick = () => open(next);
    $("chapters").replaceChildren(...CI.chapters.map(c => {
      const box = el("section"), row = el("div"); box.className = "chapter"; row.className = "lamps"; box.append(el("h3", c.name), el("p", c.about + (c.only ? `. Only in ${CI.languages[c.only].name}` : "")), row);
      c.levels.forEach((l, i) => { const b = el("button", String(i + 1), () => open(l)); b.className = solved(l) ? "on" : l === next ? "next" : ""; b.setAttribute("aria-label", `${c.name} ${i + 1}: ${l.title}${solved(l) ? ", solved" : ""}`); b.title = l.title; row.append(b); });
      return box;
    }));
    showHero();
  }
  // The island at the top of the start page. Every lamp stands for a chapter: it is on when the chapter is done.
  let hero = null;
  function showHero() {
    const w = new CI.World(["o.o.o", ".   .", "o   o", ".   .", "^.o.o"]), done = CI.chapters.filter(c => c.levels.every(solved)).length; [...w.lamps.keys()].forEach((k, i) => w.lamps.set(k, i < Math.max(done, 2)));
    hero ??= new CI.Stage($("hero"), true); hero.load(w, "beach", true); hero.zoom = 1.25; if (done > 8) hero.wantDay = 1;
  }
  const solved = l => query.has("all") || S.isDone(l.id, l.chapter.only || S.get("lang"));

  // --- #LEVEL   opens one ---
  function open(l) {
    stop(); level = l; hints = tries = 0; S.set("last", l.id); document.body.className = ""; $("map").hidden = true; $("play").hidden = false; $("title").textContent = l.title; $("language").value = lang(); $("language").disabled = !!l.chapter.only;
    const kind = l.chapter.kind; $("stage").hidden = !!kind; $("flat").hidden = !kind; $("example").hidden = kind !== "draw"; $("pad").hidden = !l.play; $("step").hidden = !!kind; $("speed").hidden = !!kind; document.querySelector(".jump").hidden = !l.solve.includes("ui_accept");
    $("goal").replaceChildren(); words($("goal"), l.goal); $("hint").textContent = "Give me a hint";
    editor.show(S.code(l.id, lang()) ?? begin(l), lang()); lesson(l); chips(l); clear(); tab("learn"); home();
    if (kind === "draw") showExample();
    $("learn").scrollTop = $("code").scrollTop = 0;
  }
  const begin = l => l.chapter.only ? l.start : CI.translate(l.start, lang());
  const answer = (l, g = lang()) => l.chapter.only ? l.solve : CI.translate(l.solve, g);

  // Puts the island back to its start.
  function home(n = 0) {
    lab = null; $("bubble").hidden = true;
    if (level.chapter.kind === "godot") { try { lab = new CI.GodotLab("extends Sprite2D", { ...level, needs: null }); } catch { /* empty */ } paintDock(); return; }
    if (level.chapter.kind === "draw") { const g = $("flat"); g.width = 480; g.height = 270; g.getContext("2d").fillStyle = "#26304a"; g.getContext("2d").fillRect(0, 0, 480, 270); return; }
    world = new CI.World(level.maps[n]); stage.load(world, level.chapter.look, level.big);
  }

  // --- #LESSON   the text on the left tab ---
  function lesson(l) {
    const box = $("learn"), L = CI.languages[lang()], out = [];
    if (l.number === 1) { const p = el("p", l.chapter.story); p.className = "story"; out.push(p); }
    out.push(el("h2", l.title));
    for (const t of l.teach) {
      if (typeof t !== "string") { const pre = el("pre"); CI.paint(pre, t.gd || t.pde || CI.piece(t.code, lang()), lang()); out.push(pre); continue; }
      // {lang:rust}...{/lang} is only shown in Rust, {lang:brace} in all languages with { }.
      const text = t.replace(/\{lang:(\w+)\}([\s\S]*?)\{\/lang\}/g, (_, g, words) => g === lang() || g === L.blocks ? words : "").trim(); if (!text) continue;
      out.push(words(el("p"), text));
    }
    const p = el("p"); p.append(el("b", "Your job: ")); words(p, l.goal); out.push(p, el("p")); const b = el("button", "To the code", () => { tab("code"); }); b.className = "main"; out[out.length - 1].append(b); box.replaceChildren(...out);
  }
  // Paints names of commands inside of a text, in the way of the language: turn_left() or turnLeft()
  function words(p, text) {
    let last = 0;
    for (const m of text.matchAll(/\b([a-z_]\w*)\(\)?|\b(let mut|setup|draw)\b(?=\s)/g)) { if (!m[1]) continue; p.append(text.slice(last, m.index)); const w = m[1]; p.append(el("code", (Object.hasOwn(CI.COMMANDS, w) || w === "next_lamp" ? CI.nameIn(w, lang()) : w) + m[0].slice(w.length))); last = m.index + m[0].length; }
    p.append(text.slice(last)); return p;
  }

  // --- #CHIPS   words to tap, so nobody has to type everything on a phone ---
  const BLOCKS = [["for", "for i in range(3):\n    walk()", /for \w+ in range/], ["for list", "for x in list:\n    print(x)", /for \w+ in [a-z]\w*:/], ["if", "if can_walk():\n    walk()", /\bif /], ["else", null, /\belse:/], ["while", "while can_walk():\n    walk()", /while /], ["function", "def my_tool():\n    walk()", /def /], ["print", "print(\"Hi\")", /print\(/], ["variable", "number = 0", /^\s*[a-z]\w* = /m], ["return", null, /return /]];
  function chips(l) {
    const box = $("chips"), g = lang(), L = CI.languages[g], add = (label, text, whole) => { const b = el("button", label, () => { editor.insert(text, whole); }); b.addEventListener("pointerdown", e => e.preventDefault()); box.append(b); }; box.replaceChildren();
    if (l.chapter.only) { const names = [...new Set([...l.solve.matchAll(/position\.[xy]|delta|speed|velocity|Input\.\w+\("\w+"\)|\b(?:circle|rect|triangle|fill|background)(?=\()|mouse[XY]/g)].map(m => m[0]))]; names.forEach(n => add(n, /^(circle|rect|triangle|fill|background)$/.test(n) ? n + "()" : n)); ["+=", "-=", "*"].forEach(s => add(s, ` ${s} `)); add("→ Tab", editor.step); return; }
    const end = L.semi ? ";" : "", known = all.slice(0, all.indexOf(l) + 1).filter(x => x.chapter === l.chapter || x === l).map(x => x.solve).join("\n") + l.solve;
    for (const n in CI.COMMANDS) if (new RegExp(`\\b${n}\\(`).test(known)) { const w = CI.nameIn(n, g) + "()"; add(w, CI.COMMANDS[n].act ? w + end : w, CI.COMMANDS[n].act); }
    for (const [label, code, seen] of BLOCKS) if (seen.test(known)) { if (label === "else") add("else", { indent: "else:\n" + editor.step, end: "else\n", brace: "} else {\n" + editor.step }[L.blocks], true); else if (label === "return") add("return", "return "); else add(label === "function" ? { python: "def", gdscript: "func", lua: "function", rust: "fn", swift: "func", processing: "void" }[g] : label === "variable" ? "x = 0" : label === "for list" ? "for … in" : label, code.includes("print") ? CI.piece(code, g).replace("for x in list", "for x in list") : CI.piece(code, g), true); }
    if (/ not /.test(" " + known)) add(L.blocks === "brace" ? "!" : "not", L.blocks === "brace" ? "!" : "not "); if (/==/.test(known)) add("==", " == "); if (/[<>]/.test(l.solve)) { add(">", " > "); add("<", " < "); }
    add("→ Tab", editor.step); const back = el("button", "← back", () => editor.back()); back.addEventListener("pointerdown", e => e.preventDefault()); box.append(back);
  }

  // Shows the lesson or the code. On a big screen both fit into the same place too.
  function tab(which) { const learn = which === "learn"; $("learn").hidden = !learn; $("code").hidden = learn; $("tabLearn").setAttribute("aria-selected", learn); $("tabCode").setAttribute("aria-selected", !learn); }

  // --- #MESSAGES ---
  function say(head, text, line = 0, info = false) { const m = $("message"); m.hidden = false; m.className = "message" + (info ? " info" : ""); m.replaceChildren(el("b", head + " "), text); if (line) editor.mark(0, line); if (!info) $("code").scrollTop = 0; }
  function clear() { $("message").hidden = true; $("bag").hidden = $("output").hidden = true; $("output").textContent = ""; lastBag = {}; }
  let lastBag = {};
  // The backpack: all names and what is in them right now. What just changed has a yellow frame.
  function bag(names) {
    const now = {}; for (const k in names) if (typeof names[k] !== "function") now[k] = CI.show(names[k], lang(), true); const box = $("bag"), keys = Object.keys(now).slice(0, 12); box.hidden = !keys.length;
    box.replaceChildren(...keys.map(k => { const s = el("span"); s.append(el("b", k), " = " + now[k].slice(0, 60)); if (lastBag[k] !== now[k]) s.className = "new"; return s; })); lastBag = now;
  }
  function print(text) { const o = $("output"); o.hidden = false; o.append(text + "\n"); o.scrollTop = 1e6; }

  // --- #RUN   plays the program ---
  function stop(back = true) { turn++; walking = false; stepping = null; $("run").textContent = "Run"; if (level && back) editor.mark(0); }
  async function go(slow = false) {
    if (walking && !slow) { stop(); home(); return; }
    if (slow && stepping) { stepping(); return; }
    const mine = ++turn; walking = true; tab("code"); clear(); editor.field.blur(); $("run").textContent = "Stop"; $("bubble").hidden = true;
    if (level.chapter.kind) return level.chapter.kind === "godot" ? sail(mine) : draw(mine);
    for (let n = 0; n < level.maps.length; n++) {
      if (n) { say("It works here!", `Now the ${["", "second", "third", "fourth"][n]} island.`, 0, true); $("output").textContent = ""; await wait(700); if (mine !== turn) return; }
      home(n); await wait(n ? 250 : 60); if (mine !== turn) return;
      if (!(await playOne(mine, n, slow))) { if (mine === turn) { walking = false; stepping = null; $("run").textContent = "Run"; tries++; if (tries === 3 && hints < level.hints.length) $("hint").textContent = "Give me a hint (I think you could use one)"; } return; }
    }
    if (mine === turn) won();
  }

  // Plays the program on one island. true: everything is done.
  async function playOne(mine, n, slow) {
    let count = 0, endless = null;
    // Plays it once in secret and very fast. An endless loop is then stopped after a few rounds, and nobody has to wait.
    try { const r = CI.play(editor.text, lang(), level, n, 4000); if (/^This program never stops/.test(r.words || "")) endless = r; } catch { /* the real run will say what is wrong */ }
    try {
      const steps = CI.run(editor.text, lang(), world);
      for (const s of steps) {
        if (mine !== turn) return false;
        if (++count > (endless ? 45 : 6000)) throw new CI.Oops("This program never stops. Something in the loop must change, so that it can end.", s.line);
        if (s.act) {
          CI.sound(s.act.startsWith("turn") ? "turn" : s.act); if (s.act === "print") { print(s.text); bubble(s.text); }
          stage.speed = count > 400 ? speed * 6 : speed * (n ? 1.7 : 1); await stage.act(s.act);
        } else {
          editor.mark(s.line); bag(s.names);
          if (slow) { say("Step by step.", "Press Step for the next line, or Run to stop.", 0, true); await new Promise(r => { stepping = r; }); } else await wait(count > 400 ? 0 : 130 / speed / (n ? 1.7 : 1));
        }
        if (count > 60 && count % 40 === 0) await wait(0);   // The page must stay awake, also in long loops.
      }
      if (mine !== turn) return false;
      editor.mark(0); const missing = world.problem(level.say?.[n]);
      if (!missing) return true;
      CI.sound("fail"); say("Not yet.", missing + (n ? " It worked on the island before. So something was only right by chance." : "")); return false;
    } catch (e) {
      if (mine !== turn) return false; if (!(e instanceof CI.Oops)) { console.error(e); (CI.crashes ??= []).push(String(e?.stack || e).slice(0, 400)); }
      const words = e instanceof CI.Oops ? e.message : "The game doesn't understand this program. Try to write it in a simpler way."; CI.sound("fail"); say(e.line ? `Line ${e.line}:` : "Oops.", words, e.line); await stage.fail(words); return false;
    }
  }

  // What Wick says, over his head.
  function bubble(text) { const b = $("bubble"); b.textContent = text; b.hidden = false; b.style.animation = "none"; clearTimeout(b.timer); b.timer = setTimeout(() => { b.hidden = true; }, 1500 / Math.min(speed, 2)); }
  stage.after = see => { const b = $("bubble"); if (b.hidden) return; const [x, y] = see([stage.wick.x, 1.25 + stage.wick.y, stage.wick.z]); b.style.left = Math.max(60, Math.min($("stage").clientWidth - 60, x)) + "px"; b.style.top = Math.max(34, y) + "px"; };

  // --- #WON ---
  async function won() {
    walking = false; stepping = null; $("run").textContent = "Run"; editor.mark(0); S.solve(level.id, lang()); $("message").hidden = true; CI.sound("win"); const was = level; if (!level.chapter.kind) await stage.win(); else await wait(500); await wait(500); if (level !== was || walking) return;
    const next = all[all.indexOf(level) + 1], last = level.big, box = $("cardIn"), pre = el("pre"), row = el("div"); row.className = "row langs";
    const show = g => { CI.paint(pre, answer(level, g), g); for (const b of row.children) b.setAttribute("aria-pressed", b.dataset.lang === g); };
    if (!level.chapter.only) for (const g in CI.languages) { const b = el("button", CI.languages[g].name, () => show(g)); b.dataset.lang = g; row.append(b); }
    const end = level.number === level.chapter.levels.length, buttons = el("div"), on = el("button", next ? (end ? `On to ${next.chapter.name}` : "Next level") : "Back to the islands", () => { $("card").close(); next ? open(next) : showMap(); }); buttons.className = "row"; on.className = "main"; buttons.append(on, el("button", "Stay here", () => $("card").close()));
    box.replaceChildren(el("h2", last ? "The great lighthouse shines!" : end ? `${level.chapter.name} is bright again` : ["Light!", "Well done!", "That's it!", "It shines!"][level.number % 4]), el("p", last ? `The ship finds its way home. And you know commands, loops, variables, decisions, functions and lists. That is the heart of every programming language. Try the same islands in another one, or build something real in the Godot Dock.` : level.fix ? "You found the bug. Programmers do this every day." : level.chapter.only ? "This is one way to write it:" : "One answer, in six languages. Yours may look different, and that is fine:"), row, pre, buttons); if (level.chapter.only) row.remove();
    show(lang()); $("card").showModal(); on.focus();
  }

  // --- #GODOT   the boat ---
  function paintDock() {
    const c = $("flat"), g = c.getContext("2d"); if (c.width !== 960) { c.width = 960; c.height = 540; } g.setTransform(2, 0, 0, 2, 0, 0); const sea = level.floor ? 218 : 270, t = lab?.time || 0;
    const sky = g.createLinearGradient(0, 0, 0, 270); sky.addColorStop(0, "#16224a"); sky.addColorStop(1, level.floor ? "#4a5a8c" : "#1f5a7c"); g.fillStyle = sky; g.fillRect(0, 0, 480, 270);
    g.strokeStyle = "rgb(255 255 255 / 0.1)"; g.lineWidth = 1; g.fillStyle = "rgb(255 255 255 / 0.5)"; g.font = "9px sans-serif"; for (let x = 100; x < 480; x += 100) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 270); g.stroke(); g.fillText("x " + x, x + 3, 264); } for (let y = 100; y < 270; y += 100) { g.beginPath(); g.moveTo(0, y); g.lineTo(480, y); g.stroke(); g.fillText("y " + y, 3, y - 3); }
    if (level.floor) { g.fillStyle = "#1c5270"; g.fillRect(0, sea, 480, 60); }
    if (level.target) { const [x, y] = level.target; g.fillStyle = "#d9c8a4"; g.fillRect(x - 1.5, y - 40, 3, 52); g.fillStyle = "#e4574a"; g.beginPath(); g.moveTo(x + 1.5, y - 40); g.lineTo(x + 26, y - 31); g.lineTo(x + 1.5, y - 22); g.fill(); }
    for (const s of lab?.stars || []) { g.fillStyle = "#ffd76a"; g.beginPath(); for (let i = 0; i < 10; i++) { const a = Math.PI / 5 * i - Math.PI / 2, r = i % 2 ? 6 : 13; g.lineTo(s.x + Math.cos(a) * r, s.y + Math.sin(a) * r); } g.fill(); }
    if (!lab) return; const [x, y] = lab.at; g.save(); g.translate(x, y); g.rotate(CI.plain(lab.parts.rotation)); g.fillStyle = "#c4683a"; g.beginPath(); g.moveTo(-22, 2); g.lineTo(22, 2); g.lineTo(14, 15); g.lineTo(-14, 15); g.fill(); g.fillStyle = "#6b4530"; g.fillRect(-2, -26, 3, 28); g.fillStyle = "#fff4dc"; g.beginPath(); g.moveTo(3, -25); g.lineTo(20, -3); g.lineTo(3, -3); g.fill(); g.fillStyle = "#ffcf66"; g.beginPath(); g.arc(-10, -4, 4 + Math.sin(t * 6) * 0.5, 0, 7); g.fill(); g.restore();
    g.fillStyle = "rgb(12 18 38 / 0.7)"; g.fillRect(344, 6, 130, 18); g.fillStyle = "#f1ead9"; g.font = "10px ui-monospace, monospace"; g.fillText(`${t.toFixed(1)} s  x ${Math.round(x)} y ${Math.round(y)}`, 350, 18);
  }
  async function sail(mine) {
    const oops = e => { if (!(e instanceof CI.Oops)) { console.error(e); (CI.crashes ??= []).push(String(e?.stack || e).slice(0, 400)); } CI.sound("fail"); stop(false); say(e.line ? `Line ${e.line}:` : "Oops.", e instanceof CI.Oops ? e.message : "The game doesn't understand this program.", e.line); };
    try { lab = new CI.GodotLab(editor.text, level); } catch (e) { paintDock(); return oops(e); }
    let last = performance.now(), more = 0, r = null, printed = 0;
    while (mine === turn && r === null) {
      await new Promise(f => requestAnimationFrame(f)); const now = performance.now(); more = Math.min(more + (now - last) / 1000, 0.1); last = now;
      try { while (more >= 1 / 60 && r === null) { more -= 1 / 60; const left = lab.stars.length; lab.frame(1 / 60); if (lab.stars.length < left) CI.sound("grab"); r = lab.result(); } } catch (e) { return oops(e); }
      while (printed < Math.min(lab.said.length, 200)) print(lab.said[printed++]); bag(Object.fromEntries([...lab.runner.all.names].map(([k, v]) => [k, v.value]))); paintDock();
    }
    if (mine !== turn) return;
    if (r === "") for (const rate of (level.rates || []).slice(1)) { const g = new CI.GodotLab(editor.text, level); let q = null; for (let i = 0; i < rate * 9 && q === null; i++) { g.frame(1 / rate); q = g.result(); } if (q !== "") { r = `Here it works. But on a computer with ${rate} pictures a second: ${q} Did you multiply with delta?`; break; } }
    if (r === "") return won(); CI.sound("fail"); stop(false); say("Not yet.", r);
  }

  // --- #DRAW   the picture ---
  let mouse = [240, 135];
  function showExample() { const c = $("exampleView"), mine = level; let d = new CI.DrawLab(level.solve, c, mouse); d.frame(); const go = () => { if (level !== mine) return; if (d.moves) { if (d.frames > 95) d = new CI.DrawLab(level.solve, c, mouse); d.mouse = level.mouse ? [240 + Math.cos(d.frames / 15) * 150, 135 + Math.sin(d.frames / 15) * 80] : mouse; d.frame(); setTimeout(go, 1000 / 60); } }; go(); }
  async function draw(mine) {
    let d; try { d = new CI.DrawLab(editor.text, $("flat"), mouse); d.said.slice(0, 200).forEach(print); d.frame(); } catch (e) { if (!(e instanceof CI.Oops)) { console.error(e); (CI.crashes ??= []).push(String(e?.stack || e).slice(0, 400)); } CI.sound("fail"); stop(false); say(e.line ? `Line ${e.line}:` : "Oops.", e instanceof CI.Oops ? e.message : "The game doesn't understand this program.", e.line); return; }
    let wrong; try { wrong = CI.judgeDrawing(editor.text, level); } catch (e) { wrong = e.message; }
    const long = level.mouse ? 260 : 70; if (d.moves) for (let i = 0; i < long && mine === turn; i++) { await new Promise(f => requestAnimationFrame(f)); d.mouse = mouse; d.frame(); } else await wait(400);
    if (mine !== turn) return; if (!wrong) return won(); CI.sound("fail"); stop(false); say("Not yet.", wrong);
  }
  $("flat").addEventListener("pointermove", e => { const c = $("flat"), b = c.getBoundingClientRect(), k = Math.min(b.width / 480, b.height / 270); mouse = [Math.max(0, Math.min(480, (e.clientX - b.left - (b.width - 480 * k) / 2) / k)), Math.max(0, Math.min(270, (e.clientY - b.top - (b.height - 270 * k) / 2) / k))]; });

  // --- #HELP ---
  function hint() {
    if (hints < level.hints.length) { say("Hint:", "", 0, true); words($("message"), level.hints[hints++]); $("hint").textContent = hints < level.hints.length ? "Another hint" : "Show me one answer"; $("code").scrollTop = 0; return; }
    const pre = el("pre"), row = el("div"), take = el("button", "Put it into my code", () => { $("card").close(); editor.show(answer(level), lang()); S.keepCode(level.id, lang(), editor.text); clear(); }); CI.paint(pre, answer(level), lang()); row.className = "row"; const back = el("button", "Let me try again", () => $("card").close()); back.className = "main"; row.append(back, take); $("cardIn").replaceChildren(el("h2", "One answer"), el("p", "Read it line by line, close this, and then write it yourself. You learn much more that way."), pre, row); $("card").showModal();
  }
  // Asks Claude, when the page runs inside of claude.ai. Only after a press on the button.
  async function ask() {
    const b = $("ask"), trouble = $("message").hidden ? "(not run yet)" : $("message").textContent; b.disabled = true; say("Claude:", "Let me look at it ...", 0, true); const mine = level;
    try {
      const { text } = await claude(`You are a kind coding teacher inside a game for beginners. The player programs a small robot in ${CI.languages[lang()].name}.\nLevel: ${level.title}. Goal: ${level.goal}\nCommands of the robot: ${Object.keys(CI.COMMANDS).map(n => CI.nameIn(n, lang()) + "() " + CI.COMMANDS[n].what).join("; ")}\nOne correct answer (never show it): \n${answer(level)}\n\nThe player's code:\n${editor.text.slice(0, 4000)}\n\nWhat the game said: ${trouble}\n\nHelp in at most 3 short sentences, in plain words. Say which line to look at and ask a question that leads to the idea. Don't write the finished code. Plain text, no Markdown.`, { cache: false });
      if (level === mine) say("Claude:", text.trim(), 0, true);
    } catch (e) { if (e?.code === "not_granted") b.hidden = true; if (level === mine) say("Claude:", e?.code === "rate_limited" ? "I have too much to do right now. Please try again in a minute." : "I can't help right now. The hints still work.", 0, true); }
    b.disabled = false;
  }

  // --- #BUTTONS ---
  for (const g in CI.languages) { const o = el("option", CI.languages[g].name); o.value = g; $("language").append(o); }
  $("language").addEventListener("change", e => { S.set("lang", e.target.value); level ? open(level) : showMap(); });
  $("toMap").addEventListener("click", showMap); $("run").addEventListener("click", () => go()); $("step").addEventListener("click", () => go(true)); $("reset").addEventListener("click", () => { stop(); clear(); home(); });
  $("speed").addEventListener("click", () => { speed = { 1: 2, 2: 4, 4: 0.5, 0.5: 1 }[speed]; $("speed").textContent = (speed === 0.5 ? "½" : speed) + "×"; });
  $("tabLearn").addEventListener("click", () => tab("learn")); $("tabCode").addEventListener("click", () => tab("code")); $("hint").addEventListener("click", hint); $("ask").addEventListener("click", ask);
  $("over").addEventListener("click", () => { const old = editor.text; editor.show(begin(level), lang()); S.keepCode(level.id, lang(), null); clear(); stop(); home(); if (old !== editor.text) { say("Back to the start.", "", 0, true); $("message").append(el("button", "Undo", () => { editor.show(old, lang()); S.keepCode(level.id, lang(), old); clear(); })); } });
  $("sound").checked = S.get("sound"); $("sound").addEventListener("change", e => { S.set("sound", e.target.checked); CI.sound("light"); });
  $("saveOut").addEventListener("click", async () => { const t = S.out(); try { await navigator.clipboard.writeText(t); $("saveNote").textContent = "Copied. Paste it on the other device, for example in a mail to yourself."; } catch { $("saveBox").hidden = false; $("saveText").value = t; $("saveText").select(); $("saveNote").textContent = "Copy this text."; } });
  $("saveIn").addEventListener("click", () => { $("saveBox").hidden = false; $("saveText").value = ""; $("saveText").focus(); });
  $("saveUse").addEventListener("click", () => { try { S.in($("saveText").value); $("saveBox").hidden = true; $("saveNote").textContent = "Loaded."; showMap(); } catch { $("saveNote").textContent = "That is not a copy of your progress."; } });
  for (const b of $("pad").children) { const set = on => e => { e.preventDefault(); lab?.press(b.dataset.key, on); }; b.addEventListener("pointerdown", set(true)); for (const n of ["pointerup", "pointercancel", "pointerleave"]) b.addEventListener(n, set(false)); b.addEventListener("contextmenu", e => e.preventDefault()); }
  const KEYS = { ArrowLeft: "ui_left", ArrowRight: "ui_right", ArrowUp: "ui_up", ArrowDown: "ui_down", " ": "ui_accept" };
  addEventListener("keydown", e => { if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && level) { e.preventDefault(); if (!walking) go(); } if (level?.play && walking && KEYS[e.key]) { e.preventDefault(); lab?.press(KEYS[e.key], true); } });
  addEventListener("keyup", e => { if (KEYS[e.key]) lab?.press(KEYS[e.key], false); });
  if (stage.broken) $("goal").classList.add("alone");
  globalThis.claude?.use?.("sample").then(s => { claude = s; $("ask").hidden = !s; }).catch(() => {});
  const first = all.find(l => l.id === query.get("level")); first ? open(first) : showMap();
})(globalThis.CI ??= {});
