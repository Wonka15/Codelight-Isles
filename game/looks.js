// 🟢 HOW IT WORKS: how each chapter looks: colors of the ground, the water and the sky, and what grows on the little islands around.
// 🟣 BEGINNER TIP: change a color and look at the chapter again. `things` are names from art/models.js.
"use strict";
(function (CI) {
  CI.looks = {
    beach: { top: "#e9cf95", path: "#f6e5b8", under: "#a98a63", water: "#1f6f8f", night: ["#131c3a", "#2d3c66"], day: ["#8fd0e6", "#fbe3b4"], things: ["palm", "palm", "rock", "crab", "barrel", "anchor", "house", "boat"] },
    reef: { top: "#e6b9a0", path: "#fbe0cf", under: "#9b6a6e", water: "#127a86", night: ["#10243a", "#23556a"], day: ["#8be0dc", "#ffe0c2"], things: ["rock", "crystal", "crab", "palm", "boat", "mossrock", "chest"] },
    forest: { top: "#7dae55", path: "#cfa877", under: "#7a6048", water: "#24606f", night: ["#101f2c", "#274a4c"], day: ["#a9dcd2", "#f8efc0"], things: ["tree", "pine", "birch", "mushroom", "stump", "bush", "flower", "tent"] },
    desert: { top: "#e2b26b", path: "#f5d79a", under: "#a87546", water: "#2d6c8a", night: ["#1b1836", "#5a3a5e"], day: ["#8cc9e8", "#ffd9a0"], things: ["cactus", "cactus", "rock", "ruins", "tent", "campfire"] },
    stone: { top: "#a3a6b0", path: "#d3cfc4", under: "#6b6a78", water: "#2a5674", night: ["#161a30", "#3c3f60"], day: ["#a6c8e4", "#f6e2c6"], things: ["gear", "crate", "barrel", "windmill", "house", "gear", "pine"] },
    mountain: { top: "#dfe9ef", path: "#b9b4b4", under: "#7c7f90", water: "#265a80", night: ["#111b38", "#3b5580"], day: ["#a3d3f2", "#fdeedd"], things: ["snowpine", "snowpine", "rock", "crystal", "mountain", "house"] },
    storm: { top: "#6f7a86", path: "#a8a79c", under: "#444a5a", water: "#1c3f5a", night: ["#0c1122", "#232c48"], day: ["#8fbfe0", "#ffe6b0"], things: ["rock", "mossrock", "pine", "barrel", "boat", "ruins"] },
  };
})(globalThis.CI ??= {});
