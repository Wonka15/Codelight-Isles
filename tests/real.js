// 🟢 HOW IT WORKS: is the game right about the languages? This gives every answer to the real Python, Lua, Rust, Java (that is Processing) and Godot,
// and compares what they print with what the game prints. Wick's commands are played by a stand-in that says what it is asked to do.
//   node tests/real.js python lua rust java gdscript=/path/to/godot
// 🔴 DEBUG: the programs are in /tmp/codelight. Open the one that is named in the message.
"use strict";
const fs = require("fs"), { spawnSync } = require("child_process"), CI = require("../code/load.js"), dir = "/tmp/codelight";
fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
const ACTS = Object.keys(CI.COMMANDS).filter(n => CI.COMMANDS[n].act), ASKS = Object.keys(CI.COMMANDS).filter(n => CI.COMMANDS[n].gives);

// Plays in the game and writes down everything: commands, answers and printed lines.
function play(code, lang, map) {
  const log = [], answers = [], world = new CI.World(map), call = world.call.bind(world);
  world.call = (name, args, oops) => { const r = call(name, args, oops); log.push("@" + name); if (CI.COMMANDS[name].gives) answers.push(+r); return r; };
  world.print = t => log.push(t);
  for (const s of CI.run(code, lang, world)) void s;
  return { log: log.join("\n"), answers };
}

// The same program for the real language, with the stand-in around it.
const real = {
  python: (code, a) => [`A=[${a}]\ndef _n():\n    return A.pop(0)\n` + ACTS.map(n => `def ${n}(): print("@${n}")\n`).join("") + ASKS.map(n => `def ${n}():\n    print("@${n}")\n    return ${CI.COMMANDS[n].gives === "bool" ? "_n()==1" : "_n()"}\n`).join("") + code, "py", f => ["python3", ["-I", f]]],
  lua: (code, a) => [`local A={${a}} local p=print\nlocal function _n() return table.remove(A,1) end\n` + ACTS.map(n => `function ${n}() p("@${n}") end\n`).join("") + ASKS.map(n => `function ${n}() p("@${n}") return ${CI.COMMANDS[n].gives === "bool" ? "_n()==1" : "_n()"} end\n`).join("") + code, "lua", f => ["lua5.4", [f]]],
  rust: (code, a) => [`#![allow(warnings)]\nstatic A:[i32;${Math.max(1, a.length)}]=[${a.length ? a : 0}];\nstatic I:std::sync::atomic::AtomicUsize=std::sync::atomic::AtomicUsize::new(0);\nfn _n()->i32{A[I.fetch_add(1,std::sync::atomic::Ordering::SeqCst)]}\n` + ACTS.map(n => `fn ${n}(){println!("@${n}");}\n`).join("") + ASKS.map(n => `fn ${n}()->${CI.COMMANDS[n].gives === "bool" ? "bool" : "i32"}{println!("@${n}");${CI.COMMANDS[n].gives === "bool" ? "_n()==1" : "_n()"}}\n`).join("") + code, "rs", f => ["sh", ["-c", `rustc -o ${f}.bin ${f} && ${f}.bin`]]],
};
const show = r => (r.stdout + (r.status ? "\n!! " + r.stderr.replace(/^Picked up.*\n/gm, "").slice(0, 900) : "")).trimEnd();
let bad = 0, count = 0;
const compare = (name, want, got, file) => { count++; if (want.trim() !== got.trim()) { bad++; if (bad < 4) console.log(`BAD: ${name} (${file})\n--- the game:\n${want.slice(0, 300)}\n--- the real one:\n${got.slice(0, 700)}`); } };
// All answers, and all examples in the texts that can run on an empty field.
const field = Array.from({ length: 9 }, (_, y) => y === 4 ? "....>...." : ".........");
const examples = CI.chapters.filter(c => !c.only).flatMap(c => c.levels.flatMap(l => l.teach.filter(t => t.code).map((t, n) => ({ l: { id: l.id + "-example" + n, solve: t.code }, m: field, n })))).filter(j => { try { play(j.l.solve, "python", field); return true; } catch { return false; } });
const jobs = CI.chapters.filter(c => !c.only).flatMap(c => c.levels.flatMap(l => l.maps.map((m, n) => ({ l, m, n })))).concat(examples);

