// 🟢 HOW IT WORKS: loads the game without a screen, for the tests. The page loads the same files with <script> tags in index.html.
"use strict";
const FILES = ["code/languages", "code/tokens", "code/parse", "code/statements_indent", "code/statements_brace", "code/run", "code/translate", "game/world", "levels/_start", "levels/1_harbor", "levels/2_reef", "levels/3_cove", "levels/4_forest", "levels/5_dunes", "levels/6_workshop", "levels/7_cliffs", "levels/8_tower", "levels/9_labs", "game/labs"];
for (const f of FILES) require("../" + f + ".js");
module.exports = globalThis.CI; module.exports.FILES = FILES;
