// 🟢 HOW IT WORKS: gives the scripts of the Godot workshop to the real Godot, with the same keys at the same time, and compares where the boat ends.
//   node tests/real_godot.js /path/to/godot
"use strict";
const fs = require("fs"), { spawnSync } = require("child_process"), CI = require("../code/load.js"), dir = "/tmp/codelight-dock"; let bad = 0;
fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(dir + "/project.godot", "config_version=5\n");
const levels = CI.chapters.find(c => c.id === "godot").levels, codes = levels.flatMap(l => [l.start, l.solve].map(code => ({ l, code }))), want = [], plan = [];
codes.forEach(({ l, code }, i) => {
  const g = new CI.GodotLab(code, l), keys = (l.bot || []).slice(), frames = []; let left = 0, key = "";
  for (let n = 0; n < 200; n++) { if (left <= 0 && keys.length) { if (key) g.press(key, false); [key, left] = keys.shift(); if (key) g.press(key, true); } left -= 1 / 60; frames.push(key || "-"); g.frame(1 / 60); }
  want.push(g.at.map(v => +v.toFixed(1))); plan.push(frames); fs.writeFileSync(`${dir}/l${i}.gd`, code + "\n");
});
fs.writeFileSync(dir + "/plan.json", JSON.stringify(plan));
// The real engine: one node after the other. Input knows "just pressed" only inside of real frames, so each step is one frame of the engine.
fs.writeFileSync(dir + "/main.gd", `extends SceneTree
var plan = JSON.parse_string(FileAccess.get_file_as_string("res://plan.json"))
var i := -1
var n := 0
var node
var old := "-"
var from := ${JSON.stringify(codes.map(({ l }) => l.from || [60, 150]))}
func _process(_d):
	if i >= 0 and n < 200:
		var k = plan[i][n]
		if k != old:
			if old != "-": Input.action_release(old)
			if k != "-": Input.action_press(k)
			old = k
		if node.has_method("_process"): node._process(1.0 / 60.0)
		n += 1
		return false
	if i >= 0:
		print("AT %.1f %.1f" % [node.position.x, node.position.y])
		if old != "-": Input.action_release(old)
		old = "-"
		node.free()
	i += 1
	n = 0
	if i >= ${codes.length}: return true
	node = load("res://l%d.gd" % i).new()
	node.position = Vector2(from[i][0], from[i][1])
	if node.has_method("_ready"): node._ready()
	return false
`);
const r = spawnSync(process.argv[2], ["--headless", "--path", dir, "-s", "main.gd"], { encoding: "utf8", timeout: 120000 }), got = [...r.stdout.matchAll(/AT (\S+) (\S+)/g)].map(m => [+m[1], +m[2]]);
codes.forEach(({ l, code }, i) => { const ok = got[i] && Math.abs(got[i][0] - want[i][0]) < 0.6 && Math.abs(got[i][1] - want[i][1]) < 0.6; if (!ok) { bad++; console.log("BAD: " + l.id, code === l.solve ? "answer" : "start", "game", want[i], "Godot", got[i], got.length ? "" : r.stderr.slice(0, 600)); } });
console.log(`${codes.length} scripts in the real Godot, ${bad} differ`); console.log(bad ? "BAD" : "ok"); process.exit(bad ? 1 : 0);
