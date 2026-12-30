// 🟢 HOW IT WORKS: chapter 8, everything together. The last level lights the big lighthouse.
"use strict";
CI.chapter({
  id: "tower", name: "Storm Tower", about: "Everything together", look: "storm",
  story: "Only one light is missing: the great lighthouse in the storm. There are no new words now. You know them all.",
  levels: [
    { title: "Every third one", goal: "Count from 1 to 9. But for 3, 6 and 9, print flash instead of the number.", maps: [["^"]], say: [["1", "2", "flash", "4", "5", "flash", "7", "8", "flash"]],
      teach: ["% gives the rest of a division. 7 % 3 is 1, because 7 is 3 + 3 + 1. When the rest is 0, the number can be divided:", { code: "print(7 % 3)\nprint(6 % 3)" }, "This little task is famous. Companies ask it in job interviews."],
      start: "for n in range(1, 10):\n    print(n)", solve: "for n in range(1, 10):\n    if n % 3 == 0:\n        print(\"flash\")\n    else:\n        print(n)", hints: ["Ask: is n % 3 the same as 0?", "Then print \"flash\", else print n."] },
    { title: "The spiral", goal: "Follow the spiral to the lamp in the middle.", maps: [[".....", ".   .", ". o .", ". . .", "^ ..."]],
      teach: ["Is there a short way to say this? Wick only has to know two things: when to turn, and when to stop."],
      start: "", solve: "while not is_dark():\n    if can_walk():\n        walk()\n    else:\n        turn_right()\nlight()", hints: ["You did this in the Endless Dunes. The coast was a spiral too, only a small one.", "While it is not dark here: walk if you can, else turn right."] },
    { title: "The maze", goal: "Find the lamp. The rule: keep your right hand on the wall.", maps: [["#####", "#o..#", "###.#", "#...#", "#^###"], ["#######", "#...#o#", "#.#.#.#", "#^#...#", "#######"]],
      teach: ["There is an old trick for mazes: always go right if you can. If not, straight on. If not, left. You always arrive.", "Wick can only look ahead. To look right, he has to turn right first. And if there is a wall, he turns back to the left until the way is free."],
      start: "while not is_dark():\n    turn_right()\n    walk()\nlight()", solve: "while not is_dark():\n    turn_right()\n    while not can_walk():\n        turn_left()\n    walk()\nlight()", hints: ["After turn_right(): as long as he can't walk, he turns left.", "That is a while loop inside of the while loop."] },
    { title: "The code of the door", goal: "Take only the numbers over 4, add them, and print the sum.", maps: [[">27518"], [">96143"]], say: [["20"], ["15"]],
      teach: ["Write a function that decides, and a loop that adds. You build it alone now. Take your time."],
      start: "def counts(n: int) -> bool:\n    return True\n\ntotal = 0\nfor i in range(5):\n    walk()\n    total += read_sign()\nprint(total)", solve: "def counts(n: int) -> bool:\n    return n > 4\n\ntotal = 0\nfor i in range(5):\n    walk()\n    number = read_sign()\n    if counts(number):\n        total += number\nprint(total)", hints: ["counts() should say yes only for numbers over 4.", "In the loop: keep the number, ask counts(number), and only then add it."] },
    { title: "The great lighthouse", goal: "Take all gems, light all lamps, and print: The light is back!", maps: [["o.*.o", ".   .", "*   *", ".   .", "^.*.o"], ["*.o.*", ".   .", "o   .", ".   o", "^..*."]], say: [["The light is back!"], ["The light is back!"]], big: true,
      teach: ["The last lamp of all. The ship out there is waiting for your light.", "Go around the tower once. Use everything you know."],
      start: "", solve: "def look():\n    if gem_here():\n        grab()\n    if is_dark():\n        light()\n\nfor i in range(18):\n    if can_walk():\n        walk()\n        look()\n    else:\n        turn_right()\nprint(\"The light is back!\")", hints: ["Make a function look() that takes a gem or lights a lamp, when there is one.", "Once around are 15 steps and 3 turns. Together 18 things to do.", "In every round: if Wick can walk, he walks and looks. Else he turns right."] },
  ],
});
