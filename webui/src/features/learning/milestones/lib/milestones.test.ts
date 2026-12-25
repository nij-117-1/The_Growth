// src/features/learning/milestones/lib/milestones.test.ts
/**
 * Tests for the pure milestone logic. Run from webui/ with:
 *   node -e "require('jiti')(process.cwd())('./src/features/learning/milestones/lib/milestones.test.ts')"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  addEvidenceTo,
  appendDrafts,
  applyDraft,
  canTransition,
  computeSummary,
  criterionHint,
  moveMilestone,
  nextMilestone,
  nextOrder,
  normalizeList,
  portfolioMarkdown,
  portfolioOf,
  progressPercent,
  removeEvidenceFrom,
  renumber,
  sortMilestones,
  transitionMilestone,
  validateDraft,
  validateEvidence,
} from "./milestones";
import { SuggestionSchema, normalizeSuggestions, suggestionInstructions } from "./suggestions";
import { describeLink, treeNodes } from "./tree-link";
import type { Milestone, MilestoneDraft } from "../types";

const T0 = "2025-01-01T00:00:00.000Z";
let n = 0;
const id = () => `id${++n}`;

function ms(over: Partial<Milestone> = {}): Milestone {
  return {
    id: id(),
    title: "Hold a pad session",
    skill: "Boxing",
    criterion: "Can hold a 3-round pad session with correct guard",
    verification: "coach",
    status: "not_started",
    achievedAt: null,
    order: 0,
    evidence: [],
    createdAt: T0,
    updatedAt: T0,
    ...over,
  };
}

const draft: MilestoneDraft = { title: "Head", skill: "Drawing", criterion: "Can draw a head in proportion from three angles", verification: "portfolio" };

test("sort is by order then creation, and renumber closes gaps", () => {
  const a = ms({ id: "a", order: 5 });
  const b = ms({ id: "b", order: 2 });
  const c = ms({ id: "c", order: 2, createdAt: "2025-02-01T00:00:00.000Z" });
  assert.deepEqual(sortMilestones([a, c, b]).map((m) => m.id), ["b", "c", "a"]);
  assert.deepEqual(renumber([a, c, b]).map((m) => m.order), [0, 1, 2]);
  assert.equal(nextOrder([]), 0);
  assert.equal(nextOrder([a, b]), 6);
});

test("moveMilestone swaps neighbours and ignores the ends and unknown ids", () => {
  const list = [ms({ id: "a", order: 0 }), ms({ id: "b", order: 1 }), ms({ id: "c", order: 2 })];
  assert.deepEqual(moveMilestone(list, "c", -1).map((m) => m.id), ["a", "c", "b"]);
  assert.deepEqual(moveMilestone(list, "a", -1).map((m) => m.id), ["a", "b", "c"]);
  assert.deepEqual(moveMilestone(list, "c", 1).map((m) => m.id), ["a", "b", "c"]);
  assert.deepEqual(moveMilestone(list, "zzz", 1).map((m) => m.id), ["a", "b", "c"]);
});

test("status transitions set and clear achievedAt, and refuse an undo to not started", () => {
  const start = ms();
  const working = transitionMilestone(start, "working", T0);
  assert.equal(working.status, "working");
  const done = transitionMilestone(working, "achieved", "2025-03-01T00:00:00.000Z");
  assert.equal(done.achievedAt, "2025-03-01T00:00:00.000Z");
  const undone = transitionMilestone(done, "working", T0);
  assert.equal(undone.status, "working");
  assert.equal(undone.achievedAt, null);
  assert.throws(() => transitionMilestone(done, "not_started", T0));
  assert.equal(canTransition("not_started", "achieved"), true);
  assert.equal(transitionMilestone(start, "not_started", T0), start);
});

test("progress percent rounds and handles an empty list", () => {
  assert.equal(progressPercent([]), 0);
  assert.equal(progressPercent([{ status: "achieved" }, { status: "working" }, { status: "not_started" }]), 33);
  assert.equal(progressPercent([{ status: "achieved" }]), 100);
});

test("validateDraft trims, bounds and requires an observable criterion", () => {
  const ok = validateDraft({ ...draft, title: "  Head  " });
  assert.ok(ok.ok && ok.value.title === "Head");
  assert.equal(validateDraft({ ...draft, title: "  " }).ok, false);
  assert.equal(validateDraft({ ...draft, criterion: "short" }).ok, false);
  assert.equal(validateDraft({ ...draft, title: "x".repeat(121) }).ok, false);
  assert.equal(validateDraft({ ...draft, verification: "magic" as never }).ok, false);
  assert.equal(validateDraft({ ...draft, nodeId: "n1" }).ok, false);
  assert.equal(validateDraft(null).ok, false);
});

test("validateEvidence accepts only http(s) links and non-empty text", () => {
  assert.equal(validateEvidence({ kind: "link", url: "https://example.com/a" }).ok, true);
  assert.equal(validateEvidence({ kind: "link", url: "javascript:alert(1)" }).ok, false);
  assert.equal(validateEvidence({ kind: "link", url: "" }).ok, false);
  assert.equal(validateEvidence({ kind: "note", text: "  " }).ok, false);
  assert.equal(validateEvidence({ kind: "reflection", text: "I learned a lot" }).ok, true);
  assert.equal(validateEvidence({ kind: "note", text: "x".repeat(2001) }).ok, false);
});

test("appendDrafts adds after the ladder, tagged with the subject", () => {
  const current = [ms({ id: "a", order: 3 })];
  const out = appendDrafts(current, [draft, draft], T0, "s1", id);
  assert.equal(out.length, 3);
  assert.deepEqual(out.slice(1).map((m) => m.order), [4, 5]);
  assert.ok(out.slice(1).every((m) => m.masterSubjectId === "s1" && m.status === "not_started"));
});

test("applyDraft drops the node when the tree link is removed", () => {
  const linked = ms({ treeId: "t1", nodeId: "n1" });
  const edited = applyDraft(linked, { ...draft }, T0);
  assert.equal(edited.treeId, undefined);
  assert.equal(edited.nodeId, undefined);
  assert.equal(applyDraft(linked, { ...draft, treeId: "t1", nodeId: "n2" }, T0).nodeId, "n2");
});

test("evidence add and remove", () => {
  const m = addEvidenceTo(ms(), { kind: "note", text: "Coach watched round 3" }, "e1", T0);
  assert.equal(m.evidence.length, 1);
  assert.equal(removeEvidenceFrom(m, "e1", T0).evidence.length, 0);
  let full = ms();
  for (let i = 0; i < 30; i++) full = addEvidenceTo(full, { kind: "note", text: "x" }, `e${i}`, T0);
  assert.throws(() => addEvidenceTo(full, { kind: "note", text: "x" }, "more", T0));
});

test("normalizeList repairs junk and drops unusable records", () => {
  const list = normalizeList([
    null,
    { id: "a" },
    { id: "b", title: "T", criterion: "Can do the thing well", createdAt: T0, status: "bogus", verification: "x", achievedAt: "2025-05-05T00:00:00.000Z", evidence: [{ id: "e", kind: "link", url: "javascript:x", createdAt: T0 }, { id: "f", kind: "note", text: "ok", createdAt: T0 }] },
    { id: "c", title: "T", criterion: "Can do the thing well", createdAt: T0, status: "achieved", nodeId: "orphan" },
  ]);
  assert.equal(list.length, 2);
  assert.equal(list[0].status, "not_started");
  assert.equal(list[0].achievedAt, null);
  assert.equal(list[0].verification, "self-check");
  assert.equal(list[0].evidence.length, 1);
  assert.equal(list[1].achievedAt, T0);
  assert.equal(list[1].nodeId, undefined);
  assert.deepEqual(normalizeList("nope"), []);
});

test("next milestone and summary", () => {
  const list = [
    ms({ id: "a", order: 0, title: "A", status: "achieved", achievedAt: "2025-02-01T00:00:00.000Z", evidence: [{ id: "e", kind: "note", text: "x", createdAt: T0 }] }),
    ms({ id: "b", order: 1, title: "B", status: "working" }),
    ms({ id: "c", order: 2, title: "C", status: "achieved", achievedAt: "2025-04-01T00:00:00.000Z" }),
  ];
  assert.equal(nextMilestone(list)?.title, "B");
  assert.deepEqual(computeSummary(list), { total: 3, achieved: 2, inProgress: 1, nextMilestoneTitle: "B", lastAchievedAt: "2025-04-01T00:00:00.000Z", evidenceCount: 1 });
  assert.deepEqual(computeSummary([]), { total: 0, achieved: 0, inProgress: 0, nextMilestoneTitle: null, lastAchievedAt: null, evidenceCount: 0 });
});

test("portfolio is achieved milestones in date order", () => {
  const list = [
    ms({ id: "late", status: "achieved", achievedAt: "2025-06-01T00:00:00.000Z" }),
    ms({ id: "no", status: "working" }),
    ms({ id: "early", status: "achieved", achievedAt: "2025-01-05T00:00:00.000Z" }),
  ];
  assert.deepEqual(portfolioOf(list).map((m) => m.id), ["early", "late"]);
});

test("portfolioMarkdown renders evidence, quotes user text and escapes titles", () => {
  const m = ms({
    title: "Guard [basics] # 1",
    status: "achieved",
    achievedAt: "2025-03-02T10:00:00.000Z",
    evidence: [
      { id: "1", kind: "reflection", text: "## Fake heading\n---\nSecond line", createdAt: "2025-03-02T10:00:00.000Z" },
      { id: "2", kind: "link", text: "Video", url: "https://example.com/a b", createdAt: "2025-03-01T10:00:00.000Z" },
    ],
  });
  const md = portfolioMarkdown([m, ms({ status: "working" })], "Thai boxing");
  assert.ok(md.startsWith("# Portfolio: Thai boxing"));
  assert.ok(md.includes("## 2025-03-02: Guard \\[basics\\] \\# 1"));
  assert.ok(md.includes("> ## Fake heading\n> ---\n> Second line"));
  assert.ok(md.includes("[Video](<https://example.com/a%20b>)"));
  assert.ok(md.indexOf("(2025-03-01)") < md.indexOf("(2025-03-02)"), "evidence in date order");
  assert.equal((md.match(/^## /gm) ?? []).length, 1, "only the milestone is a section");
  assert.ok(portfolioMarkdown([]).includes("No milestones achieved yet."));
  assert.ok(portfolioMarkdown([ms({ status: "achieved", achievedAt: T0 })]).includes("_No evidence attached._"));
});

test("criterionHint nudges toward a can-do statement", () => {
  assert.equal(criterionHint("Can draw a head in proportion"), null);
  assert.ok(criterionHint("Understand perspective deeply"));
  assert.equal(criterionHint("short"), null);
});

test("suggestion schema and normalisation", () => {
  const good = {
    progression_reasoning: "Basics first.",
    safety_note: "",
    milestones: Array.from({ length: 4 }, (_, i) => ({ title: `Step ${i}`, criterion: "Can do something observable", verification: "self-check" as const, why: "w", difficulty: 2 })),
  };
  assert.equal(SuggestionSchema.safeParse(good).success, true);
  assert.equal(SuggestionSchema.safeParse({ ...good, milestones: good.milestones.slice(0, 3) }).success, false);
  assert.equal(SuggestionSchema.safeParse({ ...good, milestones: [...good.milestones, ...good.milestones, { ...good.milestones[0] }] }).success, false);
  const batch = normalizeSuggestions(
    { ...good, milestones: [...good.milestones, { ...good.milestones[0], title: "step 0" }, { ...good.milestones[1], title: "  " }] },
    { skill: "Boxing", treeId: "t1", nodeId: "n1" },
    ["Step 3"],
  );
  assert.deepEqual(batch.suggestions.map((s) => s.title), ["Step 0", "Step 1", "Step 2"]);
  assert.equal(batch.suggestions[0].nodeId, "n1");
  assert.equal(normalizeSuggestions(good, { skill: "x" }).suggestions[0].treeId, undefined);
});

test("instructions follow the subject kind", () => {
  assert.ok(suggestionInstructions("physical").includes("has no human coach"));
  assert.ok(suggestionInstructions("physical").includes("health professional"));
  const coached = { progression_reasoning: "r", safety_note: "", milestones: Array.from({ length: 4 }, () => ({ title: "t", criterion: "Can do it", verification: "coach", why: "w", difficulty: 1 })) };
  assert.equal(SuggestionSchema.safeParse(coached).success, false);
  assert.ok(suggestionInstructions("creative").includes("portfolio"));
  assert.ok(suggestionInstructions(undefined).includes("knowledge subject"));
  assert.ok(suggestionInstructions("physical").indexOf("progression_reasoning") < suggestionInstructions("physical").indexOf("difficulty (1"));
});

test("tree links read root skill ids and flag broken links", () => {
  const levels = [{ level_name: "L1", root_skills: ["Guard", "Jab"], root_skill_ids: ["g", "j"], how_it_works: "h", proof_of_mastery: "p", unlock_condition: "u" }];
  assert.deepEqual(treeNodes(levels).map((x) => x.id), ["g", "j"]);
  const trees = [{ id: "t", topic: "Boxing", skills: [{ id: "g", name: "Guard", level: "L1" }] }];
  assert.deepEqual(describeLink({ treeId: "t", nodeId: "g" }, trees), { topic: "Boxing", skill: "Guard", broken: false });
  assert.equal(describeLink({ treeId: "t", nodeId: "gone" }, trees)?.broken, true);
  assert.equal(describeLink({ treeId: "gone" }, trees)?.broken, true);
  assert.equal(describeLink({}, trees), null);
});
