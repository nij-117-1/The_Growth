import assert from "node:assert/strict";
import { test } from "node:test";
import { updateMasterSubjectFile } from "@/features/master-subject/lib/store";
import { writeUserData } from "@/features/user-data/lib/user-data-store";
import type { ChallengeFormValues } from "../types";
import { challengeNamespaceFor } from "./namespace";
import { NO_MASTER_SUBJECT_MESSAGE, readChallengeDraft, writeChallengeDraft } from "./store";

// Fake users and subjects only. Each test uses its own usernames, so the shared temp DATA_DIR stays isolated.
const DEFAULTS: ChallengeFormValues = {
  topic: "",
  challengeType: "solve",
  skillLevel: "beginner",
  timeMinutes: 30,
  numChallenges: 3,
  instructions: "",
};

const SUBJECT_A = "1a2b3c4d-0000-4000-8000-00000000000a";
const SUBJECT_B = "1a2b3c4d-0000-4000-8000-00000000000b";

async function setSubjects(username: string, subjectIds: string[], activeId: string | null): Promise<void> {
  await updateMasterSubjectFile(username, (file) => {
    file.subjects = subjectIds.map((id) => ({
      id,
      name: `Subject ${id.slice(-1)}`,
      description: "",
      kind: "knowledge",
      profile: {},
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    }));
    file.activeId = activeId;
    file.legacyId = subjectIds[0] ?? null;
  });
}

function draftFor(topic: string) {
  return { form: { ...DEFAULTS, topic }, result: null };
}

test("with no master subject, the draft reads as defaults and cannot be saved", async () => {
  const user = "store-no-subject";
  assert.deepEqual(await readChallengeDraft(user, DEFAULTS), { form: DEFAULTS, result: null });
  await assert.rejects(writeChallengeDraft(user, draftFor("Fractions"), DEFAULTS), { message: NO_MASTER_SUBJECT_MESSAGE });
});

test("a saved draft is read back for the same user and subject, tagged with that subject", async () => {
  const user = "store-roundtrip";
  await setSubjects(user, [SUBJECT_A], SUBJECT_A);
  await writeChallengeDraft(user, draftFor("Fractions"), DEFAULTS);
  const read = await readChallengeDraft(user, DEFAULTS);
  assert.equal(read.form.topic, "Fractions");
  assert.equal(read.masterSubjectId, SUBJECT_A);
});

test("each subject keeps its own draft, so switching subject does not overwrite it", async () => {
  const user = "store-per-subject";
  await setSubjects(user, [SUBJECT_A, SUBJECT_B], SUBJECT_A);
  await writeChallengeDraft(user, draftFor("Subject A topic"), DEFAULTS);

  await setSubjects(user, [SUBJECT_A, SUBJECT_B], SUBJECT_B);
  assert.deepEqual(await readChallengeDraft(user, DEFAULTS), { form: DEFAULTS, result: null }, "subject B starts empty");

  await writeChallengeDraft(user, draftFor("Subject B topic"), DEFAULTS);
  await setSubjects(user, [SUBJECT_A, SUBJECT_B], SUBJECT_A);
  assert.equal((await readChallengeDraft(user, DEFAULTS)).form.topic, "Subject A topic");
});

test("one user's draft is never visible to another user", async () => {
  const owner = "store-owner";
  const other = "store-other";
  await setSubjects(owner, [SUBJECT_A], SUBJECT_A);
  await setSubjects(other, [SUBJECT_A], SUBJECT_A);
  await writeChallengeDraft(owner, draftFor("Private topic"), DEFAULTS);
  assert.deepEqual(await readChallengeDraft(other, DEFAULTS), { form: DEFAULTS, result: null });
});

test("a damaged stored draft reads with safe defaults for the bad fields", async () => {
  const user = "store-damaged";
  await setSubjects(user, [SUBJECT_A], SUBJECT_A);
  await writeUserData(user, challengeNamespaceFor(SUBJECT_A), {
    form: { topic: 42, challengeType: "dance", skillLevel: "expert", timeMinutes: 999, numChallenges: "lots", instructions: null },
    result: "not a result",
  });
  const read = await readChallengeDraft(user, DEFAULTS);
  assert.deepEqual(read.form, DEFAULTS);
  assert.equal(read.result, null);
});
