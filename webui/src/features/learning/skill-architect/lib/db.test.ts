/**
 * Storage rules for saved skill trees: owner isolation, subject scoping, guarded updates and deletes.
 * Runs against a temporary DATA_DIR (see /tmp/opencode/run-test.cjs). Fake users only.
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { updateMasterSubjectFile } from "@/features/master-subject/lib/store";
import { deleteTreeFile, getTree, listTreeFiles, saveTree, updateTree } from "./db";
import type { SkillArchitectTree } from "../types";

let seq = 0;
function user(prefix: string): string {
  seq += 1;
  return `${prefix}-${seq}`;
}

async function setActiveSubject(username: string, activeId: string) {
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
    file.legacyId = "subj-a";
  });
}

function treeFor(owner: string, topic: string, id: string): SkillArchitectTree {
  const stamp = "2026-03-01T10:00:00.000Z";
  return {
    id,
    owner,
    topic,
    created_at: stamp,
    updated_at: stamp,
    response: {
      core_philosophy: "Little and often.",
      critical_bottleneck: "Finger strength.",
      strategic_navigation: "Scales first.",
      skill_tree_levels: [
        {
          level_name: "Start",
          root_skills: ["Scales", "Chords"],
          how_it_works: "Practise daily.",
          proof_of_mastery: "Play both by ear.",
          unlock_condition: "None.",
        },
      ],
    },
    completed_skills: [],
  } as unknown as SkillArchitectTree;
}

describe("saveTree and getTree", () => {
  it("saves a tree under the active subject and reads it back for its owner", async () => {
    const owner = user("kim");
    await setActiveSubject(owner, "subj-a");
    const id = "11111111-aaaa-4bbb-8ccc-000000000001";
    const saved = await saveTree(treeFor(owner, "Guitar", id));
    assert.equal(saved.masterSubjectId, "subj-a");

    const read = await getTree(id, owner);
    assert.equal(read?.topic, "Guitar");
    assert.equal(read?.response.skill_tree_levels[0].root_skill_ids?.length, 2);
  });

  it("hides another user's tree from getTree", async () => {
    const owner = user("liv");
    const other = user("mo");
    await setActiveSubject(owner, "subj-a");
    await setActiveSubject(other, "subj-a");
    const id = "11111111-aaaa-4bbb-8ccc-000000000002";
    await saveTree(treeFor(owner, "Private", id));
    assert.equal(await getTree(id, other), null);
  });

  it("hides a tree from the other subject", async () => {
    const owner = user("ned");
    await setActiveSubject(owner, "subj-a");
    const id = "11111111-aaaa-4bbb-8ccc-000000000003";
    await saveTree(treeFor(owner, "Piano", id));
    await setActiveSubject(owner, "subj-b");
    assert.equal(await getTree(id, owner), null);
  });

  it("returns null for an id that is not a plain identifier", async () => {
    const owner = user("oz");
    await setActiveSubject(owner, "subj-a");
    assert.equal(await getTree("../escape", owner), null);
  });
});

describe("listTreeFiles", () => {
  it("lists only the owner's trees in the active subject", async () => {
    const owner = user("pia");
    const other = user("quin");
    await setActiveSubject(owner, "subj-a");
    await setActiveSubject(other, "subj-a");
    await saveTree(treeFor(owner, "Mine", "22222222-aaaa-4bbb-8ccc-000000000001"));
    await saveTree(treeFor(other, "Theirs", "22222222-aaaa-4bbb-8ccc-000000000002"));

    assert.deepEqual((await listTreeFiles(owner)).map((t) => t.topic), ["Mine"]);

    await setActiveSubject(owner, "subj-b");
    assert.deepEqual(await listTreeFiles(owner), []);
  });

  it("returns an empty list for a user with no trees", async () => {
    assert.deepEqual(await listTreeFiles(user("nobody")), []);
  });
});

describe("updateTree", () => {
  it("applies the change for the owner and returns the saved tree", async () => {
    const owner = user("rae");
    await setActiveSubject(owner, "subj-a");
    const id = "33333333-aaaa-4bbb-8ccc-000000000001";
    await saveTree(treeFor(owner, "Drawing", id));
    const next = await updateTree(id, owner, (current) => ({ ...current, topic: "Drawing, advanced" }));
    assert.equal(next.topic, "Drawing, advanced");
    assert.equal((await getTree(id, owner))?.topic, "Drawing, advanced");
  });

  it("refuses to update another user's tree and leaves it unchanged", async () => {
    const owner = user("sam");
    const other = user("tia");
    await setActiveSubject(owner, "subj-a");
    await setActiveSubject(other, "subj-a");
    const id = "33333333-aaaa-4bbb-8ccc-000000000002";
    await saveTree(treeFor(owner, "Sewing", id));
    await assert.rejects(updateTree(id, other, (current) => ({ ...current, topic: "Hacked" })), /not found/);
    assert.equal((await getTree(id, owner))?.topic, "Sewing");
  });
});

describe("deleteTreeFile", () => {
  it("deletes the owner's tree", async () => {
    const owner = user("uma");
    await setActiveSubject(owner, "subj-a");
    const id = "44444444-aaaa-4bbb-8ccc-000000000001";
    await saveTree(treeFor(owner, "Baking", id));
    assert.equal(await deleteTreeFile(id, owner), true);
    assert.equal(await getTree(id, owner), null);
  });

  it("does not delete another user's tree", async () => {
    const owner = user("vic");
    const other = user("wren");
    await setActiveSubject(owner, "subj-a");
    await setActiveSubject(other, "subj-a");
    const id = "44444444-aaaa-4bbb-8ccc-000000000002";
    await saveTree(treeFor(owner, "Knitting", id));
    assert.equal(await deleteTreeFile(id, other), false);
    assert.equal((await getTree(id, owner))?.topic, "Knitting");
  });
});
