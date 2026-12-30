#!/bin/sh
# 🟢 HOW IT WORKS: a robot opens the page in Chrome and really plays: writes code, presses Run, uses hints, workshops and the other languages.   sh tests/page.sh
# 🔴 DEBUG: "BAD" says which step went wrong. On another computer:  CHROME=chromium sh tests/page.sh
cd "$(dirname "$0")/.." || exit 1
node - <<'JS'
const fs = require("fs");
const before = `<script>localStorage.removeItem("codelight"); addEventListener("error", e => { (window.errors ||= []).push(e.message); }); addEventListener("unhandledrejection", e => { (window.errors ||= []).push(String(e.reason?.stack || e.reason)); }); window.asked = []; window.claude = { use: async n => n === "sample" ? async p => { asked.push(p); return { text: "Look at line 1. <b>What</b> is ahead?" }; } : null };</script>`;
const after = `<script>(async () => {
  const bad = [], $ = id => document.getElementById(id), wait = ms => new Promise(r => setTimeout(r, ms)), check = (what, ok, more = "") => { if (!ok) bad.push(what + " " + more); };
  const write = t => { $("edit").value = t; $("edit").dispatchEvent(new Event("input")); }, find = id => CI.chapters.flatMap(c => c.levels).find(l => l.id === id);
  const lamp = id => { const [c, n] = id.split("-"), i = CI.chapters.findIndex(x => x.id === c); document.querySelectorAll(".chapter")[i].querySelectorAll(".lamps button")[n - 1].click(); };
  const until = async (f, ms = 60000) => { const t = Date.now(); while (!f() && Date.now() - t < ms) await wait(50); return f(); };
  check("starts with the islands", document.querySelectorAll(".chapter").length === CI.chapters.length);
  for (let i = 0; i < 3; i++) $("speed").click(); $("speed").click(); $("speed").click(); $("speed").click();
  $("go").click(); await wait(100); check("opens the first level", $("title").textContent === "First light"); check("shows the lesson first", !$("learn").hidden && $("code").hidden);
  $("run").click(); await until(() => $("run").textContent === "Run"); check("says what is missing", /One lamp is still dark/.test($("message").textContent), $("message").textContent);
  write("walk()\\nwalk()\\nwalk()"); $("run").click(); await until(() => $("run").textContent === "Run"); check("falls into the water", /Line 3:.*Splash/.test($("message").textContent), $("message").textContent);
  $("ask").click(); await wait(50); check("Claude helps, as plain text", /<b>What/.test($("message").textContent) && !$("message").querySelector("b + b") && asked[0].includes("Splash"));
  write("wal()"); $("run").click(); await wait(300); check("a wrong name", /Did you mean walk\\(\\)/.test($("message").textContent), $("message").textContent);
  $("hint").click(); check("a hint", /two steps away/.test($("message").textContent)); $("hint").click(); $("hint").click(); check("one answer", $("card").open && /One answer/.test($("card").textContent)); $("card").close();
  $("edit").focus(); write(""); for (const n of [0, 0, 1]) { $("chips").children[n].click(); } check("words to tap", $("edit").value === "walk()\\nwalk()\\nlight()", JSON.stringify($("edit").value));
  $("run").click(); await until(() => $("card").open); check("won", $("card").open); check("shows six languages", document.querySelectorAll(".langs button").length === 6); document.querySelectorAll(".langs button")[4].click(); check("the answer in Rust", /fn main/.test($("cardIn").querySelector("pre").textContent));
  $("cardIn").querySelector("button.main").click(); await wait(50); check("the next level", $("title").textContent === "Around the corner"); $("toMap").click(); check("the lamp is on", document.querySelector(".lamps button").className === "on");
  for (const [id, g] of [["cove-4", "rust"], ["forest-3", "lua"], ["workshop-4", "swift"], ["cliffs-4", "processing"], ["dunes-5", "gdscript"]]) {
    $("language").value = g; $("language").dispatchEvent(new Event("change")); lamp(id); await wait(50); write(CI.translate(find(id).solve, g)); $("run").click(); await until(() => $("card").open || !$("message").hidden && $("run").textContent === "Run"); check(id + " in " + g, $("card").open, $("message").textContent); $("card").close(); $("toMap").click();
  }
  for (const id of ["godot-1", "godot-2", "godot-3", "draw-1", "draw-3", "draw-4", "draw-5"]) { lamp(id); await wait(50); $("run").click(); await until(() => $("run").textContent === "Run", 20000); check(id + ": the start doesn't win", !$("card").open && !$("message").hidden, $("message").textContent); write(find(id).solve); $("run").click(); await until(() => $("card").open || (!$("message").hidden && $("run").textContent === "Run"), 20000); check(id, $("card").open, $("message").textContent); $("card").close(); $("toMap").click(); }
  lamp("godot-3"); write("extends Sprite2D\\nfunc _process(delta):\\n\\tposition.x += 170.0 / 60.0"); $("run").click(); await until(() => $("run").textContent === "Run" && !$("message").hidden, 20000); check("forgot delta", /30 pictures a second/.test($("message").textContent), $("message").textContent); $("toMap").click();
  $("language").value = "python"; $("language").dispatchEvent(new Event("change")); lamp("dunes-6"); $("run").click(); await until(() => $("run").textContent === "Run", 90000); check("stops an endless loop", /never stops/.test($("message").textContent), $("message").textContent);
  $("over").click(); $("tabLearn").click(); $("tabCode").click(); write('x = "' + "long ".repeat(30) + '"'); check("long lines stay together", $("edit").clientWidth >= $("paint").offsetWidth - 1 && $("edit").scrollWidth <= $("edit").clientWidth + 1, $("edit").clientWidth + " " + $("edit").scrollWidth); write('print(“hi”)'); check("curly quotes become straight", $("edit").value === 'print("hi")', $("edit").value); check("no sideways scroll", document.documentElement.scrollWidth <= innerWidth, document.documentElement.scrollWidth); check("the buttons fit into one line", $("run").getBoundingClientRect().top === $("tabCode").parentNode.getBoundingClientRect().top || innerWidth > 800 || Math.abs($("run").getBoundingClientRect().top - $("tabCode").getBoundingClientRect().top) < 9);
  check("no errors", !window.errors && !CI.crashes, String(window.errors) + CI.crashes); document.title = "RESULT " + (bad.length ? "BAD: " + bad.join(" | ") : "ok");
})().catch(e => { document.title = "RESULT BAD " + e.stack; });</script>`;
fs.writeFileSync("page-test.html", fs.readFileSync("index.html", "utf8").replace(/(<body[^>]*>)/, "$1" + before).replace("</body>", after + "</body>"));
JS
# The third round has no 3D graphics, like some old devices.
for size in 390,844 1280,800 400,800; do
  no3d=; [ $size = 400,800 ] && no3d=--disable-3d-apis
  port=$((9300 + $$ % 500 + ${size%,*})); "${CHROME:-google-chrome}" --headless=new $no3d --no-sandbox --use-angle=swiftshader --enable-unsafe-swiftshader --allow-file-access-from-files --autoplay-policy=no-user-gesture-required --user-data-dir=/tmp/codelight-chrome-$$-${size%,*} --remote-debugging-port=$port --window-size=$size "file://$PWD/page-test.html" > /dev/null 2>&1 &
  node -e '(async () => { const t = Date.now(); while (Date.now() - t < 280000) { try { const p = (await (await fetch("http://127.0.0.1:" + process.argv[1] + "/json/list")).json()).find(p => p.title.startsWith("RESULT")); if (p) { console.log(process.argv[2] + ":" + p.title.slice(6)); return; } } catch {} await new Promise(r => setTimeout(r, 500)); } console.log(process.argv[2] + ": BAD, it took too long"); })()' $port $size
  kill $!; wait $! 2> /dev/null; rm -rf /tmp/codelight-chrome-$$-${size%,*}
done
rm -f page-test.html
