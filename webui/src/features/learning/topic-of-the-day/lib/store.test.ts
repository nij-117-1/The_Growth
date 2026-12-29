// src/features/learning/topic-of-the-day/lib/store.test.ts
// Uses the real per-user store under the temp DATA_DIR (set by run-test.cjs). Fake users only.
import assert from "node:assert/strict";
import { test } from "node:test";
import { updateMasterSubjectFile } from "@/features/master-subject/lib/store";
import { updateUserData } from "@/features/user-data/lib/user-data-store";
import { TOPIC_LIBRARY_NAMESPACE } from "../options";
import { addBroadTopic, EMPTY_TOPIC_LIBRARY } from "./library";
import {
  changeTopicLibraryFor,
  loadTopicLibraryFor,
  NO_MASTER_SUBJECT_MESSAGE,
  requireActiveSubjectId,
} from "./store";

const ava = "ava.example";
const ben = "ben.example";

/** Gives a user two subjects, with the given one active. Stored records are not touched. */
async function setSubjects(username: string, activeId: string | null): Promise<void> {
  await updateMasterSubjectFile(username, (file) => {
    file.subjects = [
      { id: "bio", name: "Biology", description: "", kind: "knowledge", profile: {}, createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z" },
      { id: "chem", name: "Chemistry", description: "", kind: "knowledge", profile: {}, createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z" },
    ];
    file.activeId = activeId;
    file.legacyId = "bio";
  });
}

test("no active subject: topics cannot be saved, and the library reads as empty", async () => {
  const user = "empty-user.example";
  await setSubjects(user, null);
  await assert.rejects(requireActiveSubjectId(user), { message: NO_MASTER_SUBJECT_MESSAGE });
  assert.deepEqual(await loadTopicLibraryFor(user), EMPTY_TOPIC_LIBRARY);
});

test("a change is saved under the active subject and read back only in that subject", async () => {
  const user = "scope-user.example";
  await setSubjects(user, "bio");
  await changeTopicLibraryFor(user, (visible) => addBroadTopic(visible, "Genetics", "bio"));

  const bio = await loadTopicLibraryFor(user);
  assert.deepEqual(bio.broadTopics.map((item) => item.name), ["Genetics"]);
  assert.equal(bio.broadTopics[0].masterSubjectId, "bio");

  await setSubjects(user, "chem");
  assert.deepEqual((await loadTopicLibraryFor(user)).broadTopics, [], "chemistry must not show biology's broader topic");
});

test("switching subjects keeps the first subject's records when the second one is changed", async () => {
  const user = "switch-user.example";
  await setSubjects(user, "bio");
  await changeTopicLibraryFor(user, (visible) => addBroadTopic(visible, "Genetics", "bio"));

  await setSubjects(user, "chem");
  await changeTopicLibraryFor(user, (visible) => addBroadTopic(visible, "Bonding", "chem"));

  await setSubjects(user, "bio");
  assert.deepEqual((await loadTopicLibraryFor(user)).broadTopics.map((item) => item.name), ["Genetics"]);
  await setSubjects(user, "chem");
  assert.deepEqual((await loadTopicLibraryFor(user)).broadTopics.map((item) => item.name), ["Bonding"]);
});

test("owner scoping: one user's saved topics are never visible to another user", async () => {
  await setSubjects(ava, "bio");
  await setSubjects(ben, "bio");
  await changeTopicLibraryFor(ava, (visible) => addBroadTopic(visible, "Private notes", "bio"));

  assert.deepEqual((await loadTopicLibraryFor(ava)).broadTopics.map((item) => item.name), ["Private notes"]);
  assert.deepEqual(await loadTopicLibraryFor(ben), EMPTY_TOPIC_LIBRARY);
});

test("a failed change leaves the saved library as it was", async () => {
  const user = "failed-change.example";
  await setSubjects(user, "bio");
  await changeTopicLibraryFor(user, (visible) => addBroadTopic(visible, "Ecology", "bio"));
  const before = await loadTopicLibraryFor(user);

  await assert.rejects(
    changeTopicLibraryFor(user, () => {
      throw new Error("Broader topic not found.");
    }),
    { message: "Broader topic not found." },
  );
  assert.deepEqual(await loadTopicLibraryFor(user), before);
});

test("a damaged stored value reads as an empty library instead of crashing", async () => {
  const user = "damaged-user.example";
  await setSubjects(user, "bio");
  await updateUserData(user, TOPIC_LIBRARY_NAMESPACE, null, () => "not a library");
  assert.deepEqual(await loadTopicLibraryFor(user), EMPTY_TOPIC_LIBRARY);
});
