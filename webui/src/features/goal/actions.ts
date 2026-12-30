/** Server Action for the shared goal. The owner always comes from validateIdentity(). */
"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { readProfile, saveProfile } from "@/features/gym/journey/lib/store";
import { MINUTES } from "@/features/gym/journey/lib/profile";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { newMasterSubjectId, readMasterSubjectFile, updateMasterSubjectFile } from "@/features/master-subject/lib/store";
import { validateSubjectInput } from "@/features/master-subject/lib/validate";
import { MASTER_SUBJECT_NAME_MAX, MAX_MASTER_SUBJECTS } from "@/features/master-subject/types";
import { activePath } from "@/features/path/lib/paths";
import { readPaths, updatePaths } from "@/features/path/lib/store";
import { LIMITS, PACK_IDS, PathSchema, type ActionResult, type PathDoc } from "@/features/path/types";
import { fieldFromGoal, GOAL_MINUTES, hoursFromMinutes, sameGoal } from "./lib/mapping";

const inputSchema = z.object({
  goal: z
    .string()
    .trim()
    .min(1, "Write what you want to become.")
    .max(LIMITS.goal, `Keep your goal under ${LIMITS.goal} characters.`),
  minutesPerDay: z.literal([...GOAL_MINUTES], { error: "Choose how many minutes a day." }),
  pack: z.enum(PACK_IDS, { error: "Choose a kind of field." }),
});
export type SharedGoalInput = z.input<typeof inputSchema>;

const TOO_MANY_PATHS = `You can keep ${LIMITS.paths} paths. Delete one you no longer need on the Path map first.`;

/** The path to use for this goal: the active one if it matches, else any that does. */
const matchingPath = (doc: PathDoc, goal: string) => {
  const active = activePath(doc);
  return active && sameGoal(active.goal, goal) ? active : doc.paths.find((path) => sameGoal(path.goal, goal));
};

export async function saveSharedGoal(input: SharedGoalInput): Promise<ActionResult<null>> {
  try {
    const { username } = await validateIdentity();
    const parsed = inputSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check your answers." };
    const { goal, minutesPerDay, pack } = parsed.data;
    const hoursPerWeek = hoursFromMinutes(minutesPerDay);
    const field = fieldFromGoal(goal, Math.min(LIMITS.field, MASTER_SUBJECT_NAME_MAX));

    // Check every limit before writing anything, so a refusal leaves nothing half saved.
    const [doc, file] = await Promise.all([readPaths(username), readMasterSubjectFile(username)]);
    if (!matchingPath(doc, goal) && doc.paths.length >= LIMITS.paths) return { ok: false, error: TOO_MANY_PATHS };

    const active = file.subjects.find((item) => item.id === file.activeId);
    const matches = (item: (typeof file.subjects)[number]) =>
      sameGoal(item.profile.goal ?? "", goal) || sameGoal(item.name, field);
    const subject = active && matches(active) ? active : file.subjects.find(matches);
    if (!subject && file.subjects.length >= MAX_MASTER_SUBJECTS) {
      return { ok: false, error: `You can keep up to ${MAX_MASTER_SUBJECTS} master subjects. Delete one first.` };
    }
    const checked = validateSubjectInput({
      name: subject?.name ?? field,
      description: subject?.description ?? "",
      kind: subject?.kind ?? (pack === "sport" ? "physical" : "knowledge"),
      profile: { ...subject?.profile, goal, hoursPerWeek },
    });
    if (!checked.ok) return checked;

    const now = new Date().toISOString();
    await updateMasterSubjectFile(username, (next) => {
      const found = next.subjects.find((item) => item.id === subject?.id);
      const saved = {
        id: found?.id ?? newMasterSubjectId(),
        name: checked.data.name,
        description: checked.data.description,
        kind: checked.data.kind ?? "knowledge",
        profile: checked.data.profile ?? {},
        createdAt: found?.createdAt ?? now,
        updatedAt: now,
      };
      if (found) next.subjects = next.subjects.map((item) => (item.id === found.id ? saved : item));
      else next.subjects.push(saved);
      next.activeId = saved.id;
    });

    await updatePaths(username, (current) => {
      const found = matchingPath(current, goal);
      if (found) {
        return {
          activeId: found.id,
          paths: current.paths.map((path) =>
            path.id === found.id ? PathSchema.parse({ ...path, pack, hoursPerWeek, updatedAt: now }) : path,
          ),
        };
      }
      if (current.paths.length >= LIMITS.paths) throw new Error(TOO_MANY_PATHS);
      const created = PathSchema.parse({
        id: randomUUID(),
        goal,
        field,
        pack,
        hoursPerWeek,
        stages: [],
        stageId: "",
        createdAt: now,
        updatedAt: now,
      });
      return { activeId: created.id, paths: [...current.paths, created] };
    });

    // Mind Gym offers fewer time choices. Other values are left as they are.
    const gymMinutes = MINUTES.find((minutes) => minutes === minutesPerDay);
    if (gymMinutes) {
      try {
        const profile = await readProfile(username);
        await saveProfile(username, { goals: profile?.goals ?? [], field: profile?.field ?? "", minutes: gymMinutes });
      } catch (error) {
        console.error("[goal] Could not save the Mind Gym minutes:", error);
      }
    }

    revalidatePath("/", "layout");
    return { ok: true, data: null };
  } catch (error) {
    console.error("[goal] Could not save the goal:", error);
    return { ok: false, error: "Could not save your goal. Your answers are still here, so try again." };
  }
}
