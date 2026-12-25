/**
 * Tests for the solo coach progress and plan rules. Run from webui/ with:
 *   node -e "require('jiti')(process.cwd())('./src/features/practice/martial-arts/lib/martial-arts.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { LIMITS, SESSION_MINUTES, type Curriculum, type Technique, type TechniqueKind } from "../types";
import { allowedTechniques, blockBudgetSec, buildBasicPlan, checkMakeInput, normalizePlan, sanitizeAiPlan, type PlanContent } from "./plan";
import { buildTechniqueViews, normalizeProgress, recordDrill, setPassed, type ProgressMap } from "./progress";

function tech(id: string, kind: TechniqueKind, requires: string[] = []): Technique {
  return { id, name: id, kind, stage: 1, cues: ["cue"], mistakes: ["mistake"], drill: "drill", passTest: "check", requires };
}

const curriculum: Curriculum = {
  id: "boxing",
  title: "Boxing",
  stages: [{ number: 1, title: "One", goal: "Start" }],
  techniques: [
    tech("stance", "stance"),
    tech("step", "footwork", ["stance"]),
    tech("jab", "punch", ["stance"]),
    tech("cross", "punch", ["jab"]),
    tech("one-two", "combination", ["cross"]),
  ],
};

const passed = { passedAt: "2026-12-01T00:00:00.000Z", timesDrilled: 1 };
const all: ProgressMap = { stance: passed, step: passed, jab: passed, cross: passed, "one-two": passed };
const views = (p: ProgressMap) => buildTechniqueViews(curriculum, p);
const statuses = (p: ProgressMap) => views(p).map((t) => t.status);
const seconds = (p: PlanContent) => p.blocks.reduce((n, b) => n + b.rounds * (b.workSec + b.restSec), 0);
const rounds = (p: PlanContent) => p.blocks.reduce((n, b) => n + b.rounds, 0);

test("unlocking, passing and unpassing", () => {
  assert.deepEqual(statuses({}), ["ready", "locked", "locked", "locked", "locked"]);
  assert.equal(setPassed(curriculum, {}, "jab", true, "now").ok, false);
  assert.equal(setPassed(curriculum, {}, "nope", true, "now").ok, false);
  const undone = setPassed(curriculum, all, "jab", false, "now");
  assert.ok(undone.ok);
  // The whole chain above the unpassed jab is affected, and their stored passes survive.
  assert.deepEqual(statuses(undone.progress), ["passed", "passed", "drilling", "locked", "locked"]);
  const again = setPassed(curriculum, undone.progress, "jab", true, "now");
  assert.ok(again.ok);
  assert.deepEqual(statuses(again.progress), Array(5).fill("passed"));
});

test("drill counting and stored data", () => {
  assert.deepEqual(recordDrill({}, ["jab", "jab"], "2026-12-25").jab, { timesDrilled: 1, lastDrilledOn: "2026-12-25" });
  assert.deepEqual(normalizeProgress({ jab: { timesDrilled: -2, lastDrilledOn: "x" }, bad: 3 }), { jab: { timesDrilled: 0 } });
  assert.equal(normalizePlan({ id: "a" }), null);
});

test("input: sharp pain gives no session, unknown pain is rejected", () => {
  const sharp = checkMakeInput({ pain: "sharp", painWhere: "knee", minutes: 20 });
  assert.ok(!sharp.ok && /doctor/.test(sharp.error));
  assert.equal(checkMakeInput({ pain: "bad", minutes: 20 }).ok, false);
  assert.equal(checkMakeInput({ pain: "none", minutes: 25 }).ok, false);
  assert.equal(buildBasicPlan({ views: views(all), pain: "sharp", painWhere: "", minutes: 20 }), null);
});

test("basic plans fit the time, stay in limits, and have warm-up and cool-down", () => {
  for (const progress of [{}, all]) {
    for (const minutes of SESSION_MINUTES) {
      for (const pain of ["none", "mild"] as const) {
        const plan = buildBasicPlan({ views: views(progress), pain, painWhere: "", minutes });
        assert.ok(plan && plan.blocks.length && plan.warmup.length && plan.cooldown.length);
        assert.ok(seconds(plan) <= blockBudgetSec(minutes, pain));
        for (const b of plan.blocks) {
          assert.ok(b.rounds >= LIMITS.rounds.min && b.rounds <= LIMITS.rounds.max);
          assert.ok(b.workSec >= LIMITS.workSec.min && b.workSec <= LIMITS.workSec.max);
          assert.ok(b.restSec >= LIMITS.restSec.min && b.restSec <= LIMITS.restSec.max);
        }
      }
    }
  }
});

test("mild pain: fewer rounds, nothing new, spare the sore area", () => {
  const ids = (p: ProgressMap, where: string) => allowedTechniques(views(p), "mild", where).map((t) => t.id);
  assert.deepEqual(ids({}, ""), ["stance"]);
  assert.deepEqual(ids({ stance: passed }, ""), ["stance"]);
  assert.deepEqual(ids(all, "right wrist"), ["stance", "step"]);
  assert.deepEqual(ids(all, "left knee"), ["stance", "jab", "one-two"]);
  // Unknown or missing place: stand-still basics only, and no loading moves in the warm-up.
  assert.deepEqual(ids(all, ""), ["stance"]);
  assert.deepEqual(ids(all, "somewhere odd"), ["stance"]);
  const vague = buildBasicPlan({ views: views(all), pain: "mild", painWhere: "", minutes: 20 })!;
  assert.ok(!vague.warmup.some((l) => /Bounce|March|Circle/.test(l)));
  for (const minutes of SESSION_MINUTES) {
    const normal = buildBasicPlan({ views: views(all), pain: "none", painWhere: "", minutes })!;
    const mild = buildBasicPlan({ views: views(all), pain: "mild", painWhere: "", minutes })!;
    assert.ok(rounds(mild) < rounds(normal));
  }
});

test("AI output is cleaned", () => {
  const block = (techniqueId: string) => ({ techniqueId, rounds: 99, workSec: 1, restSec: 999, instructions: ["Ask a coach to watch.", "Use a mirror."], selfCheck: "Have a partner check." });
  const raw = { intro: "Your form looks great.", warmup: ["March."], cooldown: [], blocks: [block("cross"), block("stance"), block("stance"), block("made-up")] };
  const plan = sanitizeAiPlan(raw, { views: views({}), pain: "none", painWhere: "", minutes: 20 })!;
  assert.deepEqual(plan.blocks.map((b) => b.techniqueId), ["stance"]);
  const [b] = plan.blocks;
  assert.deepEqual([b!.rounds, b!.workSec, b!.restSec], [5, 60, 90]);
  assert.deepEqual(b!.instructions, ["Use a mirror."]);
  assert.equal(b!.selfCheck, "check");
  assert.ok(!/form/.test(plan.intro) && plan.cooldown.length);
  assert.ok(seconds(plan) <= blockBudgetSec(20, "none"));
  assert.equal(sanitizeAiPlan({ blocks: [block("made-up")] }, { views: views({}), pain: "none", painWhere: "", minutes: 20 }), null);
});

test("AI wording: harmless lines stay, unsafe lines go, pain uses fixed text", () => {
  const keep = [
    "Compare with an instructional video.",
    "No partner needed.",
    "Never push through pain.",
    "Stop when your form is getting sloppy.",
    "Wear trainers on a hard floor.",
    "Keep your weight even.",
  ];
  const drop = ["Hit a heavy bag.", "Hold dumbbells.", "Push through the pain.", "Punch at full power.", "Your technique looks great.", "No rush, ask a coach."];
  const run = (instructions: string[], pain: "none" | "mild") =>
    sanitizeAiPlan(
      { intro: "Go hard.", blocks: [{ techniqueId: "stance", rounds: 1, workSec: 60, restSec: 60, instructions, selfCheck: "Mine." }] },
      { views: views({}), pain, painWhere: "knee", minutes: 20 },
    )!.blocks[0]!;
  for (const l of keep) assert.deepEqual(run([l], "none").instructions, [l]);
  for (const l of drop) assert.deepEqual(run([l], "none").instructions, ["drill", "cue"], l);
  const mild = run(["Squat deep."], "mild");
  assert.ok(!mild.instructions.includes("Squat deep."));
  assert.equal(mild.selfCheck, "check");
  // Spare time goes into more rounds.
  assert.equal(run([], "none").rounds, 5);
});
