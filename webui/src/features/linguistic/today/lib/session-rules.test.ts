import assert from "node:assert/strict";
import { test } from "node:test";
import { dueWords } from "../../words/lib/words";
import type { SavedWord } from "../../words/types";
import { LessonSchema, ReplySchema } from "./schemas";
import { currentSession, newSession, practised, SCENE_TURNS, SessionSchema, type Session } from "./session";

const START = "2026-03-01T09:00:00.000Z";
const HOUR = 3_600_000;

const word = (id: string, language: string, dueAt: string): SavedWord =>
  ({
    id,
    language,
    text: `word ${id}`,
    meaning: `meaning ${id}`,
    source: "mistake",
    box: 0,
    dueAt,
    timesAsked: 0,
    timesCorrect: 0,
    lastAskedAt: null,
    createdAt: START,
  }) as SavedWord;

test("a session is kept for 18 hours and dropped from that moment on", () => {
  const session = newSession("cafe", START, 0);
  const at = (hours: number) => new Date(Date.parse(START) + hours * HOUR).toISOString();
  assert.deepEqual(currentSession(session, at(0)), session);
  assert.notEqual(currentSession(session, at(17.999)), null);
  assert.equal(currentSession(session, at(18)), null);
});

test("a session with an unreadable start time is dropped", () => {
  const broken = { ...newSession("cafe", START, 0), startedAt: "not a date" };
  assert.equal(currentSession(broken, START), null);
});

test("a session with more scene turns than allowed is treated as damaged", () => {
  const turn = { learner: "hi", reply: { assessment: "", is_correct: true, correction: "hi", correction_reading: "", line: { text: "hi", reading: "", meaning: "hi" } } };
  const session: Session = { ...newSession("cafe", START, 0), step: "scene", turns: Array(SCENE_TURNS).fill(turn) };
  assert.equal(SessionSchema.safeParse(session).success, true);
  assert.equal(currentSession({ ...session, turns: [...session.turns, turn] }, START), null);
});

test("a new session starts at review only when there are due words", () => {
  const cases = [
    { due: 1, step: "review" },
    { due: 25, step: "review" },
    { due: 0, step: "learn" },
  ] as const;
  for (const { due, step } of cases) assert.equal(newSession("shop", START, due).step, step);
});

test("practice counts only once a lesson or a scene turn exists", () => {
  const base = newSession("shop", START, 0);
  assert.equal(practised(base), false);
  assert.equal(practised({ ...base, reviewed: 4 }), false);
  assert.equal(practised({ ...base, turns: [] }), false);
});

test("a lesson needs three to five phrases", () => {
  const phrase = { phrase: "Hola", reading: "", meaning: "Hello, when you meet someone" };
  const lesson = (count: number) => ({ intro: "Use it when you meet someone.", phrases: Array(count).fill(phrase) });
  assert.equal(LessonSchema.safeParse(lesson(2)).success, false);
  assert.equal(LessonSchema.safeParse(lesson(3)).success, true);
  assert.equal(LessonSchema.safeParse(lesson(5)).success, true);
  assert.equal(LessonSchema.safeParse(lesson(6)).success, false);
});

test("a scene reply must carry its verdict as a boolean", () => {
  const reply = {
    assessment: "Good.",
    is_correct: "yes",
    correction: "Hola",
    correction_reading: "",
    line: { text: "Hola", reading: "", meaning: "Hello" },
  };
  assert.equal(ReplySchema.safeParse(reply).success, false);
  assert.equal(ReplySchema.safeParse({ ...reply, is_correct: true }).success, true);
});

test("review uses only words of the chosen language that are due now", () => {
  const now = new Date("2026-03-01T12:00:00.000Z");
  const words = [
    word("late", "Spanish", "2026-02-20T00:00:00.000Z"),
    word("exact", " spanish ", "2026-03-01T12:00:00.000Z"),
    word("future", "Spanish", "2026-03-02T00:00:00.000Z"),
    word("other", "French", "2026-02-01T00:00:00.000Z"),
  ];
  assert.deepEqual(
    dueWords(words, "SPANISH", now).map((item) => item.id),
    ["late", "exact"],
  );
  assert.deepEqual(dueWords([], "Spanish", now), []);
});
