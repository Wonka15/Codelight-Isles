// 🟢 HOW IT WORKS: draws the island with WebGL. Every lamp that is on really lights the ground around it: the graphics chip gets a list of lights.
//   stage.load(world, look) builds an island.  await stage.act("walk", ...) shows one command.  stage.win() lets the sun rise.
// 🟣 BEGINNER TIP: the colors of the places are in looks.js. How bright a lamp shines is in LAMP.
// 🔴 DEBUG: no picture? stage.broken is true when the browser has no WebGL. The game goes on without the picture then.
"use strict";
(function (CI) {
  const LAMP = 1.15, MOST = 14;
  const VERTEX = `attribute vec3 p; attribute vec3 n; attribute vec3 c; attribute float g; uniform mat4 see; uniform mat4 put; uniform vec4 lamps[${MOST}]; uniform float day; uniform float time; uniform float sea; varying vec3 color;
    void main() {
      vec4 w = put * vec4(p, 1.0); vec3 m = normalize((put * vec4(n, 0.0)).xyz);
      if (sea > 0.5) { float s = sin(p.x * 0.9 + time * 1.1) * 0.06 + sin(p.z * 1.3 - time * 0.8 + p.x * 0.4) * 0.05; w.y += s; m = normalize(vec3(-s * 2.5, 1.0, s * 2.0)); }
      float sun = max(dot(m, normalize(vec3(0.45, 0.8, 0.5))), 0.0);
      vec3 light = mix(vec3(0.30, 0.36, 0.60) * (0.75 + 0.35 * sun), vec3(0.50, 0.52, 0.58) + vec3(0.62, 0.56, 0.44) * sun, day);
      for (int i = 0; i < ${MOST}; i++) { vec3 to = lamps[i].xyz - w.xyz; float far = dot(to, to); light += vec3(1.0, 0.74, 0.36) * lamps[i].w * (0.35 + 0.65 * max(dot(m, normalize(to)), 0.0)) / (0.35 + far * 0.55); }
      vec3 paint = sea > 0.5 ? mix(c, c * 1.35 + vec3(0.05, 0.09, 0.09), day) : c; color = mix(paint * min(light, vec3(1.7)), c * 1.05, g); gl_Position = see * w; }`;
  const PIXEL = "precision mediump float; varying vec3 color; void main() { gl_FragColor = vec4(color, 1.0); }";
  const times = (a, b) => Array.from({ length: 16 }, (_, i) => { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + (i % 4)] * b[Math.floor(i / 4) * 4 + k]; return s; });
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  // A table of numbers that moves, turns (around y) and scales.
  const put = (x, y, z, turn = 0, size = 1, tilt = 0) => { const c = Math.cos(turn), s = Math.sin(turn), a = Math.cos(tilt), b = Math.sin(tilt); return [c * size, 0, -s * size, 0, s * b * size, a * size, c * b * size, 0, s * a * size, -b * size, c * a * size, 0, x, y, z, 1]; };
  const wait = ms => new Promise(r => setTimeout(r, ms));

  // Unpacks a model from art/models.js: points, normals, colors. `paint` colors white parts.
  const kept = {};
  const unpack = name => {
    if (kept[name]) return kept[name];
    const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), [a, b] = CI.models[name], p = new Int16Array(bytes(a).buffer), inks = bytes(b), list = [];
    for (let t = 0; t < inks.length; t++) {
      const q = [0, 1, 2].map(k => [0, 1, 2].map(i => p[t * 9 + k * 3 + i] / 1000)), u = q[1].map((v, i) => v - q[0][i]), v = q[2].map((x, i) => x - q[0][i]);
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1, ink = CI.inks[inks[t]];
      list.push({ q, n: n.map(x => x / l), c: rgb(ink), g: ink.endsWith("*") ? 1 : 0 });
    }
    return kept[name] = list;
  };

  CI.Stage = class {
    constructor(canvas, still = false) {
      this.canvas = canvas; this.turn = 0.5; this.tilt = 0.72; this.zoom = 1; this.day = 0.12; this.wantDay = 0.12; this.lights = []; this.sparks = []; this.speed = 1; this.calm = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      const gl = this.gl = canvas.getContext("webgl", { antialias: true, alpha: true });
      if (!gl) { this.broken = true; this.flat(); return; }
      const make = (kind, text) => { const s = gl.createShader(kind); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); return s; };
      const program = gl.createProgram(); gl.attachShader(program, make(gl.VERTEX_SHADER, VERTEX)); gl.attachShader(program, make(gl.FRAGMENT_SHADER, PIXEL));
      ["p", "n", "c", "g"].forEach((n, i) => gl.bindAttribLocation(program, i, n)); gl.linkProgram(program); gl.useProgram(program);
      this.at = Object.fromEntries(["see", "put", "lamps", "day", "time", "sea"].map(n => [n, gl.getUniformLocation(program, n)]));
      this.shapes = {}; for (const n of ["wick", "lamp", "lampOff", "lampOn", "gem", "sign", "spark", "arrow"]) this.shapes[n] = this.send([[n, 0, 0, 0]]);
      this.water = this.sendWater(); if (!still) this.listen(); this.still = still;
      const go = now => { requestAnimationFrame(go); if (!document.hidden && canvas.clientWidth) this.draw(now / 1000); }; requestAnimationFrame(go);
    }

    // For browsers without WebGL: a simple map, seen from above. Everything else in the game stays the same.
    flat() {
      const c = this.canvas, g = c.getContext("2d"); if (!g) return;
      const go = () => {
        requestAnimationFrame(go); if (!this.world || !this.wick || !c.clientWidth) return;
        const w = c.width = c.clientWidth, h = c.height = c.clientHeight, W = this.world, s = Math.min(w / (W.wide + 1.5), (h - 40) / (W.high + 1), 64), mid = [w / 2, h / 2 + 18], day = this.wantDay >= 1;
        const box = (x, z, k, color) => { g.fillStyle = color; g.fillRect(mid[0] + (x - k / 2) * s, mid[1] + (z - k / 2) * s, k * s, k * s); }, dot = (x, z, r, color) => { g.fillStyle = color; g.beginPath(); g.arc(mid[0] + x * s, mid[1] + z * s, r * s, 0, 7); g.fill(); };
        g.fillStyle = day ? "#3f93ad" : "#16284a"; g.fillRect(0, 0, w, h); g.font = `bold ${s * 0.5}px sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
        for (const key of W.ground.keys()) {
          const [x, z] = this.place(...key.split(",").map(Number)); box(x, z, 0.94, W.blocks.has(key) ? "#59616f" : day ? "#f3dfae" : "#8d8264");
          if (W.lamps.has(key)) { if (W.lamps.get(key)) dot(x, z, 0.42, "rgb(255 217 120 / 0.55)"); dot(x, z, 0.2, W.lamps.get(key) ? "#ffd978" : "#39424f"); }
          if (this.shown.gems.has(key)) dot(x, z, 0.17, "#35c3e6"); if (W.signs.has(key)) { g.fillStyle = "#2b2015"; g.fillText("?", mid[0] + x * s, mid[1] + z * s); }
        }
        const k = this.wick; dot(k.x, k.z, 0.3, "#e08a3c"); dot(k.x, k.z, 0.2, "#fff0b8"); dot(k.x + Math.sin(k.turn) * 0.34, k.z + Math.cos(k.turn) * 0.34, 0.09, "#ffffff");
      };
      requestAnimationFrame(go);
    }

    // Sends models to the graphics chip as one piece. list: [name, x, y, z, turn, size, color for white parts]
    send(list) {
      const gl = this.gl, out = [];
      for (const [name, x, y, z, turn = 0, size = 1, paint] of list) {
        const c = Math.cos(turn), s = Math.sin(turn), own = paint && rgb(paint);
        for (const t of unpack(name)) for (const q of t.q) out.push((q[0] * c + q[2] * s) * size + x, q[1] * size + y, (-q[0] * s + q[2] * c) * size + z, t.n[0] * c + t.n[2] * s, t.n[1], -t.n[0] * s + t.n[2] * c, ...(own && t.c[0] > 0.99 && t.c[2] > 0.99 ? own : t.c), t.g);
      }
      const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(out), gl.STATIC_DRAW); b.count = out.length / 10; return b;
    }
    // A sheet of triangles for the sea.
    sendWater(color = "#1f6f8f") {
      const out = [], c = rgb(color), n = 34, s = 1.5;
      for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) { const x = (i - n / 2) * s, z = (k - n / 2) * s; for (const [at, [a, b]] of [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]].entries()) { const shade = 0.97 + ((Math.imul(i * 73 + k * 151 + (at > 2 ? 37 : 0), 2654435761) >>> 16) % 100) * 0.0009; out.push(x + a * s, -0.62, z + b * s, 0, 1, 0, c[0] * shade, c[1] * shade, c[2] * shade, 0); } }
      const gl = this.gl, b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(out), gl.STATIC_DRAW); b.count = out.length / 10; return b;
    }

    // Builds an island for a world.
    load(world, look, big = false) {
      this.world = world; this.look = CI.looks[look]; this.day = this.wantDay = 0.12; this.sparks = [];
      const L = this.look, mx = (world.wide - 1) / 2, mz = (world.high - 1) / 2, list = [], own = key => world.ground.has(key), place = (x, z) => [x - mx, z - mz];
      this.place = place;
      for (const key of world.ground.keys()) {
        const [x, z] = key.split(",").map(Number), [a, b] = place(x, z), block = world.blocks.get(key);
        list.push(["tile", a, 0, b, 0, 1, L.top], ["under", a, -0.02, b, (x * 3 + z) * 1.3, 1, L.under]);
        if (block) list.push([block === "T" ? "pine" : look === "storm" ? "mossrock" : "rock", a, 0, b, x * 2 + z, 1.7]); else list.push(["path", a, 0, b, 0, 1, L.path]);
      }
      // Little islands around, never next to the way, so nobody thinks he can walk there.
      let seed = world.wide * 31 + world.high * 7 + world.ground.size; const dice = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff; let left = 7;
      for (let n = 0; n < 220 && left; n++) {
        const x = Math.round(dice() * (world.wide + 7) - 4), z = Math.round(dice() * (world.high + 7) - 4);
        let free = true; for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) if (own((x + i) + "," + (z + k)) || list.taken?.has((x + i) + "," + (z + k))) free = false;
        if (!free) continue;
        (list.taken ??= new Set()).add(x + "," + z); left--;
        const [a, b] = place(x, z), thing = L.things[left % L.things.length];
        if (thing === "boat") { list.push(["boat", a, -0.62, b, dice() * 6, 1]); continue; }
        list.push(["tile", a, -0.3, b, dice() * 0.6, 0.95, L.top], ["under", a, -0.33, b, dice() * 6, 0.95, L.under], [thing, a, -0.3, b, thing === "house" ? 0.4 : dice() * 6, 1]);
      }
      if (big) { const [a, b] = place(mx, mz); list.push(["tile", a, 0, b, 0, 1, L.top], ["under", a, -0.02, b, 1, 1, L.under], ["lighthouse", a, 0, b, 0, 1.25]); this.tower = [a, 2, b]; } else this.tower = null;
      if (this.broken) { this.reset(world); return; }
      if (this.island) this.gl.deleteBuffer(this.island); this.gl.deleteBuffer(this.water);
      this.island = this.send(list); this.water = this.sendWater(L.water);
      this.radius = Math.max(world.wide, world.high * 0.95, 4) * 0.56 + 1.15; this.reset(world);
    }

    // Puts everything where the world says it is, at once.
    reset(world = this.world) {
      this.world = world; const [x, z] = this.place(world.x, world.y);
      this.wick = { x, z, y: 0, turn: Math.PI - world.way * Math.PI / 2, tilt: 0, glow: 0.55 }; this.wantDay = this.day = 0.12; this.finished = this.still;
      this.shown = { lamps: new Map([...world.lamps].map(([k, v]) => [k, v ? 1 : 0])), gems: new Set(world.gems) };
    }

    // Moves numbers of Wick softly to new ones.
    async move(to, ms, hop = 0) {
      ms /= this.speed; if (ms < 20) { Object.assign(this.wick, to); return; }
      const from = { ...this.wick }, start = performance.now(), token = this.token = {};
      for (;;) {
        const k = Math.min(1, (performance.now() - start) / ms), e = k * k * (3 - 2 * k);
        for (const n in to) this.wick[n] = from[n] + (to[n] - from[n]) * e;
        if (hop) this.wick.y = Math.sin(k * Math.PI) * hop;
        if (k >= 1 || token !== this.token) return;
        await new Promise(r => { const t = setTimeout(r, 60); requestAnimationFrame(() => { clearTimeout(t); r(); }); });
      }
    }

    // Shows one command. The world has already done it.
    async act(name) {
      const w = this.world, [x, z] = this.place(w.x, w.y);
      if (name === "walk") await this.move({ x, z }, 330, 0.11);
      if (name === "turn_left") await this.move({ turn: this.wick.turn + Math.PI / 2 }, 240);
      if (name === "turn_right") await this.move({ turn: this.wick.turn - Math.PI / 2 }, 240);
      if (name === "light") { this.burst(x, 0.9, z, w.lamps.get(w.here) ? 12 : 3); await this.move({}, 260, 0.14); const all = [...w.lamps.values()]; this.wantDay = 0.12 + 0.3 * all.filter(Boolean).length / all.length; }
      if (name === "grab") { this.shown.gems.delete(w.here); this.burst(x, 0.5, z, 9); await this.move({}, 260, 0.2); }
      if (name === "print") await wait(260 / this.speed);
    }

    // Wick runs into something, or falls into the water.
    async fail(words) {
      const w = this.world, [ax, az] = w.ahead.split(",").map(Number), [x, z] = this.place(ax, az), home = { ...this.wick };
      if (/^Splash/.test(words)) { await this.move({ x: home.x + (x - home.x) * 0.95, z: home.z + (z - home.z) * 0.95 }, 260, 0.2); await this.move({ y: -0.85, tilt: 0.5 }, 260); this.burst(this.wick.x, -0.4, this.wick.z, 12, "drop"); }
      else if (/^Bonk/.test(words)) { await this.move({ x: home.x + (x - home.x) * 0.22, z: home.z + (z - home.z) * 0.22 }, 130); await this.move({ x: home.x, z: home.z }, 170); }
      else { await this.move({ turn: home.turn + 0.25 }, 90); await this.move({ turn: home.turn - 0.25 }, 130); await this.move({ turn: home.turn }, 90); }
    }

    // The sun rises, and Wick jumps for joy.
    async win() { this.wantDay = 1; this.finished = true; const { x, z } = this.wick; for (let i = 0; i < 2; i++) { this.burst(x, 0.9, z, 14); await this.move({ turn: this.wick.turn + Math.PI }, 260, 0.32); } }

    // Little sparks that fly up and fall.
    burst(x, y, z, n, kind) { if (this.calm) return; for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, s = 0.5 + Math.random(); this.sparks.push({ x, y, z, vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: 1.6 + Math.random() * 1.6, life: 1, kind }); } }

    // One picture.
    draw(now) {
      if (!this.world || this.broken) return;
      const gl = this.gl, c = this.canvas, dots = Math.min(globalThis.devicePixelRatio || 1, 2), w = Math.round(c.clientWidth * dots), h = Math.round(c.clientHeight * dots), gone = Math.min(0.05, now - (this.last || now)); this.last = now;
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      this.day += (this.wantDay - this.day) * Math.min(1, gone * 2.2);
      const lamps = [], mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
      for (const [key, on] of this.world.lamps) { const old = this.shown.lamps.get(key) ?? 0, k = old + ((on ? 1 : 0) - old) * Math.min(1, gone * 6); this.shown.lamps.set(key, k); const [x, z] = this.place(...key.split(",").map(Number)); if (k > 0.01 && lamps.length < MOST - 2) lamps.push([x, 0.95, z, k * LAMP * (1 - this.day * 0.75)]); }
      lamps.push([this.wick.x, 0.55 + this.wick.y, this.wick.z, this.wick.glow * (1 - this.day * 0.8)]);
      if (this.tower && this.finished && !this.still) lamps.push([...this.tower, 3]);
      while (lamps.length < MOST) lamps.push([0, 0, 0, 0]);
      const sky = [0, 1].map(i => mix(rgb(this.look.night[i]), rgb(this.look.day[i]), this.day).map(v => Math.round(v * 255))), back = `linear-gradient(rgb(${sky[0]}), rgb(${sky[1]}))`;
      if (back !== this.back) c.style.background = this.back = back;
      if (this.still && !this.calm) this.turn = 0.5 + Math.sin(now * 0.12) * 0.5;
      const near = 0.32, wide = w / h, open = 1 / Math.tan(near), far = this.radius / Math.sin(near) / Math.min(1, wide * 1.02) / this.zoom, [ct, st, cl, sl] = [Math.cos(this.turn), Math.sin(this.turn), Math.cos(this.tilt), Math.sin(this.tilt)], b = [st * cl, sl, ct * cl], r = [ct, 0, -st], u = [b[1] * r[2] - b[2] * r[1], b[2] * r[0] - b[0] * r[2], b[0] * r[1] - b[1] * r[0]], eye = [b[0] * far, b[1] * far + 0.1, b[2] * far], dot = q => -(q[0] * eye[0] + q[1] * eye[1] + q[2] * eye[2]);
      const look = [r[0], u[0], b[0], 0, r[1], u[1], b[1], 0, r[2], u[2], b[2], 0, dot(r), dot(u), dot(b), 1], n0 = 0.5, n1 = far + 45, lens = [open / wide, 0, 0, 0, 0, open, 0, 0, 0, 0, -(n1 + n0) / (n1 - n0), -1, 0, 0, -2 * n1 * n0 / (n1 - n0), 0];
      gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE);
      gl.uniformMatrix4fv(this.at.see, false, times(lens, look)); gl.uniform4fv(this.at.lamps, lamps.flat()); gl.uniform1f(this.at.day, this.day); gl.uniform1f(this.at.time, this.calm ? 0 : now);
      const one = (shape, where, sea = 0) => { gl.bindBuffer(gl.ARRAY_BUFFER, shape); [[3, 0], [3, 12], [3, 24], [1, 36]].forEach(([n, at], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 40, at); }); gl.uniform1f(this.at.sea, sea); gl.uniformMatrix4fv(this.at.put, false, where); gl.drawArrays(gl.TRIANGLES, 0, shape.count); };
      gl.disable(gl.CULL_FACE); one(this.water, put(0, 0, 0), 1); gl.enable(gl.CULL_FACE); one(this.island, put(0, 0, 0));
      for (const [key] of this.world.lamps) { const [x, z] = this.place(...key.split(",").map(Number)), k = this.shown.lamps.get(key), at = put(x + 0.3, 0.03, z - 0.3); one(this.shapes.lamp, at); one(k > 0.5 ? this.shapes.lampOn : this.shapes.lampOff, at); }
      for (const key of this.shown.gems) { const [x, z] = this.place(...key.split(",").map(Number)); one(this.shapes.gem, put(x, 0.22 + (this.calm ? 0 : Math.sin(now * 2 + x) * 0.04), z, this.calm ? 0.4 : now * 1.4, 1)); }
      for (const key of this.world.signs.keys()) { const [x, z] = this.place(...key.split(",").map(Number)); one(this.shapes.sign, put(x + 0.18, 0.03, z - 0.34, 0.25)); }
      const k = this.wick; one(this.shapes.wick, put(k.x, 0.035 + k.y + (this.calm ? 0 : Math.abs(Math.sin(now * 2.2)) * 0.012), k.z, k.turn, 1.25, k.tilt)); if (!this.finished && k.y > -0.1) one(this.shapes.arrow, put(k.x + Math.sin(k.turn) * 0.62, 0.09, k.z + Math.cos(k.turn) * 0.62, k.turn, 0.9 + (this.calm ? 0 : Math.sin(now * 4) * 0.08)));
      this.sparks = this.sparks.filter(s => (s.life -= gone * 1.3) > 0); for (const s of this.sparks) { s.x += s.vx * gone; s.y += s.vy * gone; s.z += s.vz * gone; s.vy -= 5.5 * gone; one(this.shapes.spark, put(s.x, s.y, s.z, s.life * 9, s.life)); }
      this.after?.(p => { const v = [0, 1, 2, 3].map(i => { const m = times(lens, look); return m[i] * p[0] + m[4 + i] * p[1] + m[8 + i] * p[2] + m[12 + i]; }); return [(v[0] / v[3] + 1) / 2 * c.clientWidth, (1 - v[1] / v[3]) / 2 * c.clientHeight]; });
    }

    // One finger turns the island, two fingers and the wheel zoom.
    listen() {
      const c = this.canvas, fingers = new Map(); let apart = 0; const zoom = k => { this.zoom = Math.max(0.6, Math.min(3, this.zoom * k)); };
      c.addEventListener("pointerdown", e => { c.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.clientX, e.clientY]); apart = 0; });
      c.addEventListener("pointermove", e => { const old = fingers.get(e.pointerId); if (!old) return; fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size === 1) { this.turn -= (e.clientX - old[0]) * 0.008; this.tilt = Math.max(0.25, Math.min(1.45, this.tilt + (e.clientY - old[1]) * 0.006)); } else { const [a, b] = [...fingers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (apart) zoom(d / apart); apart = d; } });
      for (const end of ["pointerup", "pointercancel"]) c.addEventListener(end, e => { fingers.delete(e.pointerId); apart = 0; });
      c.addEventListener("wheel", e => { e.preventDefault(); zoom(Math.exp(-e.deltaY * 0.001)); }, { passive: false });
    }
  };
})(globalThis.CI ??= {});
