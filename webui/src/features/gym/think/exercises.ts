import type { Exercise } from "../types";

const GROUP = "Reason it out";

export const thinkExercises: Exercise[] = [
  {
    id: "think-argument",
    app: "think",
    title: "Argument Checker",
    blurb: "Read a short argument and say where the reasoning is weak.",
    group: GROUP,
    minutes: 5,
    input: "text",
    challenge:
      "Write one short everyday argument (3 to 5 sentences) with one clear weakness in its reasoning, then ask: what is weak here, and what would make it stronger? Vary the kind of weakness and do not name it.",
    starters: [
      "“Everyone at my office switched to standing desks and they seem happier. So standing desks make people happy.”\n\nWhat is weak here, and what would make it stronger?",
      "“My neighbour smoked all their life and lived to 95, so smoking cannot be that harmful.”\n\nWhat is weak here, and what would make it stronger?",
      "“Either we cancel every meeting or we will never get any work done.”\n\nWhat is weak here, and what would make it stronger?",
      "“You cannot trust Sam's budget idea. Sam was late to work twice this week.”\n\nWhat is weak here, and what would make it stronger?",
      "“Ice cream sales rise when more people get sunburnt. Eating ice cream must cause sunburn.”\n\nWhat is weak here, and what would make it stronger?",
      "“We have already spent two years on this project, so stopping now would be a mistake.”\n\nWhat is weak here, and what would make it stronger?",
    ],
    coach:
      "Judge whether the person found the real weakness, explained why it matters, and suggested what evidence or change would make the argument stronger. In 'example', name the weakness in plain words and show a stronger version.",
    placeholder: "The weak part is… because… It would be stronger if…",
  },
  {
    id: "think-problem-lab",
    app: "think",
    title: "Problem Solving Lab",
    blurb: "Apply a simple method, step by step, to a real problem.",
    group: GROUP,
    minutes: 10,
    input: "text",
    challenge:
      "Give one realistic everyday or work problem, then ask the person to solve it with one named method (for example five whys, break it into parts, work backwards, list options and trade-offs, or test the riskiest assumption). Explain the method in one sentence. The person may swap in a real problem of their own.",
    starters: [
      "Method: five whys (ask “why?” again and again until you reach a cause you can change).\n\nProblem: you keep going to bed much later than you planned. Or use a real problem of your own.",
      "Method: break it into parts, then pick the part to fix first.\n\nProblem: a small café is busy but loses money. Or use a real problem of your own.",
      "Method: work backwards from the goal to what you can do today.\n\nProblem: you want to host a dinner for eight people in two weeks. Or use a real problem of your own.",
      "Method: list at least three options and what you give up with each.\n\nProblem: your commute takes 90 minutes a day. Or use a real problem of your own.",
      "Method: find the riskiest assumption and a cheap way to test it.\n\nProblem: you want to sell homemade bread at a weekend market. Or use a real problem of your own.",
    ],
    coach:
      "Judge how well the named method was applied: the problem is stated clearly, the steps follow the method, assumptions are noticed, and there is a concrete first action. In 'example', show one step done well.",
    placeholder: "The problem is… Using the method: 1… 2… My first action is…",
  },
];
