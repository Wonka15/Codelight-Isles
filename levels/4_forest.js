// 🟢 HOW IT WORKS: chapter 4, questions with if.
"use strict";
CI.chapter({
  id: "forest", name: "Fork Forest", about: "Decisions with if", look: "forest",
  story: "Someone was here before you: some lamps are already on. And light() is only a switch. Press it on a lamp that is on, and it goes out.",
  levels: [
    { title: "Only the dark ones", goal: "Light only the dark lamps.", maps: [[">oOoO"], [">OOoo"]],
      teach: ["An if asks a question. Only when the answer is yes, the lines below run:", { code: "if is_dark():\n    light()" }, "is_dark() asks: is there a dark lamp where Wick stands?"],
      start: "for i in range(4):\n    walk()\n    light()", solve: "for i in range(4):\n    walk()\n    if is_dark():\n        light()", hints: ["Put the question in front of light().", "if, walk and light are all inside of the loop. light() is inside of the if too."] },
    { title: "Or else", goal: "Follow the way to the lamp.", maps: [["...o", ".", "^"]],
      teach: ["else says what happens when the answer is no:", { code: "if can_walk():\n    walk()\nelse:\n    turn_right()" }, "can_walk() asks: is there ground ahead?"],
      start: "for i in range(6):\n    walk()\nlight()", solve: "for i in range(6):\n    if can_walk():\n        walk()\n    else:\n        turn_right()\nlight()", hints: ["Five steps and one turn make six things to do.", "Every time: can Wick walk? Then walk. Else turn right."] },
    { title: "The signpost", goal: "1 means left, 2 means right. Every other number means straight on.", maps: [["  o  ", "  .  ", ">.1..", "  .  ", "  O  "], ["  O  ", "  .  ", ">.2..", "  .  ", "  o  "], ["  O  ", "  .  ", ">.3.o", "  .  ", "  O  "]],
      teach: ["Two == ask if things are the same. With elif you can ask more questions, one after the other:", { code: "number = 7\nif number == 1:\n    print(\"one\")\nelif number == 2:\n    print(\"two\")\nelse:\n    print(\"many\")" }, "One = puts a value into a name. Two == compare. Mixing them up happens to everybody."],
      start: "walk()\nwalk()\nnumber = read_sign()\nif number == 1:\n    turn_left()\nwalk()\nwalk()\nlight()", solve: "walk()\nwalk()\nnumber = read_sign()\nif number == 1:\n    turn_left()\nelif number == 2:\n    turn_right()\nwalk()\nwalk()\nlight()", hints: ["The left side works already. Add the question for 2.", "For straight on, Wick doesn't have to do anything."] },
    { title: "Big or small", goal: "Print big for numbers over 5, and small for the others.", maps: [[">384"], [">695"]], say: [["small", "big", "small"], ["big", "big", "small"]],
      teach: ["Numbers can be compared:", { code: "a = 3\nb = 5\nprint(a < b)\nprint(a > b)\nprint(a >= 3)" }, "< is smaller, > is bigger, >= is bigger or the same."],
      start: "for i in range(3):\n    walk()\n    number = read_sign()\n    print(\"small\")", solve: "for i in range(3):\n    walk()\n    number = read_sign()\n    if number > 5:\n        print(\"big\")\n    else:\n        print(\"small\")", hints: ["5 is not over 5, so it is small.", "Ask: if number > 5"] },
    { title: "Two questions at once", goal: "Take the gem and light the lamps, without falling into the water.", maps: [["..o*", ".  .", "^  o"], ["*o..", ".  o", "^  ."]],
      teach: ["and wants both answers to be yes. or is happy with one. not turns the answer around:", { code: "if gem_here() or is_dark():\n    print(\"Here is something!\")\nif not can_walk():\n    turn_right()" }],
      start: "for i in range(7):\n    if can_walk():\n        walk()\n", solve: "for i in range(7):\n    if not can_walk():\n        turn_right()\n    walk()\n    if gem_here():\n        grab()\n    if is_dark():\n        light()", hints: ["Before each step: if Wick can't walk, he turns right.", "After each step he looks for a gem, and then for a dark lamp. These are two questions, not one with else."] },
    { title: "Upside down", goal: "Find the bug.", maps: [[">OoO"], [">ooO"]], fix: true,
      teach: ["Somebody wrote this program late at night."],
      start: "for i in range(3):\n    walk()\n    if not is_dark():\n        light()", solve: "for i in range(3):\n    walk()\n    if is_dark():\n        light()", hints: ["Read the question aloud: if it is NOT dark, press the switch."] },
  ],
});
