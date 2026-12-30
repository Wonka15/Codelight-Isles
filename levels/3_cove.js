// 🟢 HOW IT WORKS: chapter 3, names for values, numbers and texts.
"use strict";
CI.chapter({
  id: "cove", name: "Number Cove", about: "Variables", look: "beach",
  story: "In this cove the signs have numbers. They change every night. So your program can't know them. It has to read them, and remember them.",
  levels: [
    { title: "Wick can talk", goal: "Print: Hello, harbor!", maps: [[">O"]], say: [["Hello, harbor!"]],
      teach: ["Programs can write texts. A text stands in quotes:", { code: "print(\"Good morning\")" }, "Without the quotes, the computer thinks it is a command or a name.", "{lang:rust}In Rust there is an exclamation mark behind println.{/lang}"],
      start: "print(\"Hello\")", solve: "print(\"Hello, harbor!\")", hints: ["Every letter counts, also the comma and the ! at the end."] },
    { title: "A name for a number", goal: "Light the lamp, then print how many steps it took.", maps: [[">....o"]], say: [["5"]],
      teach: ["A variable is a name for a value. Write the name instead of the number:", { code: "steps = 3\nprint(steps)" }, "{lang:gdscript}In GDScript a new variable starts with var.{/lang}{lang:lua}In Lua a new variable starts with local.{/lang}{lang:processing}In Processing a new variable starts with its type. int means whole number.{/lang}{lang:rust}In Rust a new variable starts with let.{/lang}{lang:swift}In Swift let makes a value that never changes, and var one that can.{/lang}"],
      start: "steps = 3\nfor i in range(steps):\n    walk()\nlight()\nprint(steps)", solve: "steps = 5\nfor i in range(steps):\n    walk()\nlight()\nprint(steps)", hints: ["Change only the number behind steps. It is used at two places."] },
    { title: "The sign knows", goal: "Read the sign, walk that far, and light the lamp. There are two islands!", maps: [[">3..o"], [">5....o"]],
      teach: ["read_sign() gives you the number on the sign where Wick stands. Keep it in a variable:", { code: "number = read_sign()" }, "Your program must work on both islands, and their numbers are different."],
      start: "walk()\nnumber = read_sign()\nfor i in range(3):\n    walk()\nlight()", solve: "walk()\nnumber = read_sign()\nfor i in range(number):\n    walk()\nlight()", hints: ["The loop must go around as often as the sign says.", "Put the name number into range( )."] },
    { title: "Adding up", goal: "Add the numbers of all three signs and print the sum.", maps: [[">241"], [">563"]], say: [["7"], ["14"]],
      teach: ["A variable can change. This line takes the old value, adds 3, and keeps the result:", { code: "total = 0\ntotal = total + 3" }, "Shorter:", { code: "total = 0\ntotal += 3" }, "{lang:rust}Values that change need let mut. mut is short for mutable.{/lang}"],
      start: "total = 0\nfor i in range(3):\n    walk()\nprint(total)", solve: "total = 0\nfor i in range(3):\n    walk()\n    total += read_sign()\nprint(total)", hints: ["At each sign, add read_sign() to total.", "Adding belongs into the loop, printing comes after it."] },
    { title: "Nice words", goal: "Take the gems and print, for example: I found 3 gems", maps: [[">***"]], say: [["I found 3 gems"]],
      teach: ["You can put a value into a text:", { code: "name = \"Wick\"\nprint(f\"My name is {name}\")" }, "{lang:python}The f in front of the quotes makes it work.{/lang}{lang:gdscript}%s is the place for the value. It comes after the % sign.{/lang}{lang:lua}Two dots join texts.{/lang}{lang:processing}+ joins texts.{/lang}{lang:rust}{ } is the place for the value.{/lang}"],
      start: "gems = 0\nfor i in range(3):\n    walk()\n    grab()\nprint(gems)", solve: "gems = 0\nfor i in range(3):\n    walk()\n    grab()\n    gems += 1\nprint(f\"I found {gems} gems\")", hints: ["First count: gems must become 1 more, every time Wick takes one.", "Then print a text with gems in its middle."] },
    { title: "The lost number", goal: "Find the bug. The sum should be right on both islands.", maps: [[">123"], [">234"]], say: [["6"], ["9"]], fix: true,
      teach: ["This program should add the three signs. It runs without a complaint, but the answer is wrong. Such bugs are the sneaky ones.", "Look at the values under the code while it runs."],
      start: "total = 0\nfor i in range(3):\n    walk()\n    total = read_sign()\nprint(total)", solve: "total = 0\nfor i in range(3):\n    walk()\n    total += read_sign()\nprint(total)", hints: ["What happens to the old total, when the new number comes?"] },
  ],
});
