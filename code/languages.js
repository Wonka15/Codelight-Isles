// 🟢 HOW IT WORKS: what is special about each language. The other files in code/ ask here, so most of them don't care which language it is.
// 🟣 BEGINNER TIP: `about` is shown in the game when you choose a language. You can change those words.
// 🔴 DEBUG: a word isn't known in one language? Look at `words` (built into the language) and at `robot` (camelCase or snake_case).
"use strict";
(function (CI) {
  const pyWords = "if elif else for in while break continue pass def return True False None and or not is import from class lambda global del with as try except finally raise yield assert".split(" ");
  CI.languages = {
    python: { name: "Python", file: "wick.py", blocks: "indent", comment: "#", camel: false, words: pyWords, yes: "True", no: "False", nothing: "None", about: "Short and easy to read. For everything from small helpers to AI." },
    gdscript: { name: "GDScript", file: "wick.gd", blocks: "indent", comment: "#", camel: false, words: "if elif else for in while break continue pass func return true false null and or not var const extends class_name signal self static await match enum preload void".split(" "), yes: "true", no: "false", nothing: "null", about: "The language of Godot, a free engine for games. A close relative of Python." },
    lua: { name: "Lua", file: "wick.lua", blocks: "end", comment: "--", camel: false, words: "if then elseif else for in while do end break function return local true false nil and or not repeat until goto".split(" "), yes: "true", no: "false", nothing: "nil", about: "Tiny and fast. Many games use it for their mods and levels." },
    processing: { name: "Processing", file: "wick.pde", blocks: "brace", comment: "//", camel: true, semi: true, words: "if else for while break continue return true false null void int float String boolean new class public static final double char byte long short switch case do private protected this super import package try catch throw interface extends implements abstract".split(" "), yes: "true", no: "false", nothing: "null", about: "Made for drawing with code. It is Java, only friendlier." },
    rust: { name: "Rust", file: "main.rs", blocks: "brace", comment: "//", camel: false, semi: true, words: "if else for in while loop break continue fn return true false let mut const as struct impl pub use match ref move".split(" "), yes: "true", no: "false", nothing: "None", about: "Strict, very fast and very safe. It finds many mistakes before the program starts." },
    swift: { name: "Swift", file: "main.swift", blocks: "brace", comment: "//", camel: true, words: "if else for in while repeat break continue func return true false nil let var class struct switch case guard import".split(" "), yes: "true", no: "false", nothing: "nil", about: "For apps on iPhone, iPad and Mac." },
  };

  // turn_left becomes turnLeft in languages that write names this way.
  CI.camel = name => name.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
  CI.snake = name => name.replace(/[A-Z]/g, c => "_" + c.toLowerCase());
  CI.nameIn = (name, lang) => CI.languages[lang].camel ? CI.camel(name) : name;

  // A mistake in the code of the player: words that help, and the line where it is.
  CI.Oops = class extends Error { constructor(words, line) { super(words); this.line = line; } };
})(globalThis.CI ??= {});
