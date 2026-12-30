// 🟢 HOW IT WORKS: chapter 2, loops that count.
"use strict";
CI.chapter({
  id: "reef", name: "Loop Reef", about: "Repeating with for", look: "reef",
  story: "The reef is long, and always the same. Writing the same line twenty times is boring. Programmers are lazy in a clever way: they let the computer repeat.",
  levels: [
    { title: "The long pier", goal: "Walk to the end with a loop, and light the lamp.", maps: [[">.....o"]],
      teach: ["A loop repeats lines. This one walks three times:", { code: "for i in range(3):\n    walk()" }, "Everything that belongs to the loop stands further to the right. What stands at the left again comes after the loop.", "{lang:lua}Lua ends the loop with the word end.{/lang}{lang:brace}In this language the curly brackets { } show what belongs to the loop.{/lang}"],
      start: "for i in range(3):\n    walk()\nlight()", solve: "for i in range(6):\n    walk()\nlight()", hints: ["Count the steps to the lamp.", "There are six steps. Change only the number."] },
    { title: "Stairs", goal: "Climb the stairs to the lamp.", maps: [["   .o", "  ..", " ..", "..", "^"]],
      teach: ["A loop can hold more than one line. Look for the piece that comes again and again."],
      start: "for i in range(4):\n    walk()\n    turn_right()\n", solve: "for i in range(4):\n    walk()\n    turn_right()\n    walk()\n    turn_left()\nlight()", hints: ["One stair is: walk, turn right, walk, turn left.", "At the end of the loop, Wick must look the same way as at its start."] },
    { title: "Chain of lights", goal: "Light all five lamps.", maps: [[">ooooo"]],
      teach: ["Now every step has a lamp. What belongs into the loop?"],
      start: "for i in range(5):\n    walk()\n", solve: "for i in range(5):\n    walk()\n    light()", hints: ["light() must be repeated too, so it stands inside of the loop."] },
    { title: "Around the lagoon", goal: "Light the lamp in every corner.", maps: [["o..o", ".  .", ".  .", "^..o"]],
      teach: ["A loop can stand inside of another loop. The inner one runs completely, every time the outer one goes around.", { code: "for side in range(2):\n    for i in range(3):\n        walk()\n    turn_right()" }],
      start: "for side in range(3):\n    walk()\n    light()\n    turn_right()", solve: "for side in range(3):\n    for i in range(3):\n        walk()\n    light()\n    turn_right()", hints: ["Every side is three steps long. walk() needs its own loop.", "First walk three times, then light, then turn right. All of this three times."] },
    { title: "One too few", goal: "Find the bug.", maps: [[">.o.o.o"]], fix: true,
      teach: ["The most famous bug of all: a loop that goes around once too often, or not often enough."],
      start: "for i in range(2):\n    walk()\n    walk()\n    light()", solve: "for i in range(3):\n    walk()\n    walk()\n    light()", hints: ["How many lamps are there? And how often does the loop go around?"] },
  ],
});
