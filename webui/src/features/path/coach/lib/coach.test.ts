import test from "node:test";
import assert from "node:assert/strict";
import type { CareerPath, PathDoc, ScoreDoc } from "../../types";
import { COACH_LIMITS, CommentTextSchema, InviteSchema, type CoachDoc } from "../types";
import { toReport } from "./report";
import { normalizeCoachDoc } from "./rules";
import { createCoachService } from "./service";

const path = (id: string): CareerPath => ({
  id,
  goal: `Goal ${id}`,
  field: "Running",
  pack: "sport",
  country: "SECRET-COUNTRY",
  hoursPerWeek: 7,
  stages: [{ id: "s1", title: "Base", summary: "", checkpoints: [{ id: "c1", text: "Run 5 km", done: true }] }],
  stageId: "s1",
  aiDrafted: false,
  sources: [],
  createdAt: "x",
  updatedAt: "x",
});

function world() {
  const files = new Map<string, CoachDoc>();
  const paths: Record<string, PathDoc> = { learner: { activeId: "p1", paths: [path("p1"), path("p2")] } };
  const scores: ScoreDoc = {
    metrics: [{ id: "m", pathId: "p1", name: "800 m", unit: "s", better: "lower", target: null }],
    scores: [{ id: "r", pathId: "p1", metricId: "m", value: 130, date: "2026-01-01", note: "SECRET-NOTE" }],
  };
  let n = 0;
  const clock = { now: "2026-03-01T10:00:00.000Z" };
  const read = async (user: string) => structuredClone(files.get(user) ?? normalizeCoachDoc(null));
  const service = createCoachService({
    readCoach: read,
    updateCoach: async (user, change) => void files.set(user, normalizeCoachDoc(change(await read(user)))),
    readPaths: async (user) => paths[user] ?? { activeId: null, paths: [] },
    readScores: async () => scores,
    id: () => `id${++n}`,
    now: () => clock.now,
  });
  const invite = async (coach = "coach", pathId = "p1", shareScores = false) => {
    await service.invite("learner", { coach, pathId, shareScores, acknowledged: true });
    return files.get("learner")!.grants.at(-1)!.id;
  };
  const accepted = async (shareScores = false) => {
    const id = await invite("coach", "p1", shareScores);
    await service.accept("coach", "learner", id);
    return id;
  };
  return { service, files, clock, invite, accepted };
}

const denied = async (service: ReturnType<typeof world>["service"], me: string, pathId = "p1", learner = "learner") => {
  assert.equal(await service.view(me, learner, pathId), null);
  await assert.rejects(service.comment(me, learner, pathId, "hi"), /cannot see/);
  await assert.rejects(service.confirm(me, learner, pathId, "c1", true), /cannot see/);
};

test("a pending invitation shows and allows nothing", async () => {
  const { service, invite } = world();
  await invite();
  await denied(service, "coach");
  assert.deepEqual((await service.coaching("coach")).map((i) => [i.status, i.goal]), [["pending", null]]);
});

test("only the invited person, only the granted path", async () => {
  const { service, accepted, files } = world();
  const id = await accepted();
  assert.equal((await service.view("coach", "learner", "p1"))?.goal, "Goal p1");
  await denied(service, "coach", "p2");
  await denied(service, "stranger");
  await denied(service, "Coach");
  await denied(service, "coach", "p1", "nobody");
  assert.equal(files.has("nobody"), false);
  await assert.rejects(service.accept("stranger", "learner", id), /no longer open/);
  await service.leave("stranger", "learner", id);
  assert.ok(await service.view("coach", "learner", "p1"));
});

test("a forged pointer in the coach's own file gives no access", async () => {
  const { service, files } = world();
  files.set("stranger", normalizeCoachDoc({ incoming: [{ learner: "learner", grantId: "id1" }] }));
  assert.deepEqual(await service.coaching("stranger"), []);
  await denied(service, "stranger");
});

test("ending by either side stops access at once and cannot be undone by accepting", async () => {
  for (const who of ["learner", "coach"]) {
    const { service, accepted } = world();
    const id = await accepted();
    if (who === "learner") await service.endMine("learner", id);
    else await service.leave("coach", "learner", id);
    await denied(service, "coach");
    await assert.rejects(service.accept("coach", "learner", id), /no longer open/);
    assert.deepEqual(await service.coaching("coach"), []);
  }
});

test("invitations expire", async () => {
  const { service, invite, clock } = world();
  const id = await invite();
  clock.now = "2026-04-01T10:00:00.000Z";
  await assert.rejects(service.accept("coach", "learner", id), /no longer open/);
});

test("scores and private fields are shared only as chosen", async () => {
  const { service, accepted } = world();
  const id = await accepted(false);
  assert.equal((await service.view("coach", "learner", "p1"))?.measures, null);
  await service.setShareScores("learner", id, true);
  const view = await service.view("coach", "learner", "p1");
  assert.equal(view?.measures?.[0].results[0].value, 130);
  assert.doesNotMatch(JSON.stringify(view), /SECRET|hoursPerWeek|sources/);
});

test("comments are capped, rate limited and deletable only by the learner's own record", async () => {
  const { service, accepted, files, clock } = world();
  const id = await accepted();
  for (let i = 0; i < COACH_LIMITS.commentsPerHour; i++) await service.comment("coach", "learner", "p1", "ok");
  await assert.rejects(service.comment("coach", "learner", "p1", "ok"), /one hour/);
  clock.now = "2026-03-01T12:00:00.000Z";
  await service.comment("coach", "learner", "p1", "later");
  const first = files.get("learner")!.grants[0].comments[0].id;
  await service.deleteComment("coach", id, first);
  assert.equal(files.get("learner")!.grants[0].comments.length, COACH_LIMITS.commentsPerHour + 1);
  await service.deleteComment("learner", id, first);
  assert.equal(files.get("learner")!.grants[0].comments.length, COACH_LIMITS.commentsPerHour);
});

test("confirming does not change the path and appears in the report", async () => {
  const { service, accepted, files } = world();
  await accepted();
  await assert.rejects(service.confirm("coach", "learner", "p1", "nope", true), /removed/);
  await service.confirm("coach", "learner", "p1", "c1", true);
  assert.equal((await service.view("coach", "learner", "p1"))?.stages[0].checkpoints[0].confirmed, true);
  const report = toReport(path("p1"), files.get("learner")!.grants, null, "2026-03-01");
  assert.match(report, /\[x\] Run 5 km \(coach confirmed\)/);
  assert.doesNotMatch(report, /SECRET/);
});

test("invites: same result for any name, limited, and validated", async () => {
  const { invite, service } = world();
  await invite("someone_who_does_not_exist");
  await assert.rejects(invite("learner"), /yourself/);
  await assert.rejects(invite("someone_who_does_not_exist"), /already invited/);
  await assert.rejects(service.invite("learner", { coach: "x", pathId: "other", shareScores: false, acknowledged: true }), /no longer exists/);
  for (let i = 0; i < COACH_LIMITS.open - 1; i++) await invite(`c${i}`);
  await assert.rejects(invite("one-too-many"), /today|End one/);
  for (const coach of ["..", ".", "../x", "a/b", "", "x".repeat(65)]) {
    assert.equal(InviteSchema.safeParse({ coach, pathId: "p1", shareScores: false, acknowledged: true }).success, false);
  }
  assert.equal(InviteSchema.safeParse({ coach: "a", pathId: "p1", shareScores: false, acknowledged: false }).success, false);
  assert.equal(CommentTextSchema.safeParse("x".repeat(1001)).success, false);
  assert.equal(CommentTextSchema.safeParse(" \u0000 ").success, false);
});
