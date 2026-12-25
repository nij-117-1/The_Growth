import { test } from "node:test";
import assert from "node:assert/strict";
import { HISTORY_SIZE, type TaskForm, type TaskOption } from "../types";
import { basicOptions, checkForm, checkPain, cleanOptions, normalizeState, startTask } from "./tasks";

const form: TaskForm = { level: "beginner", minutes: 10, focus: "", have: "", custom: "" };
const option: TaskOption = { id: "a", kind: "next", title: "Stance", why: "", steps: ["Hold it."], selfCheck: "", minutes: 10 };

test("form and pain reject unknown values", () => {
  assert.equal(checkForm({ ...form, minutes: 7 }), null);
  assert.equal(checkForm({ ...form, level: "master" }), null);
  assert.equal(checkPain({ level: "a bit" }), null);
});

test("history keeps the newest five and replaces today's unfinished task", () => {
  let history = startTask([], option, "0", "2026-01-01", "none");
  for (let i = 1; i <= 6; i++) history = startTask(history, option, String(i), `2026-01-0${i + 1}`, "none");
  assert.equal(history.length, HISTORY_SIZE);
  assert.equal(history[0]!.id, "6");
  const replaced = startTask(history, option, "new", "2026-01-07", "none");
  assert.deepEqual(replaced.slice(0, 2).map((t) => t.id), ["new", "5"]);
  assert.deepEqual(normalizeState({ history: replaced }).history, replaced);
});

test("with pain the fixed choices ask for no movement", () => {
  const options = basicOptions("Karate", "physical", form, { level: "mild", where: "knee" }, []);
  assert.deepEqual(options.map((o) => o.kind), ["light"]);
  assert.equal(basicOptions("Karate", "physical", form, { level: "none", where: "" }, []).length, 3);
});

test("AI choices are filtered, limited per kind and timed by the server", () => {
  const raw = [
    { kind: "review", title: "Spar with a partner", why: "", steps: ["Go."], selfCheck: "" },
    { kind: "next", title: "Front stance", why: "", steps: ["Hold ten times."], selfCheck: "Use a mirror." },
    { kind: "next", title: "Duplicate", why: "", steps: ["x"], selfCheck: "" },
    { kind: "light", title: "Breathe", why: "", steps: ["Breathe."], selfCheck: "" },
  ];
  assert.deepEqual(cleanOptions(raw, "physical", form, false).map((o) => [o.kind, o.minutes]), [["next", 10], ["light", 5]]);
  assert.equal(cleanOptions(raw, "physical", form, true).length, 1);
});
