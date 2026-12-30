// 🟢 HOW IT WORKS: chapter 7, lists.
"use strict";
CI.chapter({
  id: "cliffs", name: "Chain Cliffs", about: "Lists", look: "mountain",
  story: "High up on the cliffs, many things hang on one long chain. In a program this is called a list: many values, one name.",
  levels: [
    { title: "Good morning, everybody", goal: "Greet all four friends, like this: Hello Ada", maps: [["^"]], say: [["Hello Ada", "Hello Ben", "Hello Mia", "Hello Zoe"]],
      teach: ["A list keeps many values in a row. for takes them out, one after the other:", { code: "colors = [\"red\", \"green\", \"blue\"]\nfor color in colors:\n    print(color)" }, "{lang:lua}Lua makes lists with { } and goes through them with ipairs.{/lang}{lang:processing}In Processing the type has [ ] behind it, and the values stand in { }.{/lang}{lang:rust}The & means: only borrow the list. So you can still use it later.{/lang}"],
      start: "friends = [\"Ada\", \"Ben\", \"Mia\"]\nfor friend in friends:\n    print(f\"Hello {friend}\")", solve: "friends = [\"Ada\", \"Ben\", \"Mia\", \"Zoe\"]\nfor friend in friends:\n    print(f\"Hello {friend}\")", hints: ["Zoe is not in the list yet. Between two values comes a comma."] },
    { title: "The travel plan", goal: "The list says how far it is to each lamp. Light all of them.", maps: [[">.oo..o"]],
      teach: ["Numbers fit into lists too. This plan says: two steps, then one, then three.", { code: "plan = [2, 1, 3]\nfor steps in plan:\n    print(steps)" }],
      start: "plan = [2, 1, 3]\nfor steps in plan:\n    walk()\n    light()", solve: "plan = [2, 1, 3]\nfor steps in plan:\n    for i in range(steps):\n        walk()\n    light()", hints: ["steps is 2, then 1, then 3. Wick must walk that often.", "You need a loop inside of the loop."] },
    { title: "First and last", goal: "Print the first word, the last word, and how many words there are.", maps: [["^"]], say: [["sun", "moon", "4"]],
      teach: ["Every value in a list has a number. Computers mostly start counting at 0:", { code: "words = [\"a\", \"b\", \"c\"]\nprint(words[0])\nprint(len(words))" }, "So in a list of three, the last one has the number 2.", "{lang:lua}Lua is different here: it starts at 1.{/lang}"],
      start: "words = [\"sun\", \"rain\", \"wind\", \"moon\"]\nprint(words[0])\nprint(words[1])\nprint(len(words))", solve: "words = [\"sun\", \"rain\", \"wind\", \"moon\"]\nprint(words[0])\nprint(words[3])\nprint(len(words))", hints: ["Count from the first word. Which number does moon have?"] },
    { title: "Collecting numbers", goal: "Put all four numbers into a list. Print how many there are, and then the second one.", maps: [[">5829"], [">1764"]], say: [["4", "8"], ["4", "7"]],
      teach: ["A list can start empty and grow:", { code: "found = [0]\nfound.append(7)\nprint(len(found))" }, "{lang:lua}Lua says table.insert.{/lang}{lang:rust}Rust says push.{/lang}{lang:processing}In Processing, append() makes a new, longer list. That is why there is a found = in front.{/lang}"],
      start: "numbers = []\nfor i in range(4):\n    walk()\n    numbers.append(1)\nprint(len(numbers))\nprint(numbers[1])", solve: "numbers = []\nfor i in range(4):\n    walk()\n    numbers.append(read_sign())\nprint(len(numbers))\nprint(numbers[1])", hints: ["Instead of 1, the number of the sign must go into the list."] },
    { title: "The biggest one", goal: "Find the biggest number of all signs and print it.", maps: [[">2745"], [">8316"]], say: [["7"], ["8"]],
      teach: ["How do you find the biggest of many? Like a person: remember the biggest one so far. When a bigger one comes, remember that one instead."],
      start: "biggest = 0\nfor i in range(4):\n    walk()\n    number = read_sign()\n\nprint(biggest)", solve: "biggest = 0\nfor i in range(4):\n    walk()\n    number = read_sign()\n    if number > biggest:\n        biggest = number\nprint(biggest)", hints: ["Inside of the loop: is number bigger than biggest?", "If yes, biggest becomes number."] },
    { title: "Over the edge", goal: "Print all three names. Find the bug.", maps: [["^"]], say: [["Io", "Kai", "Lu"]], fix: true,
      teach: ["This one makes programs crash all over the world: asking for a place that is not in the list."],
      start: "names = [\"Io\", \"Kai\", \"Lu\"]\nprint(names[1])\nprint(names[2])\nprint(names[3])", solve: "names = [\"Io\", \"Kai\", \"Lu\"]\nprint(names[0])\nprint(names[1])\nprint(names[2])", hints: ["Which number does the first name have in this language?"] },
  ],
});
