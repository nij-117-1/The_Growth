import { test } from "node:test";
import assert from "node:assert/strict";
import {
  CoachRequestSchema,
  DebateTurnRequestSchema,
  ImproveTopicRequestSchema,
  PersonaFormSchema,
  TopicSuggestionsRequestSchema,
} from "./index";
import { personaOutput } from "../lib/schemas";

const validPersona = {
  archetype: "Cynical Academic",
  style: "data-driven",
  intensity: 7,
  influences: "Keynes, Behavioral Economics",
  topic: "Universal Basic Income",
  side: "con" as const,
};

test("happy path: a complete persona form is accepted unchanged", () => {
  const parsed = PersonaFormSchema.parse(validPersona);
  assert.equal(parsed.topic, "Universal Basic Income");
  assert.equal(parsed.intensity, 7);
});

test("defaults: missing intensity and side fall back to 7 and con", () => {
  const { intensity, side, ...rest } = validPersona;
  void intensity;
  void side;
  const parsed = PersonaFormSchema.parse(rest);
  assert.equal(parsed.intensity, 7);
  assert.equal(parsed.side, "con");
});

test("persona form: required text is trimmed and empty input is rejected", () => {
  const cases: Array<{ field: keyof typeof validPersona; value: string; message: string }> = [
    { field: "archetype", value: "   ", message: "Pick an archetype" },
    { field: "style", value: "", message: "Describe the speech style" },
    { field: "influences", value: "  ", message: "List some influences" },
    { field: "topic", value: " \t ", message: "Type a topic, or press Surprise me." },
  ];
  for (const c of cases) {
    const result = PersonaFormSchema.safeParse({ ...validPersona, [c.field]: c.value });
    assert.equal(result.success, false, c.field);
    assert.ok(result.error?.issues.some((issue) => issue.message === c.message), `${c.field}: ${result.error?.message}`);
  }
  assert.equal(PersonaFormSchema.parse({ ...validPersona, topic: "  Zoos  " }).topic, "Zoos");
});

test("persona form boundaries: intensity 1 to 10 and a 300 character topic", () => {
  assert.equal(PersonaFormSchema.safeParse({ ...validPersona, intensity: 1 }).success, true);
  assert.equal(PersonaFormSchema.safeParse({ ...validPersona, intensity: 10 }).success, true);
  for (const intensity of [0, 11, 5.5]) {
    assert.equal(PersonaFormSchema.safeParse({ ...validPersona, intensity }).success, false, String(intensity));
  }
  assert.equal(PersonaFormSchema.safeParse({ ...validPersona, topic: "a".repeat(300) }).success, true);
  assert.equal(PersonaFormSchema.safeParse({ ...validPersona, topic: "a".repeat(301) }).success, false);
});

test("persona form: side must be pro or con, mySide allows both", () => {
  assert.equal(PersonaFormSchema.safeParse({ ...validPersona, side: "neutral" }).success, false);
  assert.equal(PersonaFormSchema.parse({ ...validPersona, mySide: "both" }).mySide, "both");
  assert.equal(PersonaFormSchema.parse(validPersona).mySide, undefined);
});

test("persona output: an unknown stance falls back to moderate instead of failing", () => {
  const base = {
    persona_name: "Dr Fake",
    system_prompt: "You are fake.",
    strategic_priorities: [],
    core_values: [],
    linguistic_quirks: [],
  };
  assert.equal(personaOutput.parse({ ...base, overall_stance: "balanced" }).overall_stance, "moderate");
  assert.equal(personaOutput.parse({ ...base, overall_stance: "socratic" }).overall_stance, "socratic");
});

test("debate turn: strategy is required, length defaults to auto, history defaults to empty", () => {
  const base = { system_prompt: "Persona", topic: "Zoos", strategy: "attack" };
  const parsed = DebateTurnRequestSchema.parse(base);
  assert.equal(parsed.length, "auto");
  assert.deepEqual(parsed.history, []);

  assert.equal(DebateTurnRequestSchema.safeParse({ ...base, strategy: "bluff" }).success, false);
  assert.equal(DebateTurnRequestSchema.safeParse({ ...base, length: "huge" }).success, false);
  assert.equal(DebateTurnRequestSchema.safeParse({ ...base, system_prompt: "" }).success, false);
  assert.equal(DebateTurnRequestSchema.safeParse({ ...base, topic: "" }).success, false);
});

test("topic suggestions: avoid list is capped at 100 items", () => {
  assert.deepEqual(TopicSuggestionsRequestSchema.parse({}).avoid, []);
  assert.equal(TopicSuggestionsRequestSchema.safeParse({ avoid: Array(100).fill("Topic one") }).success, true);
  assert.equal(TopicSuggestionsRequestSchema.safeParse({ avoid: Array(101).fill("Topic one") }).success, false);
});

test("improve topic: topic must be 3 to 300 characters after trimming", () => {
  const cases: Array<{ topic: string; ok: boolean }> = [
    { topic: "ab", ok: false },
    { topic: "   ab   ", ok: false },
    { topic: "abc", ok: true },
    { topic: "a".repeat(300), ok: true },
    { topic: "a".repeat(301), ok: false },
  ];
  for (const c of cases) {
    assert.equal(ImproveTopicRequestSchema.safeParse({ topic: c.topic }).success, c.ok, `"${c.topic.slice(0, 12)}"`);
  }
});

test("coach: statement must not be blank, and context is capped at 10 items", () => {
  const base = { topic: "Zoos", side: "pro", statement: "Zoos teach children.", context: [] };
  assert.equal(CoachRequestSchema.safeParse(base).success, true);
  assert.equal(CoachRequestSchema.safeParse({ ...base, statement: "   " }).success, false);
  assert.equal(CoachRequestSchema.safeParse({ ...base, side: "both" }).success, false);
  const tenItems = Array.from({ length: 10 }, () => ({ side: "con", text: "Reply." }));
  assert.equal(CoachRequestSchema.safeParse({ ...base, context: tenItems }).success, true);
  assert.equal(CoachRequestSchema.safeParse({ ...base, context: [...tenItems, { side: "con", text: "Extra." }] }).success, false);
});
