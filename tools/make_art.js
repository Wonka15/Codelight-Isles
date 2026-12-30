// 🟢 HOW IT WORKS: makes art/models.js, all 3D models of the game. It needs the Low Poly Maker next to this folder:  node tools/make_art.js ../low-poly-maker
// 🟣 BEGINNER TIP: want another tree? Change the wish in WISHES and run it again. Wick, the robot, is a recipe further down.
// 🔴 DEBUG: only you need this, and only after a change. Players get the finished file.
"use strict";
const fs = require("fs"), path = require("path"), LP = require(path.resolve(process.argv[2] || "../low-poly-maker", "core/load.js"));

// name: [wish, size, seed]
const WISHES = {
  palm: ["palm tree", 0.42], tree: ["tree", 0.36], pine: ["pine tree", 0.36], snowpine: ["snowy pine tree", 0.36], birch: ["birch", 0.36], rock: ["rock", 0.36], mossrock: ["mossy rock", 0.36], cactus: ["cactus", 0.4], bush: ["bush", 0.42],
  mushroom: ["mushroom", 0.4], flower: ["flower", 0.42], crystal: ["crystal", 0.4], barrel: ["barrel", 0.42], crate: ["crate", 0.4], stump: ["stump", 0.5], house: ["house", 0.3], windmill: ["windmill", 0.34], lighthouse: ["lighthouse", 0.42], boat: ["sailboat", 0.4], anchor: ["anchor", 0.45],
  chest: ["treasure chest", 0.6], tent: ["tent", 0.35], campfire: ["campfire", 0.45], gear: ["gear", 1.2], crab: ["crab", 1.1], gull: ["seagull", 0.9], cloud: ["cloud", 0.5], mountain: ["mountain", 0.5], ruins: ["ruins", 0.3], bridge: ["bridge", 0.3],
};
const { B, C, K, S, T, V } = LP;
const RECIPES = {
  // Wick: a lantern with legs. The light inside is his heart.
  wick: [
    C("Foot plate", 0.2, 0.05, [0, 0.17, 0], "#4c7f8f", { sides: 10, bevel: 0.012 }), C("Bottom", 0.17, 0.05, [0, 0.21, 0], "#e08a3c", { sides: 10 }),
    C("Glass", 0.15, 0.24, [0, 0.26, 0], "#ffd27a", { sides: 10, glow: 1 }), { name: "Bars", shape: "box", size: [0.025, 0.25, 0.025], base: [0, 0.255, 0], color: "#3d4a5c", around: { count: 5, radius: 0.158, start: 36 } },
    C("Top", 0.2, 0.05, [0, 0.49, 0], "#e08a3c", { sides: 10, bevel: 0.012 }), V("Roof", [[0.17, 0], [0.13, 0.07], [0.05, 0.12], [0.05, 0.15]], [0, 0.53, 0], "#4c7f8f", { sides: 10 }),
    { name: "Handle", shape: "ring", radius: 0.07, thick: 0.015, around: 10, round: 4, turn: [90, 0, 0], at: [0, 0.73, 0], color: "#e08a3c" },
    S("Eyes", [0.06, 0.085, 0.035], [0.058, 0.4, 0.147], "#26262e", { mirror: "x" }), S("Eye lights", [0.02, 0.025, 0.015], [0.066, 0.42, 0.165], "#ffffff", { mirror: "x", detail: 0, glow: 1 }), T("Smile", [[-0.035, 0.335, 0.153], [0, 0.322, 0.158], [0.035, 0.335, 0.153]], 0.008, "#26262e", { sides: 4 }),
    T("Legs", [[0.08, 0.19, 0], [0.085, 0.05, 0]], 0.026, "#3d4a5c", { sides: 6, mirror: "x" }), B("Shoes", [0.09, 0.055, 0.15], [0.085, 0, 0.02], "#e08a3c", { bevel: 0.018, mirror: "x" }),
    T("Arms", [[0.19, 0.5, 0], [0.25, 0.4, 0.02], [0.24, 0.3, 0.06]], 0.022, "#3d4a5c", { sides: 5, mirror: "x" }), S("Hands", 0.065, [0.24, 0.28, 0.065], "#e08a3c", { mirror: "x" }),
  ],
  lamp: [C("Foot", 0.13, 0.07, [0, 0, 0], "#39424f", { sides: 8, bevel: 0.02 }), C("Post", 0.032, 0.7, [0, 0.06, 0], "#39424f", { sides: 6, top: 0.026 }), C("Plate", 0.09, 0.03, [0, 0.75, 0], "#39424f", { sides: 6 }), K("Roof", 0.15, 0.11, [0, 0.95, 0], "#39424f", { sides: 6 }), S("Tip", 0.045, [0, 1.07, 0], "#39424f", { detail: 0 })],
  lampOff: [C("Light", 0.075, 0.18, [0, 0.775, 0], "#5b6675", { sides: 6, top: 0.11 })],
  lampOn: [C("Light", 0.075, 0.18, [0, 0.775, 0], "#ffd978", { sides: 6, top: 0.11, glow: 1 })],
  gem: LP.wish("gem").recipe.parts.map(p => ({ name: "Gem", parts: [p], scale: 5.2, base: [0, 0, 0] })),
  sign: [B("Post", [0.06, 0.42, 0.05], [0, 0, 0], "#7a5438"), B("Board", [0.5, 0.34, 0.06], [0, 0.34, 0.03], "#cb9a63", { bevel: 0.015 }), B("Paper", [0.4, 0.26, 0.02], [0, 0.38, 0.06], "#f3ead5")],
  tile: [{ name: "Top", shape: "box", size: [0.98, 0.16, 0.98], bevel: 0.035, base: [0, -0.16, 0], color: "#ffffff" }],
  under: [{ name: "Rock", shape: "cylinder", radius: 0.42, top: 0.66, height: 0.75, sides: 5, rough: 0.12, seed: 4, base: [0, -0.88, 0], color: "#ffffff" }],
  path: [{ name: "Stone", shape: "box", size: [0.74, 0.05, 0.74], bevel: 0.02, base: [0, -0.012, 0], color: "#ffffff" }],
  arrow: [{ name: "Arrow", shape: "extrude", points: [[-0.13, -0.07], [0, 0.05], [0.13, -0.07], [0.13, 0.01], [0, 0.13], [-0.13, 0.01]], depth: 0.025, turn: [90, 0, 0], scale: [1, 1, 1], at: [0, 0, 0], color: "#ffb347", glow: 1 }],
  spark: [S("Spark", 0.09, [0, 0, 0], "#ffd978", { detail: 0, glow: 1 })],
};

