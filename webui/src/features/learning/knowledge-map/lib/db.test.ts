/**
 * Storage rules for knowledge maps: subject scoping, owner isolation, version checks, and the map cap.
 * Runs against a temporary DATA_DIR (see /tmp/opencode/run-test.cjs). Fake users only.
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { updateMasterSubjectFile } from "@/features/master-subject/lib/store";
import { writeUserData } from "@/features/user-data/lib/user-data-store";
import { createMap, deleteMap, getMap, listMaps, saveMap, setMapGuide } from "./db";
import { MAX_MAPS, type KnowledgeMap } from "../types";

let seq = 0;
/** A fresh user name per test, so tests never share files. */
function user(prefix: string): string {
  seq += 1;
  return `${prefix}-${seq}`;
}

/** Gives the user two master subjects and makes `activeId` the one in use. */
async function setSubjects(username: string, activeId: string | null, legacyId: string | null = "subj-a") {
  const stamp = "2026-01-01T00:00:00.000Z";
  await updateMasterSubjectFile(username, (file) => {
    file.subjects = ["subj-a", "subj-b"].map((id) => ({
      id,
      name: `Subject ${id}`,
      description: "",
      kind: "knowledge",
      profile: {},
      createdAt: stamp,
      updatedAt: stamp,
    }));
    file.activeId = activeId;
    file.legacyId = legacyId;
  });
}

describe("createMap", () => {
  it("refuses to create a map when no master subject is active", async () => {
    const name = user("nora");
    await assert.rejects(createMap(name, "Gardening"), /Choose a master subject first/);
  });

  it("stores the map under the active subject, owned by the user, at version 0", async () => {
    const name = user("ana");
    await setSubjects(name, "subj-a");
    const map = await createMap(name, "Gardening");
    assert.equal(map.owner, name);
    assert.equal(map.masterSubjectId, "subj-a");
    assert.equal(map.subject, "Gardening");
    assert.equal(map.root.title, "Gardening");
    assert.equal(map.version, 0);
    assert.deepEqual(await getMap(name, map.id), map);
  });
});

describe("subject scoping", () => {
  it("lists a map only under the subject it was created in", async () => {
    const name = user("ben");
    await setSubjects(name, "subj-a");
    const map = await createMap(name, "Sourdough");

    await setSubjects(name, "subj-b");
    assert.deepEqual(await listMaps(name), []);
    assert.equal(await getMap(name, map.id), null);

    await setSubjects(name, "subj-a");
    assert.deepEqual((await listMaps(name)).map((m) => m.id), [map.id]);
  });

  it("treats an untagged older map as part of the oldest subject", async () => {
    const name = user("cara");
    await setSubjects(name, "subj-a", "subj-a");
    const legacy = {
      id: "legacy-map-1",
      owner: name,
      subject: "Old notes",
      root: { id: "legacy-root", title: "Old notes", notes: "", summary: "", synthesis: "", kind: "topic", origin: "learner", pinned: false, done: false, subtopics: [] },
      groups: [],
      guide: "",
      createdAt: "2025-01-01T00:00:00.000Z",
      updatedAt: "2025-01-01T00:00:00.000Z",
      version: 0,
    };
    await writeUserData(name, "knowledge-maps", { maps: [legacy] });
    assert.deepEqual((await listMaps(name)).map((m) => m.id), ["legacy-map-1"]);

    await setSubjects(name, "subj-b", "subj-a");
    assert.deepEqual(await listMaps(name), []);
  });

  it("caps the number of maps per subject and refuses the next one", async () => {
    const name = user("dev");
    await setSubjects(name, "subj-a");
    for (let i = 0; i < MAX_MAPS; i += 1) await createMap(name, `Map ${i}`);
    await assert.rejects(createMap(name, "One too many"), /up to 100 knowledge maps/);
    assert.equal((await listMaps(name)).length, MAX_MAPS);
  });
});

describe("owner isolation", () => {
  it("does not show or change another user's map", async () => {
    const alice = user("alice");
    const bob = user("bob");
    await setSubjects(alice, "subj-a");
    await setSubjects(bob, "subj-a");
    const map = await createMap(alice, "Private");

    assert.equal(await getMap(bob, map.id), null);
    assert.deepEqual(await listMaps(bob), []);

    const outcome = await saveMap(bob, { ...map, subject: "Stolen" }, 0);
    assert.equal(outcome.status, "missing");

    await deleteMap(bob, map.id);
    const stored = await getMap(alice, map.id);
    assert.equal(stored?.subject, "Private");
    assert.equal(stored?.version, 0);
  });
});

describe("saveMap", () => {
  it("saves at the expected version and bumps it by one", async () => {
    const name = user("eve");
    await setSubjects(name, "subj-a");
    const map = await createMap(name, "Chess");
    const outcome = await saveMap(name, { ...map, subject: "Chess openings" }, 0);
    assert.equal(outcome.status, "saved");
    if (outcome.status !== "saved") return;
    assert.equal(outcome.map.version, 1);
    assert.equal((await getMap(name, map.id))?.subject, "Chess openings");
  });

  it("refuses a stale save, writes nothing, and returns the latest map", async () => {
    const name = user("fay");
    await setSubjects(name, "subj-a");
    const map = await createMap(name, "Chess");
    await saveMap(name, { ...map, subject: "First edit" }, 0);

    const stale = await saveMap(name, { ...map, subject: "Second tab edit" }, 0);
    assert.equal(stale.status, "conflict");
    if (stale.status !== "conflict") return;
    assert.equal(stale.latest.subject, "First edit");
    assert.equal(stale.latest.version, 1);
    assert.equal((await getMap(name, map.id))?.subject, "First edit");
  });

  it("keeps the subject tag, creation time and guide, whatever the client sends", async () => {
    const name = user("gus");
    await setSubjects(name, "subj-a");
    const map = await createMap(name, "Rivers");
    await setMapGuide(name, map.id, "Tutor: be brief.");
    const forged: KnowledgeMap = {
      ...map,
      masterSubjectId: "subj-b",
      createdAt: "1999-01-01T00:00:00.000Z",
      guide: "Client-written guide",
      owner: "someone-else",
    };
    const outcome = await saveMap(name, forged, 0);
    assert.equal(outcome.status, "saved");
    if (outcome.status !== "saved") return;
    assert.equal(outcome.map.masterSubjectId, "subj-a");
    assert.equal(outcome.map.createdAt, map.createdAt);
    assert.equal(outcome.map.guide, "Tutor: be brief.");
    assert.equal(outcome.map.owner, name);
  });

  it("reports a map that no longer exists as missing", async () => {
    const name = user("hal");
    await setSubjects(name, "subj-a");
    const map = await createMap(name, "Deleted");
    await deleteMap(name, map.id);
    assert.equal((await saveMap(name, map, 0)).status, "missing");
  });
});

describe("setMapGuide", () => {
  it("stores the guide without changing the version, so an open editor can still save", async () => {
    const name = user("ivy");
    await setSubjects(name, "subj-a");
    const map = await createMap(name, "Maths");
    await setMapGuide(name, map.id, "Explain with examples.");
    const stored = await getMap(name, map.id);
    assert.equal(stored?.guide, "Explain with examples.");
    assert.equal(stored?.version, 0);
    assert.equal((await saveMap(name, { ...map, subject: "Maths 2" }, 0)).status, "saved");
  });
});
