/**
 * Ready-made concepts, so the coach is useful before anyone asks for one. They go through the same
 * checkConcept() as coach-made ones (a test checks that). Pure.
 */
import type { Concept } from "./concept";

const squaresEndingInFive: Concept = {
  id: "squares-ending-5",
  builtin: true,
  title: "Squaring numbers that end in 5",
  summary: "Square a number ending in 5 in one step.",
  lesson: [
    "A number ending in 5 is written as (tens digit t) followed by 5: 10t + 5.",
    "Multiply the tens digit by the next digit: t × (t + 1).",
    "Write that result, then put 25 on the end.",
    "Why it works: (10t + 5)² = 100t² + 100t + 25 = 100 × t(t + 1) + 25.",
  ],
  example: {
    question: "What is 65 squared?",
    steps: ["Tens digit 6, next digit 7: 6 × 7 = 42.", "Put 25 on the end: 4225."],
    answer: "4225",
  },
  mistakes: ["Forgetting to add the next digit: 65 is not 6 × 6 followed by 25.", "Writing 25 in front instead of behind."],
  levels: [
    {
      vars: [{ name: "t", min: 1, max: 3 }],
      derive: [{ name: "n", expr: "10*t+5" }],
      prompt: "What is {n} squared?",
      answer: "t*(t+1)*100+25",
      direct: "n*n",
      steps: ["Tens digit {t}, next digit {t+1}: {t} × {t+1} = {t*(t+1)}.", "Put 25 on the end: {answer}."],
    },
    {
      vars: [{ name: "t", min: 4, max: 6 }],
      derive: [{ name: "n", expr: "10*t+5" }],
      prompt: "What is {n} squared?",
      answer: "t*(t+1)*100+25",
      direct: "n*n",
      steps: ["Tens digit {t}, next digit {t+1}: {t} × {t+1} = {t*(t+1)}.", "Put 25 on the end: {answer}."],
    },
    {
      vars: [{ name: "t", min: 7, max: 9 }],
      derive: [{ name: "n", expr: "10*t+5" }],
      prompt: "What is {n} squared?",
      answer: "t*(t+1)*100+25",
      direct: "n*n",
      steps: ["Tens digit {t}, next digit {t+1}: {t} × {t+1} = {t*(t+1)}.", "Put 25 on the end: {answer}."],
    },
  ],
};

const differenceOfSquares: Concept = {
  id: "difference-of-squares",
  builtin: true,
  title: "Two numbers around a middle",
  summary: "Multiply two numbers that are the same distance either side of a middle number.",
  lesson: [
    "Pick the middle number m and the gap d. The two numbers are m − d and m + d.",
    "Their product is always the middle squared minus the gap squared: m² − d².",
    "You only square two numbers, so it is much faster than multiplying the pair.",
    "Look for pairs like 47 × 53 (middle 50, gap 3) or 28 × 32 (middle 30, gap 2).",
  ],
  example: {
    question: "What is 47 × 53?",
    steps: ["Middle 50, gap 3.", "50² − 3² = 2500 − 9 = 2491."],
    answer: "2491",
  },
  mistakes: ["Subtracting the gap squared from the middle instead of squaring both: 2500 − 3 is wrong.", "Using the wrong pair: the numbers must be equally far from the middle."],
  levels: [
    {
      vars: [
        { name: "m", min: 20, max: 30 },
        { name: "d", min: 1, max: 3 },
      ],
      derive: [
        { name: "a", expr: "m-d" },
        { name: "b", expr: "m+d" },
      ],
      prompt: "What is {a} × {b}?",
      answer: "m*m-d*d",
      direct: "a*b",
      steps: ["Middle {m}, gap {d}.", "{m}² − {d}² = {m*m} − {d*d} = {answer}."],
    },
    {
      vars: [
        { name: "m", min: 40, max: 60 },
        { name: "d", min: 2, max: 5 },
      ],
      derive: [
        { name: "a", expr: "m-d" },
        { name: "b", expr: "m+d" },
      ],
      prompt: "What is {a} × {b}?",
      answer: "m*m-d*d",
      direct: "a*b",
      steps: ["Middle {m}, gap {d}.", "{m}² − {d}² = {m*m} − {d*d} = {answer}."],
    },
    {
      vars: [
        { name: "m", min: 60, max: 120 },
        { name: "d", min: 3, max: 9 },
      ],
      derive: [
        { name: "a", expr: "m-d" },
        { name: "b", expr: "m+d" },
      ],
      prompt: "What is {a} × {b}?",
      answer: "m*m-d*d",
      direct: "a*b",
      steps: ["Middle {m}, gap {d}.", "{m}² − {d}² = {m*m} − {d*d} = {answer}."],
    },
  ],
};

const doubledRow: Concept = {
  id: "determinant-doubled-row",
  builtin: true,
  title: "Determinant when one row is a multiple of the other",
  summary: "A 2×2 matrix whose rows are proportional has determinant 0, without calculating.",
  lesson: [
    "The determinant of [[a, b], [c, d]] is a·d − b·c.",
    "If the second row is k times the first (c = k·a and d = k·b), the two products are equal.",
    "So the determinant is 0. You can see it before doing any multiplication.",
  ],
  example: {
    question: "Find the determinant of [[3, 5], [6, 10]].",
    steps: ["Row 2 is 2 × row 1, so the rows are proportional.", "Determinant: 0."],
    answer: "0",
  },
  mistakes: ["Calculating the full product when the rows already show the answer.", "Missing that the multiple can be negative or a fraction, which still gives 0."],
  levels: [
    {
      vars: [
        { name: "a", min: -5, max: 5 },
        { name: "b", min: -5, max: 5 },
        { name: "k", min: 2, max: 3 },
      ],
      derive: [
        { name: "c", expr: "k*a" },
        { name: "d", expr: "k*b" },
      ],
      prompt: "Find the determinant of [[{a}, {b}], [{c}, {d}]].",
      answer: "0",
      direct: "a*d-b*c",
      steps: ["Row 2 is {k} × row 1, so the rows are proportional.", "Determinant: {answer}."],
    },
    {
      vars: [
        { name: "a", min: -9, max: 9 },
        { name: "b", min: -9, max: 9 },
        { name: "k", min: 2, max: 5 },
      ],
      derive: [
        { name: "c", expr: "k*a" },
        { name: "d", expr: "k*b" },
      ],
      prompt: "Find the determinant of [[{a}, {b}], [{c}, {d}]].",
      answer: "0",
      direct: "a*d-b*c",
      steps: ["Row 2 is {k} × row 1, so the rows are proportional.", "Determinant: {answer}."],
    },
    {
      vars: [
        { name: "a", min: -20, max: 20 },
        { name: "b", min: -20, max: 20 },
        { name: "k", min: -4, max: 6 },
      ],
      derive: [
        { name: "c", expr: "k*a" },
        { name: "d", expr: "k*b" },
      ],
      prompt: "Find the determinant of [[{a}, {b}], [{c}, {d}]].",
      answer: "0",
      direct: "a*d-b*c",
      steps: ["Row 2 is {k} × row 1, so the rows are proportional, even if {k} is negative or zero.", "Determinant: {answer}."],
    },
  ],
};

export const BUILTIN_CONCEPTS: readonly Concept[] = [squaresEndingInFive, differenceOfSquares, doubledRow];
