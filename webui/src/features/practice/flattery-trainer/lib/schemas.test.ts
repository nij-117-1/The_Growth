// src/features/practice/flattery-trainer/lib/schemas.test.ts
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  MAX_MESSAGE,
  MAX_TURNS,
  REPORT_ORDER,
  replyRequestSchema,
  replySchema,
  reportRequestSchema,
  reportSchema,
  scenarioSchema,
  setupSchema,
} from "./schemas";

const scenario = {
  title: "Fixing the rota",
  situation: "Sam has just reworked the shift rota so nobody closes twice in a row.",
  person_name: "Sam",
  person_role: "your team lead",
  details: ["Rebuilt the rota in one evening", "Checked it with each person"],
  temperament: "Dry and modest. Dislikes praise that sounds rehearsed.",
  opening_line: "Rota's out, finally. Hope it works for everyone.",
};

const validReport = {
  worked: ["Named the rota work"],
  fell_flat: [],
  weakest_line: "You're amazing at this",
  better_line: "You checked the rota with everyone, that saved us a lot of swaps.",
  next_focus: "Name the exact thing they did.",
  specific: 6,
  believable: 7,
  fitting: 7,
  about_them: 6,
  landed: "warmed" as const,
};

describe("setupSchema", () => {
  it("accepts a known relationship and difficulty, and trims the real situation", () => {
    const parsed = setupSchema.parse({ person: "Friend", difficulty: "Hard: suspects flattery", real_situation: "  Helped me move  " });
    assert.equal(parsed.real_situation, "Helped me move");
  });

  const invalid: [string, unknown][] = [
    ["an unknown relationship", { person: "Stranger", difficulty: "Easy: takes praise well", real_situation: "" }],
    ["an unknown difficulty", { person: "Friend", difficulty: "Impossible", real_situation: "" }],
    ["a situation over 800 characters", { person: "Friend", difficulty: "Easy: takes praise well", real_situation: "x".repeat(801) }],
  ];
  for (const [label, input] of invalid) {
    it(`rejects ${label} (invalid input)`, () => {
      assert.equal(setupSchema.safeParse(input).success, false);
    });
  }
});

describe("scenarioSchema", () => {
  it("accepts a complete moment", () => {
    assert.equal(scenarioSchema.safeParse(scenario).success, true);
  });

  const invalid: [string, Record<string, unknown>][] = [
    ["fewer than two details", { details: ["Only one detail here"] }],
    ["more than four details", { details: ["One detail", "Two detail", "Three detail", "Four detail", "Five detail"] }],
    ["an opening line that is empty", { opening_line: "" }],
  ];
  for (const [label, override] of invalid) {
    it(`rejects ${label} (boundary)`, () => {
      assert.equal(scenarioSchema.safeParse({ ...scenario, ...override }).success, false);
    });
  }
});

describe("replyRequestSchema", () => {
  const base = { scenario, history: [], message: "Thanks for building the rota." };

  it("trims the new line before it is used", () => {
    const parsed = replyRequestSchema.parse({ ...base, message: "  Thanks for the rota.  " });
    assert.equal(parsed.message, "Thanks for the rota.");
  });

  it("asks for a line when it is blank (empty state)", () => {
    const result = replyRequestSchema.safeParse({ ...base, message: "   " });
    assert.equal(result.success, false);
    if (!result.success) assert.equal(result.error.issues[0]?.message, "Say something first.");
  });

  it("accepts exactly the maximum length and rejects one more character (boundary)", () => {
    assert.equal(replyRequestSchema.safeParse({ ...base, message: "a".repeat(MAX_MESSAGE) }).success, true);
    const over = replyRequestSchema.safeParse({ ...base, message: "a".repeat(MAX_MESSAGE + 1) });
    assert.equal(over.success, false);
    if (!over.success) assert.equal(over.error.issues[0]?.message, `Keep it under ${MAX_MESSAGE} characters.`);
  });

  it("caps the history at one line from each side per turn (boundary)", () => {
    const turn = { role: "you" as const, text: "Hi" };
    const full = Array.from({ length: MAX_TURNS * 2 }, () => turn);
    assert.equal(replyRequestSchema.safeParse({ ...base, history: full }).success, true);
    assert.equal(replyRequestSchema.safeParse({ ...base, history: [...full, turn] }).success, false);
  });
});

describe("reportRequestSchema", () => {
  it("needs at least one line from the user and their reply (empty state)", () => {
    const result = reportRequestSchema.safeParse({ scenario, history: [{ role: "them", text: "Hello there" }] });
    assert.equal(result.success, false);
    if (!result.success) assert.equal(result.error.issues[0]?.message, "Say at least one line first.");
  });

  it("accepts one exchange", () => {
    const history = [
      { role: "you" as const, text: "The rota is a real help." },
      { role: "them" as const, text: "Thanks. It took a while.", feeling: "neutral" as const, thought: "Fair enough." },
    ];
    assert.equal(reportRequestSchema.safeParse({ scenario, history }).success, true);
  });
});

describe("reportSchema scores", () => {
  for (const score of [0, 5, 10]) {
    it(`accepts the whole-number score ${score} (boundary)`, () => {
      assert.equal(reportSchema.safeParse({ ...validReport, specific: score }).success, true);
    });
  }

  for (const score of [-1, 11, 5.5]) {
    it(`rejects the score ${score} (invalid input)`, () => {
      assert.equal(reportSchema.safeParse({ ...validReport, believable: score }).success, false);
    });
  }

  it("allows at most three points in each list (boundary)", () => {
    const four = ["One point here", "Two point here", "Three point", "Four point here"];
    assert.equal(reportSchema.safeParse({ ...validReport, worked: four.slice(0, 3) }).success, true);
    assert.equal(reportSchema.safeParse({ ...validReport, worked: four }).success, false);
  });

  it("allows an empty list when nothing landed", () => {
    assert.equal(reportSchema.safeParse({ ...validReport, worked: [] }).success, true);
  });
});

describe("model output order", () => {
  it("asks the model for its reasoning before any number (REPORT_ORDER)", () => {
    const keys = Object.keys(reportSchema.shape);
    const firstNumeric = keys.indexOf("specific");
    for (const key of REPORT_ORDER.reasoning) {
      assert.ok(keys.indexOf(key) < firstNumeric, `${key} must come before the scores`);
    }
    assert.deepEqual(keys, [...REPORT_ORDER.reasoning, ...REPORT_ORDER.numeric]);
  });

  it("asks for the private thought, then the feeling, then the spoken reply", () => {
    assert.deepEqual(Object.keys(replySchema.shape), ["private_thought", "feeling", "reply"]);
  });
});
