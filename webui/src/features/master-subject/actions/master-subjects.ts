// src/features/master-subject/actions/master-subjects.ts
"use server";

/**
 * Server actions for the signed-in user's master subjects. Every action is scoped to the
 * signed-in username. The browser only receives MasterSubjectView and MasterSubjectsState.
 */
import { revalidatePath } from "next/cache";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { newMasterSubjectId, readMasterSubjectFile, updateMasterSubjectFile, type StoredMasterSubject } from "../lib/store";
import { validateSubjectInput } from "../lib/validate";
import {
  MAX_MASTER_SUBJECTS,
  type MasterSubjectInput,
  type MasterSubjectsState,
  type MasterSubjectView,
} from "../types";

export type ActionResult<T = void> = { ok: true; data: T } | { ok: false; error: string };

function toView(subject: StoredMasterSubject): MasterSubjectView {
  return {
    id: subject.id,
    name: subject.name,
    description: subject.description,
    kind: subject.kind,
    profile: subject.profile,
    updatedAt: subject.updatedAt,
  };
}

function failure(error: unknown, fallback: string): { ok: false; error: string } {
  return { ok: false, error: error instanceof Error ? error.message : fallback };
}

async function currentUsername(): Promise<string> {
  return (await validateIdentity()).username;
}

async function stateFor(username: string): Promise<MasterSubjectsState> {
  const file = await readMasterSubjectFile(username);
  return { subjects: file.subjects.map(toView), activeId: file.activeId };
}

/** The user's subjects and the one in use. */
export async function listMasterSubjects(): Promise<ActionResult<MasterSubjectsState>> {
  try {
    return { ok: true, data: await stateFor(await currentUsername()) };
  } catch (error) {
    return failure(error, "Could not load master subjects.");
  }
}

/** Creates a subject, or updates one when `id` is given. */
export async function saveMasterSubject(input: MasterSubjectInput): Promise<ActionResult<MasterSubjectView>> {
  try {
    const checked = validateSubjectInput(input);
    if (!checked.ok) return { ok: false, error: checked.error };
    const { name, description } = checked.data;
    const username = await currentUsername();
    const current = await readMasterSubjectFile(username);
    const existing = input.id ? current.subjects.find((s) => s.id === input.id) : undefined;
    if (input.id && !existing) return { ok: false, error: "That master subject no longer exists." };
    if (!existing && current.subjects.length >= MAX_MASTER_SUBJECTS) {
      return { ok: false, error: `You can keep up to ${MAX_MASTER_SUBJECTS} master subjects.` };
    }

    const now = new Date().toISOString();
    let saved: StoredMasterSubject | undefined;

    await updateMasterSubjectFile(username, (file) => {
      if (existing) {
        file.subjects = file.subjects.map((s) => {
          if (s.id !== existing.id) return s;
          saved = {
            ...s,
            name,
            description,
            kind: checked.data.kind ?? s.kind,
            profile: checked.data.profile ?? s.profile,
            updatedAt: now,
          };
          return saved;
        });
      } else {
        saved = {
          id: newMasterSubjectId(),
          name,
          description,
          kind: checked.data.kind ?? "knowledge",
          profile: checked.data.profile ?? {},
          createdAt: now,
          updatedAt: now,
        };
        file.subjects.push(saved);
        // The first subject a learner creates becomes the one in use.
        if (!file.activeId) file.activeId = saved.id;
      }
    });

    revalidatePath("/", "layout");
    return { ok: true, data: toView(saved!) };
  } catch (error) {
    return failure(error, "Could not save the master subject.");
  }
}

/** Removes a subject. Saved items tagged with it are no longer shown under any subject. */
export async function deleteMasterSubject(id: string): Promise<ActionResult<MasterSubjectsState>> {
  try {
    const username = await currentUsername();
    const file = await updateMasterSubjectFile(username, (f) => {
      // Untagged records keep belonging to the subject they were made under, even after it is removed.
      f.legacyId = f.legacyId ?? f.subjects[0]?.id ?? null;
      f.subjects = f.subjects.filter((s) => s.id !== id);
      if (f.activeId === id) f.activeId = null;
    });
    revalidatePath("/", "layout");
    return { ok: true, data: { subjects: file.subjects.map(toView), activeId: file.activeId } };
  } catch (error) {
    return failure(error, "Could not delete the master subject.");
  }
}

/** Makes one subject the active one for the whole app. */
export async function selectMasterSubject(id: string): Promise<ActionResult<MasterSubjectsState>> {
  try {
    const username = await currentUsername();
    const current = await readMasterSubjectFile(username);
    if (!current.subjects.some((s) => s.id === id)) return { ok: false, error: "That master subject no longer exists." };
    const file = await updateMasterSubjectFile(username, (f) => {
      f.activeId = id;
    });
    revalidatePath("/", "layout");
    return { ok: true, data: { subjects: file.subjects.map(toView), activeId: file.activeId } };
  } catch (error) {
    return failure(error, "Could not change the master subject.");
  }
}
