import test from "node:test";
import assert from "node:assert/strict";
import { writeUserData } from "@/features/user-data/lib/user-data-store";
import { MAX_ITEMS, type Plan, type Promised, type SavedTalk } from "./model";
import { plans, promises, readHistory, talks, updateHistory } from "./store";

let seq = 0;
/** A fresh username per test, so tests never share files. */
const user = (name: string) => `${name}-${++seq}`;

const plan = (id: string, about = `Plan ${id}`): Plan => ({
  id,
  about,
  calm: "",
  them: "",
  say: "",
  agree: "",
  followUpDay: "2026-03-02",
  createdDay: "2026-03-01",
  doneDay: null,
  outcome: "",
});

test("a new user has no plans, talks or promises", async () => {
  const name = user("empty");
  assert.deepEqual(await plans.read(name), []);
  assert.deepEqual(await talks.read(name), []);
  assert.deepEqual(await promises.read(name), []);
});

test("plans are stored per user and never leak to another user", async () => {
  const alice = user("alice");
  const bob = user("bob");
  await plans.update(alice, () => [plan("a1", "Flatmate and the cleaning")]);
  assert.deepEqual((await plans.read(alice)).map((p) => p.id), ["a1"]);
  assert.deepEqual(await plans.read(bob), []);
  await plans.update(bob, () => []);
  assert.deepEqual((await plans.read(alice)).map((p) => p.id), ["a1"]);
});

test("a stored list keeps only valid records", async () => {
  const name = user("dirty");
  const good = plan("ok");
  await writeUserData(name, "people.plans", [good, { id: "broken" }, null, "text"]);
  assert.deepEqual((await plans.read(name)).map((p) => p.id), ["ok"]);
});

test("a stored value that is not a list reads as empty", async () => {
  const name = user("notlist");
  await writeUserData(name, "people.talks", { items: [] });
  assert.deepEqual(await talks.read(name), []);
});

test("a list is capped at MAX_ITEMS and keeps the newest first", async () => {
  const name = user("cap");
  const many = Array.from({ length: MAX_ITEMS + 5 }, (_, i) => plan(`p${i}`));
  await plans.update(name, () => many);
  const kept = await plans.read(name);
  assert.equal(kept.length, MAX_ITEMS);
  assert.equal(kept[0].id, "p0");
});

test("saved talks and promises round-trip for their owner only", async () => {
  const owner = user("owner");
  const other = user("other");
  const talk: SavedTalk = {
    id: "t1",
    who: "flatmate",
    wentWell: "Stayed calm",
    tryInstead: "Ask first",
    sayThis: "Can we agree a time?",
    habits: { asked: true, noBlame: true, named: false },
    createdDay: "2026-03-01",
  };
  const promised: Promised = { id: "m1", text: "Clean the kitchen", createdDay: "2026-03-01", checkedDay: "2026-03-01", status: "open" };
  await talks.update(owner, () => [talk]);
  await promises.update(owner, () => [promised]);
  assert.deepEqual(await talks.read(owner), [talk]);
  assert.deepEqual(await promises.read(owner), [promised]);
  assert.deepEqual(await talks.read(other), []);
  assert.deepEqual(await promises.read(other), []);
});

test("history is off and empty until the person turns saving on", async () => {
  const name = user("history-off");
  assert.deepEqual(await readHistory(name, "negotiation"), { on: false, items: [] });
  assert.deepEqual(await readHistory(name, "executive-eq"), { on: false, items: [] });
});

test("history treats a damaged on flag as off", async () => {
  const name = user("history-bad");
  await writeUserData(name, "people.history.negotiation", { on: "yes", items: [] });
  assert.equal((await readHistory(name, "negotiation")).on, false);
});

test("history stores valid items per kind and skips invalid ones", async () => {
  const name = user("history-kind");
  const item = { id: "eq1", at: "2026-03-01", grade: "B", status: "Maintained" };
  await updateHistory(name, "executive-eq", (h) => ({ on: true, items: [...h.items, item, { id: "bad" }] }));
  const eq = await readHistory(name, "executive-eq");
  assert.equal(eq.on, true);
  assert.deepEqual(eq.items, [item]);
  assert.deepEqual(await readHistory(name, "negotiation"), { on: false, items: [] });
});

test("history is scoped to its owner", async () => {
  const owner = user("history-owner");
  const other = user("history-other");
  await updateHistory(owner, "negotiation", () => ({ on: true, items: [] }));
  assert.equal((await readHistory(owner, "negotiation")).on, true);
  assert.equal((await readHistory(other, "negotiation")).on, false);
});

test("unsafe usernames are refused and never reach the disk", async () => {
  for (const bad of ["../escape", "a/b", "", ".."]) {
    await assert.rejects(plans.read(bad), /Invalid username/);
  }
});
