import { test } from "node:test";
import assert from "node:assert/strict";
import { writeUserData } from "@/features/user-data/lib/user-data-store";
import { getDebateRecord } from "./record";
import { DEBATE_TOOL_ID, PAST_KEY, SESSION_KEY } from "./constants";

const NS = `sessions-${DEBATE_TOOL_ID}`;

type Verdict = { winner: "pro" | "con" | "tie"; pro_score: number; con_score: number };

function judge(v: Verdict) {
  return {
    ...v,
    strongest_argument: { side: "pro", claim: "Strong claim" },
    weakest_argument: { side: "con", claim: "Weak claim" },
    reasoning: "Fake reasoning.",
    judge_comments: "## For: do this next time\n- Be clearer.",
    status: "success",
  };
}

/** Writes a sessions file for one user directly, so updatedAt values are fixed and the clock is not used. */
async function seed(
  username: string,
  sessions: Array<{ id: string; name?: string; updatedAt: string; data: Record<string, string> }>,
) {
  const file = {
    sessions: sessions.map((s) => ({
      id: s.id,
      name: s.name ?? `Session ${s.id}`,
      createdAt: s.updatedAt,
      updatedAt: s.updatedAt,
    })),
    data: Object.fromEntries(sessions.map((s) => [s.id, s.data])),
  };
  await writeUserData(username, NS, file);
}

test("happy path: a judged session is listed with its scores and outcome", async () => {
  await seed("record-happy", [
    {
      id: "s1",
      updatedAt: "2026-01-02T10:00:00.000Z",
      data: {
        [SESSION_KEY]: JSON.stringify({ topic: "Zoos are ethical", userSide: "pro", verdict: judge({ winner: "pro", pro_score: 7, con_score: 4 }) }),
      },
    },
  ]);
  const record = await getDebateRecord("record-happy");
  assert.equal(record.totals.judged, 1);
  assert.equal(record.totals.proWins, 1);
  assert.equal(record.totals.won, 1);
  assert.equal(record.totals.lost, 0);
  assert.deepEqual(record.entries[0], {
    sessionId: "s1",
    name: "Session s1",
    topic: "Zoos are ethical",
    userSide: "pro",
    updatedAt: "2026-01-02T10:00:00.000Z",
    winner: "pro",
    proScore: 7,
    conScore: 4,
  });
});

test("empty state: a user with no debate sessions gets an empty record", async () => {
  const record = await getDebateRecord("record-empty-nobody");
  assert.deepEqual(record, {
    entries: [],
    totals: { judged: 0, proWins: 0, conWins: 0, ties: 0, won: 0, lost: 0 },
  });
});

test("a session with no verdict is not counted", async () => {
  await seed("record-unjudged", [
    {
      id: "s1",
      updatedAt: "2026-01-02T10:00:00.000Z",
      data: { [SESSION_KEY]: JSON.stringify({ topic: "Open debate", userSide: "con", verdict: null }) },
    },
  ]);
  const record = await getDebateRecord("record-unjudged");
  assert.equal(record.totals.judged, 0);
  assert.deepEqual(record.entries, []);
});

test("invalid input: damaged JSON and malformed verdicts are skipped, not thrown", async () => {
  await seed("record-broken", [
    { id: "bad-json", updatedAt: "2026-01-03T00:00:00.000Z", data: { [SESSION_KEY]: "{not json" } },
    { id: "bad-shape", updatedAt: "2026-01-02T00:00:00.000Z", data: { [SESSION_KEY]: JSON.stringify({ topic: "x", verdict: { winner: "maybe" } }) } },
    { id: "bad-past", updatedAt: "2026-01-01T00:00:00.000Z", data: { [PAST_KEY]: "[1,2" } },
    {
      id: "good",
      updatedAt: "2026-01-01T00:00:00.000Z",
      data: { [SESSION_KEY]: JSON.stringify({ topic: "Good", userSide: "con", verdict: judge({ winner: "con", pro_score: 3, con_score: 8 }) }) },
    },
  ]);
  const record = await getDebateRecord("record-broken");
  assert.equal(record.totals.judged, 1);
  assert.equal(record.entries[0].sessionId, "good");
  assert.equal(record.totals.won, 1);
});

