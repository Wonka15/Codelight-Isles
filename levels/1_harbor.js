// 🟢 HOW IT WORKS: chapter 1, commands. One line does one thing, from top to bottom.
"use strict";
CI.chapter({
  id: "harbor", name: "Quiet Harbor", about: "Commands", look: "beach",
  story: "All lamps of the islands went out last night. This is Wick, a small lantern on two legs. He can bring the light back, but he needs you to tell him how.",
  levels: [
    { title: "First light", goal: "Walk to the lamp and light it.", maps: [[">.o"]],
      teach: ["A program is a list of commands. Wick does them from top to bottom, one line after the other.", { code: "walk()\nlight()" }, "The brackets ( ) say: do it now."],
      start: "walk()\n", solve: "walk()\nwalk()\nlight()", hints: ["The lamp is two steps away. You have one walk() already.", "At the end, Wick stands next to the lamp. Then he needs light()."] },
    { title: "Around the corner", goal: "Turn, and light the lamp.", maps: [["  o", "  .", ">.."]],
      teach: ["Wick only walks the way he looks. turn_left() and turn_right() turn him, but he stays on his place.", { code: "turn_left()\nturn_right()" }, "Left means left for Wick, not for you."],
      start: "walk()\nwalk()\n", solve: "walk()\nwalk()\nturn_left()\nwalk()\nwalk()\nlight()", hints: ["Wick looks along the pier. The lamp is on his left side.", "After the turn he has to walk two more steps."] },
    { title: "Something shiny", goal: "Take the gem, then light the lamp.", maps: [["*..", "^ .", "  o"]],
      teach: ["A gem lies on the way. Stand on it and take it:", { code: "grab()" }],
      start: "walk()\ngrab()\n", solve: "walk()\ngrab()\nturn_right()\nwalk()\nwalk()\nturn_right()\nwalk()\nwalk()\nlight()", hints: ["After the gem, the way goes to the right. Then to the right again.", "Say it like a way to a friend: right, two steps, right, two steps, light."] },
    { title: "Two lamps", goal: "Light both lamps.", maps: [["o.o", " . ", " ^ "]],
      teach: ["Now without new words. Plan first: which lamp comes first, and how does Wick get to the other one?", "To turn around, turn two times."],
      start: "", solve: "walk()\nwalk()\nturn_left()\nwalk()\nlight()\nturn_right()\nturn_right()\nwalk()\nwalk()\nlight()", hints: ["Go up to the crossing, then to the left lamp.", "After the first lamp: turn right two times, then two steps."] },
    { title: "The first bug", goal: "Find the mistake and light the lamp.", maps: [[" o", " .", "..", "^ "]], fix: true,
      teach: ["A mistake in a program is called a bug. Finding bugs is half of the work of every programmer.", "Press Run and watch closely. Which line does something wrong?"],
      start: "walk()\nturn_left()\nwalk()\nturn_left()\nwalk()\nwalk()\nlight()", solve: "walk()\nturn_right()\nwalk()\nturn_left()\nwalk()\nwalk()\nlight()", hints: ["The line that lights up when Wick falls into the water is just after the mistake.", "The way goes to the right first."] },
  ],
});
