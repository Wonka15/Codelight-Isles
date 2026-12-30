// 🟢 HOW IT WORKS: two workshops with real time. In the Godot workshop your script moves a boat, 60 times a second. In the drawing workshop your code paints a picture.
// 🟣 BEGINNER TIP: what Godot and Processing can do in here is listed in GodotHost and DrawHost. Everything has the same name as in the real programs.
// 🔴 DEBUG: a picture counts as right when it looks like the picture of the answer, see same().
"use strict";
(function (CI) {
  const { Real, Thing, plain } = CI, real = v => new Real(v), vector = (x, y) => new Thing("Vector2", { x: real(x), y: real(y) });

  // Runs a function of a program completely, without stopping at each line.
  const finish = steps => { let n = 0; for (const s of steps) { void s; if (++n > 20000) throw new CI.Oops("This program never stops. Something in the loop must change, so that it can end.", s.line); } };

  // A small Godot: one node with a position, the keys, and a way to go.
  CI.GodotLab = class {
    constructor(code, level) {
      this.level = level; this.time = 0; this.said = []; this.keys = new Set(); this.fresh = new Set();
      this.parts = { position: vector(...(level.from || [60, 150])), rotation: real(0), scale: vector(1, 1), visible: true };
      this.stars = (level.stars || []).map(([x, y]) => ({ x, y })); this.runner = new CI.Runner(CI.parse(code, "gdscript"), "gdscript", this); this.later = true;
      finish(this.runner.run());
      if (level.needs) for (const f of level.needs) if (!this.runner.functions.has(f)) throw new CI.Oops(`This level needs func ${f}(${f === "_process" ? "delta" : ""}):`, 1);
    }
    can() { return null; } list() { return []; } print(t) { this.said.push(t); }
    has(n) { return n in this.parts; } get(n) { return this.parts[n]; } set(n, v) { this.parts[n] = v; }
    // Input.is_action_pressed("ui_right") and Vector2.RIGHT
    method(of, name, args, oops) {
      if (of !== "Input") return undefined;
      const key = args[0]; if (typeof key === "string" && !["ui_left", "ui_right", "ui_up", "ui_down", "ui_accept"].includes(key) && name !== "get_axis") oops(`Godot has no action "${key}" at the start. There are ui_left, ui_right, ui_up, ui_down and ui_accept.`);
      if (name === "is_action_pressed") return this.keys.has(key); if (name === "is_action_just_pressed") return this.fresh.has(key);
      if (name === "get_axis") return real((this.keys.has(args[1]) ? 1 : 0) - (this.keys.has(args[0]) ? 1 : 0));
      oops(`I don't know Input.${name}() in this game.`);
    }
    dot(of, name) { const V = { RIGHT: [1, 0], LEFT: [-1, 0], UP: [0, -1], DOWN: [0, 1], ZERO: [0, 0] }; return of === "Vector2" && V[name] ? vector(...V[name]) : undefined; }
    math(op, a, b) { const part = (v, k) => v instanceof Thing ? plain(v.parts[k]) : plain(v), f = { "+": (x, y) => x + y, "-": (x, y) => x - y, "*": (x, y) => x * y, "/": (x, y) => x / y }[op]; return f && [a, b].every(v => v instanceof Thing || typeof plain(v) === "number") && (a instanceof Thing) + (b instanceof Thing) > (("+-".includes(op)) ? 1 : 0) ? vector(f(part(a, "x"), part(b, "x")), f(part(a, "y"), part(b, "y"))) : undefined; }
    press(key, on) { if (on && !this.keys.has(key)) this.fresh.add(key); on ? this.keys.add(key) : this.keys.delete(key); }
    get at() { const p = this.parts.position.parts; return [plain(p.x), plain(p.y)]; }

    // One picture of the game: _process(delta)
    frame(delta) {
      this.time += delta; const f = this.runner.functions.get("_process");
      if (f) { finish(this.runner.callOwn(f, f.params.length ? [real(delta)] : [], "_process", f.line)); this.runner.deep = 0; }
      this.fresh.clear(); const [x, y] = this.at; this.stars = this.stars.filter(s => Math.hypot(s.x - x, s.y - y) > 26);
    }
    // null: go on. "": won. Words: that was wrong.
    result() {
      const l = this.level, [x, y] = this.at;
      if (l.say && l.say.some((t, i) => this.said[i] !== t) && this.time > 0.5) return `The output should be: ${l.say.join(", ")}`;
      if (l.target) { const near = Math.hypot(l.target[0] - x, l.target[1] - y) < 14; if (near && (!l.when || Math.abs(this.time - l.when) < 0.12)) return ""; if (near && l.when) return `The boat arrived after ${this.time.toFixed(1)} seconds, but it should take ${l.when}.`; if (this.time > (l.most || 6)) return "The boat didn't reach the flag."; }
      else if (!this.stars.length) return "";
      if (x < -40 || x > 520 || y > 330 || y < -200) return l.play ? "The boat left the picture before all stars were collected. Run it again!" : "The boat is gone. It left the picture.";
      return this.time > (l.most || 6) && !l.play ? "Not all stars are collected." : null;
    }
  };

  // A small Processing: draws on a canvas.
  CI.DrawLab = class {
    constructor(code, canvas, mouse = [240, 135]) {
      this.g = canvas.getContext("2d", { willReadFrequently: true }); this.said = []; this.frames = 0; this.canvas = canvas; canvas.width = 480; canvas.height = 270;
      Object.assign(this, { ink: "#ffffff", line: "#000000", thick: 1, mouse }); this.g.fillStyle = "#cccccc"; this.g.fillRect(0, 0, 480, 270);
      this.runner = new CI.Runner(CI.parse(code, "processing"), "processing", this); this.later = true;
      if (this.runner.tree.body.some(s => s.t === "func" && s.name === "draw") && !this.runner.tree.body.some(s => s.t === "func" && s.name === "setup")) this.later = true;
      finish(this.runner.run());
    }
    can(n) { return ["size", "background", "fill", "stroke", "no_stroke", "no_fill", "stroke_weight", "rect", "ellipse", "circle", "square", "line", "triangle"].includes(n) ? { args: this.need(n) } : null; }
    list() { return ["size", "background", "fill", "stroke", "no_stroke", "no_fill", "stroke_weight", "rect", "ellipse", "circle", "square", "line", "triangle"]; }
    // Colors may have one number (gray) or three. So this counts as "right number of values" for 1 and 3.
    need(n) { return this.next?.[n] ?? { size: 2, stroke_weight: 1, rect: 4, ellipse: 4, circle: 3, square: 3, line: 4, triangle: 6, no_stroke: 0, no_fill: 0, background: this.counts(n), fill: this.counts(n), stroke: this.counts(n) }[n]; }
    counts(n) { const c = this.runner.asking; return c && c.name === n && (c.args.length === 1 || c.args.length === 4) ? c.args.length : 3; }
    print(t) { this.said.push(t); }
    has(n) { return ["width", "height", "mouseX", "mouseY", "frameCount"].includes(n); }
    get(n) { return { width: 480, height: 270, mouseX: Math.round(this.mouse[0]), mouseY: Math.round(this.mouse[1]), frameCount: this.frames }[n]; }
    set() {}
    call(name, args, oops) {
      const g = this.g, a = args.map(v => { const n = plain(v); if (typeof n !== "number") oops(`${CI.camel(name)} needs numbers.`); return n; }), color = c => { const [r, b, d, t] = c.length < 3 ? [c[0], c[0], c[0]] : c; return `rgba(${r},${b},${d},${t === undefined ? 1 : t / 255})`; };
      const paint = () => { if (this.ink) { g.fillStyle = this.ink; g.fill(); } if (this.line) { g.strokeStyle = this.line; g.lineWidth = this.thick; g.stroke(); } };
      g.beginPath();
      switch (name) {
        case "size": if (a[0] !== 480 || a[1] !== 270) oops("In this game the picture is size(480, 270)."); return;
        case "background": g.fillStyle = color(a); g.fillRect(0, 0, 480, 270); return;
        case "fill": this.ink = color(a); return; case "no_fill": this.ink = null; return; case "stroke": this.line = color(a); return; case "no_stroke": this.line = null; return; case "stroke_weight": this.thick = a[0]; return;
        case "rect": g.rect(...a); return paint(); case "square": g.rect(a[0], a[1], a[2], a[2]); return paint();
        case "ellipse": g.ellipse(a[0], a[1], Math.abs(a[2] / 2), Math.abs(a[3] / 2), 0, 0, 7); return paint(); case "circle": g.arc(a[0], a[1], Math.abs(a[2] / 2), 0, 7); return paint();
        case "line": g.moveTo(a[0], a[1]); g.lineTo(a[2], a[3]); if (this.line) { g.strokeStyle = this.line; g.lineWidth = this.thick; g.stroke(); } return;
        case "triangle": g.moveTo(a[0], a[1]); g.lineTo(a[2], a[3]); g.lineTo(a[4], a[5]); g.closePath(); return paint();
      }
    }
    get moves() { return this.runner.functions.has("draw"); }
    frame() { this.frames++; const f = this.runner.functions.get("draw"); if (f) { finish(this.runner.callOwn(f, [], "draw", f.line)); this.runner.deep = 0; } }
  };

  // Are two pictures (nearly) the same?
  CI.samePicture = (a, b) => { const p = a.getContext("2d").getImageData(0, 0, 480, 270).data, q = b.getContext("2d").getImageData(0, 0, 480, 270).data; let far = 0; for (let i = 0; i < p.length; i += 4) if (Math.abs(p[i] - q[i]) + Math.abs(p[i + 1] - q[i + 1]) + Math.abs(p[i + 2] - q[i + 2]) > 60) far++; return far < 480 * 270 * 0.006; };

  // Compares the player's program with the answer: at the start, later, and with the mouse at other places.
  CI.judgeDrawing = (code, level) => {
    const make = () => document.createElement("canvas"), spots = level.mouse || [[240, 135]];
    for (const m of spots) { const a = make(), b = make(), x = new CI.DrawLab(code, a, m), y = new CI.DrawLab(level.solve, b, m), last = y.moves ? 60 : 1; for (let i = 1; i <= last; i++) { x.frame(); y.frame(); if ((i === 1 || i === 25 || i === last) && !CI.samePicture(a, b)) return i > 1 ? "The first picture is right, but it must move like the example." : "Not the same yet. Compare it with the example picture."; } }
    return null;
  };
})(globalThis.CI ??= {});
