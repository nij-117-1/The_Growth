"use server";

/** A skill's coach and goal progress. Any signed-in user, for their own skills only. */
import { revalidatePath } from "next/cache";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { readMasterSubjectFile, updateMasterSubjectFile, type StoredMasterSubject } from "@/features/master-subject/lib/store";
import { validateSubjectInput } from "@/features/master-subject/lib/validate";
import { coachId, coachName } from "../lib/coach-id";
import { addCheckIn, COACH_FOCUS_MAX, COACH_NAME_MAX, COACH_STYLE_MAX, PROGRESS_NOTE_MAX } from "../lib/coach-settings";
import { readCoachSettings, updateCoachSettings } from "../lib/coach-settings-store";
import { enabledPrebuiltIds, setPrebuiltEnabled } from "../lib/prebuilt-store";

type Failed = { ok: false; error: string };
export type CoachForm = { name: string; focus: string; style: string; goal: string };
export type LoadedCoach = { ok: true; exists: boolean; skillName: string; defaultName: string } & CoachForm;

const GONE: Failed = { ok: false, error: "That skill no longer exists." };

async function ownSubject(subjectId: string) {
  const { username } = await validateIdentity();
  const subject = (await readMasterSubjectFile(username)).subjects.find((item) => item.id === subjectId);
  return { username, subject };
}

/** The goal lives on the skill's profile, where every AI tool already reads it. */
async function writeGoal(username: string, subject: StoredMasterSubject, goal: string): Promise<{ ok: true } | Failed> {
  if (goal.trim() === (subject.profile.goal ?? "")) return { ok: true };
  const checked = validateSubjectInput({ name: subject.name, description: subject.description, profile: { ...subject.profile, goal } });
  if (!checked.ok) return { ok: false, error: checked.error };
  await updateMasterSubjectFile(username, (file) => {
    file.subjects = file.subjects.map((item) =>
      item.id === subject.id ? { ...item, profile: checked.data.profile ?? {}, updatedAt: new Date().toISOString() } : item,
    );
  });
  return { ok: true };
}

function refresh() {
  revalidatePath("/", "layout");
}

export async function loadCoach(subjectId: string): Promise<LoadedCoach | Failed> {
  try {
    const { username, subject } = await ownSubject(subjectId);
    if (!subject) return GONE;
    const [settings, enabled] = await Promise.all([readCoachSettings(username, subjectId), enabledPrebuiltIds(username)]);
    return {
      ok: true,
      exists: enabled.has(coachId(subjectId)),
      skillName: subject.name,
      defaultName: coachName(subject.name),
      name: settings.name,
      focus: settings.focus,
      style: settings.style,
      goal: subject.profile.goal ?? "",
    };
  } catch (error) {
    console.error("[coach] Could not load:", error);
    return { ok: false, error: "Could not load the coach. Try again." };
  }
}

/** Creates the coach, or saves changes to it. A `goal` is saved on the skill itself; leave it out to keep the current one. */
export async function saveCoach(subjectId: string, input: Partial<CoachForm>): Promise<{ ok: true } | Failed> {
  const name = String(input.name ?? "").trim();
  const focus = String(input.focus ?? "").trim();
  const style = String(input.style ?? "").trim();
  if (name.length > COACH_NAME_MAX) return { ok: false, error: `Keep the name under ${COACH_NAME_MAX} characters.` };
  if (focus.length > COACH_FOCUS_MAX) return { ok: false, error: `Keep the focus under ${COACH_FOCUS_MAX} characters.` };
  if (style.length > COACH_STYLE_MAX) return { ok: false, error: `Keep the style under ${COACH_STYLE_MAX} characters.` };
  try {
    const { username, subject } = await ownSubject(subjectId);
    if (!subject) return GONE;
    const now = new Date().toISOString();

    if (input.goal !== undefined) {
      const saved = await writeGoal(username, subject, input.goal);
      if (!saved.ok) return saved;
    }

    await updateCoachSettings(username, subjectId, (current) => ({ ...current, name, focus, style, updatedAt: now }));
    await setPrebuiltEnabled(username, coachId(subjectId), true);
    refresh();
    return { ok: true };
  } catch (error) {
    console.error("[coach] Could not save:", error);
    return { ok: false, error: "Could not save the coach. Try again." };
  }
}

export async function saveGoal(subjectId: string, goal: string): Promise<{ ok: true } | Failed> {
  try {
    const { username, subject } = await ownSubject(subjectId);
    if (!subject) return GONE;
    const saved = await writeGoal(username, subject, String(goal));
    if (saved.ok) refresh();
    return saved;
  } catch (error) {
    console.error("[coach] Could not save the goal:", error);
    return { ok: false, error: "Could not save the goal. Try again." };
  }
}

/** The learner's own estimate of how far along the skill's goal they are. */
export async function saveGoalProgress(subjectId: string, percent: number, note: string): Promise<{ ok: true } | Failed> {
  if (!Number.isFinite(percent) || percent < 0 || percent > 100) return { ok: false, error: "Enter a number from 0 to 100." };
  const left = String(note).trim();
  if (left.length > PROGRESS_NOTE_MAX) return { ok: false, error: `Keep the note under ${PROGRESS_NOTE_MAX} characters.` };
  try {
    const { username, subject } = await ownSubject(subjectId);
    if (!subject) return GONE;
    const goal = subject.profile.goal?.trim();
    if (!goal) return { ok: false, error: "Set a goal first." };
    await updateCoachSettings(username, subjectId, (current) => addCheckIn(current, { percent, note: left, goal, by: "you", at: new Date().toISOString() }));
    refresh();
    return { ok: true };
  } catch (error) {
    console.error("[coach] Could not save progress:", error);
    return { ok: false, error: "Could not save your progress. Try again." };
  }
}
