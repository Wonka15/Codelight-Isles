// 🟢 HOW IT WORKS: chapter 6, own functions.
"use strict";
CI.chapter({
  id: "workshop", name: "Old Workshop", about: "Your own functions", look: "stone",
  story: "In the old workshop, tools hang on the walls. Every tool does one job, and has a name. You can build such tools for Wick: new commands that he learns from you.",
  levels: [
    { title: "A new command", goal: "Teach Wick next_lamp(), and use it to light all lamps.", maps: [[">.o.o.o"]],
      teach: ["A function is a list of commands with a name. First you write what it does, then you can use it as often as you like:", { code: "def turn_around():\n    turn_left()\n    turn_left()\n\nturn_around()" }, "Writing the function does nothing yet. Only its name with brackets starts it.", "{lang:gdscript}In Godot, the program starts at _ready(). Your own functions stand next to it.{/lang}{lang:rust}In Rust, the program starts at main(). Your own functions stand next to it.{/lang}{lang:processing}As soon as there are functions, Processing starts at setup().{/lang}"],
      start: "def next_lamp():\n    walk()\n    light()\n\nnext_lamp()\nnext_lamp()\nnext_lamp()", solve: "def next_lamp():\n    walk()\n    walk()\n    light()\n\nnext_lamp()\nnext_lamp()\nnext_lamp()", hints: ["The next lamp is always two steps away."] },
    { title: "How far?", goal: "Use go() with the right numbers to reach the lamp.", maps: [["....o", ".", ".", "^"]],
      teach: ["A function can get a value. The name in its brackets stands for it:", { code: "def go(steps: int):\n    for i in range(steps):\n        walk()\n\ngo(2)" }, "go(2) walks two steps, go(7) walks seven.", "{lang:python}: int says that steps is a whole number. Python doesn't need it, but it helps people who read the code.{/lang}{lang:rust}i32 is a whole number. Rust always wants to know the type.{/lang}{lang:swift}Int is a whole number. The _ means: no name needed when you call it.{/lang}"],
      start: "def go(steps: int):\n    for i in range(steps):\n        walk()\n\ngo(1)\nturn_right()\ngo(1)\nlight()", solve: "def go(steps: int):\n    for i in range(steps):\n        walk()\n\ngo(3)\nturn_right()\ngo(4)\nlight()", hints: ["Three steps up, then four to the right."] },
    { title: "Something comes back", goal: "Print two times the sign's number.", maps: [[">4"], [">7"]], say: [["8"], ["14"]],
      teach: ["return gives a value back to the place where the function was called:", { code: "def plus_one(n: int) -> int:\n    return n + 1\n\nprint(plus_one(4))" }, "This prints 5."],
      start: "def twice(n: int) -> int:\n    return n\n\nwalk()\nprint(twice(read_sign()))", solve: "def twice(n: int) -> int:\n    return n * 2\n\nwalk()\nprint(twice(read_sign()))", hints: ["Times is written with a star: *"] },
    { title: "Tools make tools", goal: "Light the lamps in all three corners.", maps: [["o...o", ".   .", ".   .", ".   .", "^...o"]],
      teach: ["Functions can use other functions. Small tools become bigger tools. All large programs are built like this."],
      start: "def go(steps: int):\n    for i in range(steps):\n        walk()\n\ndef side(steps: int):\n    go(steps)\n\nfor i in range(3):\n    side(4)", solve: "def go(steps: int):\n    for i in range(steps):\n        walk()\n\ndef side(steps: int):\n    go(steps)\n    light()\n    turn_right()\n\nfor i in range(3):\n    side(4)", hints: ["What must happen at the end of every side? Put it into side()."] },
    { title: "Yes or no", goal: "Print yes when both numbers are the same, and no when they are not.", maps: [[">33"], [">35"]], say: [["yes"], ["no"]],
      teach: ["A function can also answer a question. Then it gives back yes or no:", { code: "def is_big(n: int) -> bool:\n    return n > 100\n\nif is_big(500):\n    print(\"Wow\")" }, "This is how can_walk() and is_dark() are made."],
      start: "def same(a: int, b: int) -> bool:\n    return a > b\n\nwalk()\nfirst = read_sign()\nwalk()\nsecond = read_sign()\nif same(first, second):\n    print(\"yes\")\nelse:\n    print(\"no\")", solve: "def same(a: int, b: int) -> bool:\n    return a == b\n\nwalk()\nfirst = read_sign()\nwalk()\nsecond = read_sign()\nif same(first, second):\n    print(\"yes\")\nelse:\n    print(\"no\")", hints: ["The question inside of the function is wrong. When are two numbers the same?"] },
    { title: "Wrong tool", goal: "Find the bug.", maps: [["..o", ".", "^"]], fix: true,
      teach: ["Bugs like to hide inside of functions. Then they appear at every place where the function is used."],
      start: "def turn_and_go(steps: int):\n    for i in range(steps):\n        walk()\n    turn_right()\n\nwalk()\nwalk()\nturn_and_go(2)\nlight()", solve: "def turn_and_go(steps: int):\n    turn_right()\n    for i in range(steps):\n        walk()\n\nwalk()\nwalk()\nturn_and_go(2)\nlight()", hints: ["What does the name of the function promise? In which order?"] },
  ],
});
