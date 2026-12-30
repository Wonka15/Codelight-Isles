// 🟢 HOW IT WORKS: chapter 5, loops that go on as long as something is true.
"use strict";
CI.chapter({
  id: "dunes", name: "Endless Dunes", about: "Repeating with while", look: "desert",
  story: "The wind moves the dunes. Today the way is long, tomorrow it is short. Counting doesn't help here. Wick has to go on until he arrives.",
  levels: [
    { title: "Until the end", goal: "Walk to the end of the way, however long it is.", maps: [[">...o"], [">......o"]],
      teach: ["while repeats as long as the answer is yes:", { code: "while can_walk():\n    walk()" }, "for is good when you know how often. while is good when you know until when."],
      start: "walk()\nwalk()\nlight()", solve: "while can_walk():\n    walk()\nlight()", hints: ["As long as Wick can walk, he walks. Then he lights the lamp."] },
    { title: "Not the end", goal: "Stop at the first lamp. The way goes on, but there is nothing.", maps: [[">..o..."], [">....o."]],
      teach: ["Turn the question around with not:", { code: "while not is_dark():\n    walk()" }, "Say it aloud: while there is no dark lamp here, walk."],
      start: "while can_walk():\n    walk()\nlight()", solve: "while not is_dark():\n    walk()\nlight()", hints: ["The question of the loop is wrong. Wick should stop when he stands at a dark lamp."] },
    { title: "Countdown", goal: "Print 5, 4, 3, 2, 1 and then: Light!", maps: [["^"]], say: [["5", "4", "3", "2", "1", "Light!"]],
      teach: ["A while loop can count too. But then you must change the number yourself:", { code: "n = 3\nwhile n > 0:\n    print(n)\n    n -= 1" }, "Forget the last line, and the loop never ends."],
      start: "n = 5\nwhile n > 0:\n    print(n)\n    n -= 2\nprint(\"Light!\")", solve: "n = 5\nwhile n > 0:\n    print(n)\n    n -= 1\nprint(\"Light!\")", hints: ["The number goes down in steps that are too big."] },
    { title: "Along the coast", goal: "Follow the way to the lamp. All turns go to the right.", maps: [["....", ".  .", ".  .", "^ o."], [".....", ".   .", "^   o"]],
      teach: ["Now if and while together. In every round, Wick does one thing: walk, or turn."],
      start: "while not is_dark():\n    walk()\nlight()", solve: "while not is_dark():\n    if can_walk():\n        walk()\n    else:\n        turn_right()\nlight()", hints: ["You know this if and else from Fork Forest.", "Put the question can_walk() inside of the loop."] },
    { title: "Gem trail", goal: "Take all gems on the way, count them and print the number. Then light the lamp.", maps: [[">*.*o"], [">.***.*o"]], say: [["2"], ["4"]],
      teach: ["Everything you know so far, in one program: a counter, a loop and a question."],
      start: "gems = 0\nwhile can_walk():\n    walk()\n\nlight()\nprint(gems)", solve: "gems = 0\nwhile can_walk():\n    walk()\n    if gem_here():\n        grab()\n        gems += 1\nlight()\nprint(gems)", hints: ["After each step, ask if there is a gem.", "When there is one, take it, and make gems one bigger."] },
    { title: "It never stops", goal: "Find the bug.", maps: [["^"]], say: [["3", "2", "1", "Go!"]], fix: true,
      teach: ["A loop that never ends is called an endless loop. Every programmer has made one. The game stops it for you."],
      start: "n = 3\nwhile n > 0:\n    print(n)\nn -= 1\nprint(\"Go!\")", solve: "n = 3\nwhile n > 0:\n    print(n)\n    n -= 1\nprint(\"Go!\")", hints: ["Which lines belong to the loop? Look at where they start.", "n gets smaller only after the loop. But the loop waits for a smaller n."] },
  ],
});