const out = {}, inks = [];
let all = 0;
for (const name of [...Object.keys(RECIPES), ...Object.keys(WISHES)]) {
  const own = RECIPES[name], [wish, size, seed] = WISHES[name] || [], recipe = own ? { name, parts: own, ground: false } : LP.wish(wish, seed || 1).recipe;
  if (name === "bridge" || name === "mountain") recipe.ground = true;
  const model = LP.build(recipe), points = [], colors = [], report = LP.check(model);
  if (report.problems.length) console.log(name, report.problems);
  for (const o of model.objects) o.f.forEach((face, i) => { const c = o.c[i], ink = c.hex + (c.glow >= 1 ? "*" : ""); let at = inks.indexOf(ink); if (at < 0) at = inks.push(ink) - 1; for (const t of LP.triangles(o, face)) { for (const k of t) points.push(...o.v[k].map(n => Math.round(n * (own ? 1 : size) * 1000))); colors.push(at); } });
  all += colors.length;
  out[name] = [Buffer.from(new Int16Array(points).buffer).toString("base64"), Buffer.from(new Uint8Array(colors)).toString("base64")];
}
if (inks.length > 255) throw new Error("Too many colors: " + inks.length);
fs.writeFileSync(path.join(__dirname, "../art/models.js"), `// 🟢 HOW IT WORKS: all 3D models of the game as numbers. Made by tools/make_art.js, so don't change it by hand.\n"use strict";\n(globalThis.CI ??= {}).inks = ${JSON.stringify(inks)};\nCI.models = ${JSON.stringify(out, null, 0).replace(/\],"/g, '],\n"')};\n`);
console.log(Object.keys(out).length + " models, " + all + " triangles, " + Math.round(fs.statSync(path.join(__dirname, "../art/models.js")).size / 1024) + " KB");