test("won/lost: counted only for a single-side user, and draws or 'both' are not counted", async () => {
  const cases: Array<{ name: string; userSide: string | undefined; winner: "pro" | "con" | "tie"; won: number; lost: number }> = [
    { name: "pro user, pro wins", userSide: "pro", winner: "pro", won: 1, lost: 0 },
    { name: "pro user, con wins", userSide: "pro", winner: "con", won: 0, lost: 1 },
    { name: "con user, con wins", userSide: "con", winner: "con", won: 1, lost: 0 },
    { name: "con user, pro wins", userSide: "con", winner: "pro", won: 0, lost: 1 },
    { name: "con user, draw", userSide: "con", winner: "tie", won: 0, lost: 0 },
    { name: "both sides, pro wins", userSide: "both", winner: "pro", won: 0, lost: 0 },
    { name: "no side recorded", userSide: undefined, winner: "con", won: 0, lost: 0 },
  ];
  for (const [i, c] of cases.entries()) {
    const username = `record-won-${i}`;
    await seed(username, [
      {
        id: "s1",
        updatedAt: "2026-01-02T00:00:00.000Z",
        data: { [SESSION_KEY]: JSON.stringify({ topic: c.name, userSide: c.userSide, verdict: judge({ winner: c.winner, pro_score: 5, con_score: 5 }) }) },
      },
    ]);
    const record = await getDebateRecord(username);
    assert.equal(record.totals.won, c.won, c.name);
    assert.equal(record.totals.lost, c.lost, c.name);
    assert.equal(record.totals.judged, 1, c.name);
  }
});

test("totals count draws and each winner across the whole record", async () => {
  await seed("record-totals", [
    { id: "a", updatedAt: "2026-01-04T00:00:00.000Z", data: { [SESSION_KEY]: JSON.stringify({ topic: "A", userSide: "pro", verdict: judge({ winner: "pro", pro_score: 6, con_score: 5 }) }) } },
    { id: "b", updatedAt: "2026-01-03T00:00:00.000Z", data: { [SESSION_KEY]: JSON.stringify({ topic: "B", userSide: "con", verdict: judge({ winner: "tie", pro_score: 5, con_score: 5 }) }) } },
    { id: "c", updatedAt: "2026-01-02T00:00:00.000Z", data: { [SESSION_KEY]: JSON.stringify({ topic: "C", userSide: "pro", verdict: judge({ winner: "con", pro_score: 2, con_score: 9 }) }) } },
  ]);
  const { totals } = await getDebateRecord("record-totals");
  assert.deepEqual(totals, { judged: 3, proWins: 1, conWins: 1, ties: 1, won: 1, lost: 1 });
});

test("past verdicts from replaced debates stay in the record", async () => {
  await seed("record-past", [
    {
      id: "s1",
      updatedAt: "2026-01-05T00:00:00.000Z",
      data: {
        [PAST_KEY]: JSON.stringify([
          { topic: "Old debate", userSide: "con", winner: "con", pro_score: 4, con_score: 7, at: "2026-01-01T09:00:00.000Z" },
        ]),
      },
    },
  ]);
  const record = await getDebateRecord("record-past");
  assert.equal(record.totals.judged, 1);
  assert.equal(record.totals.won, 1);
  assert.equal(record.entries[0].topic, "Old debate");
  assert.equal(record.entries[0].updatedAt, "2026-01-01T09:00:00.000Z");
});

test("entries are newest first and only the newest 10 are listed, while totals cover all", async () => {
  const sessions = Array.from({ length: 12 }, (_, i) => ({
    id: `s${String(i).padStart(2, "0")}`,
    updatedAt: `2026-01-${String(i + 1).padStart(2, "0")}T00:00:00.000Z`,
    data: { [SESSION_KEY]: JSON.stringify({ topic: `Topic ${i}`, userSide: "pro", verdict: judge({ winner: "pro", pro_score: 6, con_score: 4 }) }) },
  }));
  await seed("record-limit", sessions);
  const record = await getDebateRecord("record-limit");
  assert.equal(record.totals.judged, 12);
  assert.equal(record.entries.length, 10);
  assert.equal(record.entries[0].topic, "Topic 11");
  assert.equal(record.entries[9].topic, "Topic 2");
});

test("owner scoping: another user's debates never appear in my record", async () => {
  const verdict = JSON.stringify({ topic: "Private to Alice", userSide: "pro", verdict: judge({ winner: "pro", pro_score: 9, con_score: 1 }) });
  await seed("record-alice", [{ id: "s1", updatedAt: "2026-01-02T00:00:00.000Z", data: { [SESSION_KEY]: verdict } }]);
  await seed("record-bob", []);

  const bob = await getDebateRecord("record-bob");
  assert.equal(bob.totals.judged, 0);
  assert.deepEqual(bob.entries, []);

  const alice = await getDebateRecord("record-alice");
  assert.equal(alice.totals.judged, 1);
});
