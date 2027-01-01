// Run from webui/: node -e "require('jiti')(process.cwd())('./src/features/activity-log/lib/practice-xp.test.ts')"
import test from "node:test";
import assert from "node:assert/strict";
import type { ActivityEntry } from "../types";
import { addEntries, normalizeLog, toEntry } from "./entries";
import { entryXp, practiceXp, questionCredit, resultBand, scoreSet } from "./practice-xp";
import { score } from "./xp";

const base = (key: string, extra: Partial<ActivityEntry> = {}): ActivityEntry => ({
  key,
  day: "2026-03-10",
  at: null,
  source: "practice",
  area: "mind",
  proof: "measured",
  label: "Task",
  ...extra,
});

test("every cell of the table: work 20 plus bonus", () => {
  const expected = {
    1: [20, 23, 25],
    2: [20, 25, 30],
    3: [20, 33, 45],
    4: [20, 40, 60],
  } as const;
  const results = [10, 50, 90] as const;
  for (const difficulty of [1, 2, 3, 4] as const) {
    results.forEach((result, i) => {
      assert.equal(practiceXp({ difficulty, result }), expected[difficulty][i], `difficulty ${difficulty}, result ${result}`);
    });
  }
});

test("bands start at 40 and 70", () => {
  assert.equal(resultBand(39), "tried");
  assert.equal(resultBand(40), "partly");
  assert.equal(resultBand(69), "partly");
  assert.equal(resultBand(70), "good");
});

test("no result or a failed try gives the work only", () => {
  assert.equal(practiceXp({ difficulty: 4 }), 20);
  assert.equal(practiceXp({ difficulty: 4, result: 0 }), 20);
});

test("one task: one hint or one extra try halves the bonus", () => {
  assert.equal(practiceXp({ difficulty: 3, result: 90, hints: 1 }), 20 + 12); // 25 halved, rounded down
  assert.equal(practiceXp({ difficulty: 3, result: 90, retries: 1 }), 20 + 12);
  assert.equal(practiceXp({ difficulty: 4, result: 90, hints: 1 }), 20 + 20);
});

test("one task: a hint and an extra try together count as two, so no bonus", () => {
  assert.equal(practiceXp({ difficulty: 4, result: 90, hints: 1, retries: 1 }), 20);
  assert.equal(practiceXp({ difficulty: 2, result: 90, hints: 3 }), 20);
});

test("one task: answer shown after a real try gives 20, without a try 10", () => {
  assert.equal(practiceXp({ difficulty: 4, result: 90, shown: "after-try" }), 20);
  assert.equal(practiceXp({ difficulty: 4, result: 90, shown: "without-try" }), 10);
});

test("a set: the bonus comes from the credited result, help is not counted again", () => {
  assert.equal(practiceXp({ difficulty: 3, result: 80, hints: 5, isSet: true }), 45);
  assert.equal(practiceXp({ difficulty: 3, result: 80, shown: "without-try", isSet: true }), 45);
});

test("a set: credits per question", () => {
  const solved = { solved: true, hints: 0, retries: 0, shown: false };
  assert.equal(questionCredit(solved), 1);
  assert.equal(questionCredit({ ...solved, hints: 1 }), 0.5);
  assert.equal(questionCredit({ ...solved, hints: 1, retries: 1 }), 0);
  assert.equal(questionCredit({ ...solved, shown: true }), 0);
  assert.equal(questionCredit({ ...solved, solved: false }), 0);
});

test("a set: five questions become one percent", () => {
  const result = scoreSet([
    { solved: true, hints: 0, retries: 0, shown: false }, // 1
    { solved: true, hints: 1, retries: 0, shown: false }, // 0.5
    { solved: true, hints: 1, retries: 1, shown: false }, // 0
    { solved: false, hints: 0, retries: 0, shown: false }, // 0
    { solved: true, hints: 0, retries: 0, shown: true }, // 0
  ]);
  assert.deepEqual(result, { percent: 30, credit: 1.5, count: 5 });
  assert.deepEqual(scoreSet([]), { percent: 0, credit: 0, count: 0 });
});

test("entries without a difficulty keep today's XP", () => {
  assert.equal(entryXp({ proof: "measured" }), 30);
  assert.equal(entryXp({ proof: "session" }), 20);
  assert.equal(entryXp({ proof: "self" }), 5);
});

test("a whole old log keeps its exact total", () => {
  const log = [
    base("a", { proof: "measured" }),
    base("b", { proof: "session", day: "2026-03-11" }),
    base("c", { proof: "self", day: "2026-03-12" }),
  ];
  assert.equal(score(log).total, 30 + 20 + 5);
});

test("practice with a difficulty adds its own XP to the total", () => {
  const log = [base("hard", { difficulty: 3, result: 90 }), base("old", { proof: "measured", day: "2026-03-11" })];
  assert.equal(score(log).total, 45 + 30);
  assert.equal(score(log).areas.mind, 45 + 30);
});

test("a repeated key keeps the better try", () => {
  const weak = base("task:1", { difficulty: 3, result: 30 }); // 20
  const strong = base("task:1", { difficulty: 3, result: 90 }); // 45
  assert.equal(addEntries([weak], [strong])[0].result, 90);
  assert.equal(addEntries([strong], [weak])[0].result, 90);
});

test("a repeated key with no difficulty is replaced as before", () => {
  const old = base("x", { proof: "measured" });
  const next = base("x", { proof: "session", label: "Newer" });
  assert.deepEqual(addEntries([old], [next]), [next]);
});

test("bad new fields are dropped, good ones kept", () => {
  const clean = toEntry({ ...base("k"), difficulty: 7, result: 140, hints: -2, retries: 2, shown: "bogus" });
  assert.equal(clean?.difficulty, undefined);
  assert.equal(clean?.result, 100);
  assert.equal(clean?.hints, undefined);
  assert.equal(clean?.retries, 2);
  assert.equal(clean?.shown, undefined);
  const ok = toEntry({ ...base("k"), difficulty: 4, shown: "without-try" });
  assert.equal(ok?.difficulty, 4);
  assert.equal(ok?.shown, "without-try");
});

test("an old saved log with no new fields reads unchanged", () => {
  const stored = [{ key: "a", day: "2026-03-10", at: null, source: "tasks", area: "mind", proof: "measured", label: "Old" }];
  assert.deepEqual(normalizeLog(stored), [
    { key: "a", day: "2026-03-10", at: null, source: "tasks", area: "mind", proof: "measured", label: "Old" },
  ]);
});