for (const arg of process.argv.slice(2)) {
  const [lang, tool] = arg.split("="), before = bad; let n0 = count;
  if (real[lang]) for (const { l, m, n } of jobs) {
    const code = CI.translate(l.solve, lang), { log, answers } = play(code, lang, m), [text, ending, run] = real[lang](code, answers), file = `${dir}/${l.id}-${n}.${ending}`;
    fs.writeFileSync(file, text); const [p, a] = run(file); compare(`${l.id} in ${lang}`, log, show(spawnSync(p, a, { encoding: "utf8" })), file);
  }
  if (lang === "java") {   // Processing is Java with less around it. All levels go into one program, because starting Java is slow.
    let text = "import java.util.*;\npublic class All {\nstatic int[] A; static int I;\nstatic int _n(){return A[I++];}\nstatic void println(Object o){System.out.println(o);}\nstatic int[] append(int[] a,int v){int[] b=Arrays.copyOf(a,a.length+1);b[a.length]=v;return b;}\n" + ACTS.map(n => `static void ${CI.camel(n)}(){println("@${n}");}\n`).join("") + ASKS.map(n => `static ${CI.COMMANDS[n].gives === "bool" ? "boolean" : "int"} ${CI.camel(n)}(){println("@${n}");return ${CI.COMMANDS[n].gives === "bool" ? "_n()==1" : "_n()"};}\n`).join("");
    const main = [], want = [];
    jobs.forEach(({ l, m }, i) => { let code = CI.translate(l.solve, "processing"); const { log, answers } = play(code, "processing", m); if (!/void setup/.test(code)) code = `void setup() {\n${code}\n}`; text += `static class L${i} {\n${code.replace(/^(\w[\w\[\]]* \w+\(.*\) \{)$/gm, "static $1")}\n}\n`; main.push(`A=new int[]{${answers}};I=0;L${i}.setup();println("=====");`); want.push(log); });
    fs.writeFileSync(dir + "/All.java", text + `public static void main(String[] a){${main.join("\n")}}\n}\n`);
    const r = spawnSync("sh", ["-c", `cd ${dir} && javac -nowarn All.java && java All`], { encoding: "utf8" }), got = show(r).split(/^=====$/m).map(s => s.trim());
    jobs.forEach(({ l }, i) => compare(`${l.id} in Processing`, want[i], got[i] ?? show(r), "All.java"));
  }
  if (lang === "gdscript") {   // One small Godot project with one script for each level.
    fs.mkdirSync(dir + "/godot", { recursive: true }); fs.writeFileSync(dir + "/godot/project.godot", "config_version=5\n");
    fs.writeFileSync(dir + "/godot/base.gd", `extends RefCounted\nvar A := []\nfunc _n(): return A.pop_front()\n` + ACTS.map(n => `func ${n}(): print("@${n}")\n`).join("") + ASKS.map(n => `func ${n}():\n\tprint("@${n}")\n\treturn ${CI.COMMANDS[n].gives === "bool" ? "_n() == 1" : "_n()"}\n`).join(""));
    const want = jobs.map(({ l, m }, i) => { const code = CI.translate(l.solve, "gdscript"), { log, answers } = play(code, "gdscript", m); fs.writeFileSync(`${dir}/godot/l${i}.gd`, 'extends "res://base.gd"\n' + code + "\n"); fs.writeFileSync(`${dir}/godot/a${i}.txt`, answers.join(",")); return log; });
    fs.writeFileSync(dir + "/godot/main.gd", `extends SceneTree\nfunc _init():\n\tfor i in ${jobs.length}:\n\t\tvar o = load("res://l%d.gd" % i).new()\n\t\tfor n in FileAccess.get_file_as_string("res://a%d.txt" % i).split(",", false): o.A.append(int(n))\n\t\to._ready()\n\t\tprint("=====")\n\tquit()\n`);
    const r = spawnSync(tool, ["--headless", "--path", dir + "/godot", "-s", "main.gd"], { encoding: "utf8" }), got = r.stdout.slice(r.stdout.indexOf("\n\n") + 2).split(/^=====$/m).map(s => s.trim());
    jobs.forEach(({ l }, i) => compare(`${l.id} in GDScript`, want[i], got[i] ?? r.stderr.slice(0, 500), `godot/l${i}.gd`));
  }
  console.log(`${lang}: ${count - n0} programs, ${bad - before} differ`);
}
console.log(bad ? "BAD" : "ok"); process.exit(bad ? 1 : 0);
