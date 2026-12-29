import { describe, test } from "node:test";
import assert from "node:assert/strict";
import type { ExecutiveEqSession, StrategicGrade } from "../types";
import { summarizeDebrief, transcriptMarkdown } from "./debrief";

const review = (strategic_grade: StrategicGrade, status_impact: "Increased" | "Maintained" | "Diminished" | "Completely Lost" = "Maintained") => ({
  strategic_grade,
  status_impact,
});

describe("summarizeDebrief", () => {
  test("empty state: no reviews gives no average, no trend and zero counts", () => {
    const debrief = summarizeDebrief([]);
    assert.equal(debrief.reviews, 0);
    assert.equal(debrief.averagePoints, null);
    assert.equal(debrief.averageGrade, null);
    assert.equal(debrief.trend, null);
    assert.deepEqual(debrief.statusCounts, { Increased: 0, Maintained: 0, Diminished: 0, "Completely Lost": 0 });
  });

  const gradeCases: [StrategicGrade[], number, string][] = [
    [["A"], 4, "A"],
    [["A", "B"], 3.5, "A"],
    [["A", "C"], 3, "B"],
    [["B", "C"], 2.5, "B"],
    [["C", "D"], 1.5, "C"],
    [["D", "F"], 0.5, "D"],
    [["F"], 0, "F"],
  ];
  for (const [grades, points, letter] of gradeCases) {
    test(`grades ${grades.join(",")} average ${points} points, letter ${letter}`, () => {
      const debrief = summarizeDebrief(grades.map((grade) => review(grade)));
      assert.equal(debrief.reviews, grades.length);
      assert.equal(debrief.averagePoints, points);
      assert.equal(debrief.averageGrade, letter);
    });
  }

  test("status counts include every status, including zero ones", () => {
    const debrief = summarizeDebrief([
      review("A", "Increased"),
      review("B", "Increased"),
      review("C", "Completely Lost"),
    ]);
    assert.deepEqual(debrief.statusCounts, { Increased: 2, Maintained: 0, Diminished: 0, "Completely Lost": 1 });
  });

  test("trend is null with fewer than four reviews", () => {
    assert.equal(summarizeDebrief([review("F"), review("F"), review("A")]).trend, null);
  });

  const trendCases: [StrategicGrade[], string][] = [
    [["C", "C", "A", "A"], "improving"],
    [["A", "A", "C", "C"], "slipping"],
    [["B", "B", "B", "B"], "steady"],
    // A change of exactly 0.5 points (2 to 2.5) counts as improving.
    [["C", "C", "C", "B"], "improving"],
    // A change of exactly -0.5 points (3.5 to 3) counts as slipping.
    [["A", "B", "B", "B"], "slipping"],
  ];
  for (const [grades, trend] of trendCases) {
    test(`trend for ${grades.join(",")} is ${trend}`, () => {
      assert.equal(summarizeDebrief(grades.map((grade) => review(grade))).trend, trend);
    });
  }

  test("odd number of reviews: the later half is the larger half", () => {
    // Five reviews: earlier half is the first two, later half is the last three.
    const debrief = summarizeDebrief(["D", "D", "A", "A", "A"].map((grade) => review(grade as StrategicGrade)));
    assert.equal(debrief.trend, "improving");
  });
});

const session = (overrides: Partial<ExecutiveEqSession> = {}): ExecutiveEqSession =>
  ({
    scenario: {
      id: "s1",
      scenario_title: "Board Review",
      setting_description: "A quiet room.",
      npc_profile: { name: "Ada Example", title: "CFO", hidden_motive: "wants a delay" },
      initial_stakes: "The budget.",
      opening_hook: "Shall we begin?",
      user_role: "VP of Sales",
      narrative_arc: "Get budget approved",
      learning_focus: "assertive_silence",
      difficulty_level: "Seasoned Exec",
      status: "success",
    },
    narrativeArc: "Get budget approved",
    chatHistory: [],
    log: [],
    grades: [],
    coach: null,
    draft: "",
    scenarioContext: "A quiet room.",
    npcLastStatement: "Shall we begin?",
    ...overrides,
  }) as ExecutiveEqSession;

describe("transcriptMarkdown", () => {
  test("empty state: header and no conversation lines or grades", () => {
    const text = transcriptMarkdown(session());
    assert.match(text, /^# Board Review\n/);
    assert.match(text, /- Counterpart: Ada Example, CFO/);
    assert.doesNotMatch(text, /## Coach grades/);
    assert.ok(text.endsWith("\n"));
    assert.ok(!text.endsWith("\n\n"));
  });

  test("labels user lines as You and counterpart lines with the NPC name", () => {
    const text = transcriptMarkdown(
      session({
        chatHistory: [
          { role: "npc", content: "Shall we begin?" },
          { role: "user", content: "Yes, let us start." },
        ],
      }),
    );
    assert.match(text, /\*\*Ada Example, CFO:\*\*|\*\*Ada Example:\*\* Shall we begin\?/);
    assert.match(text, /\*\*You:\*\* Yes, let us start\./);
  });

  test("lists grades in order when there are reviews", () => {
    const text = transcriptMarkdown(
      session({ grades: [{ ...review("B"), subtext_accuracy: "", strengths: [], critical_flaws: [], the_rewritten_pro_move: "", coaching_tip: "", status: "success" }, { ...review("A"), subtext_accuracy: "", strengths: [], critical_flaws: [], the_rewritten_pro_move: "", coaching_tip: "", status: "success" }] }),
    );
    assert.match(text, /## Coach grades\n\nB, A\n/);
  });

  test("an empty counterpart name falls back to NPC", () => {
    const base = session();
    const text = transcriptMarkdown({ ...base, scenario: { ...base.scenario, npc_profile: { name: "", title: "" } } });
    assert.match(text, /- Counterpart: NPC\n/);
  });

  test("no counterpart name or title falls back to NPC without a comma", () => {
    const base = session();
    const text = transcriptMarkdown({
      ...base,
      scenario: { ...base.scenario, npc_profile: {} },
      chatHistory: [{ role: "npc", content: "Hello." }],
    });
    assert.match(text, /- Counterpart: NPC\n/);
    assert.match(text, /\*\*NPC:\*\* Hello\./);
  });
});
