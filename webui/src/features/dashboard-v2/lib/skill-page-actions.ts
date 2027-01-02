"use server";
/**
 * Changes made on a v2 skill page: name and kind, archive, goal, progress, apps and notes.
 * The username always comes from validateIdentity(), and the store refuses a skill that is not theirs.
 */
import { revalidatePath } from "next/cache";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { MASTER_SUBJECT_KINDS, type MasterSubjectKind } from "@/features/master-subject/types";
import { currentNotesRoot } from "@/features/notes/lib/notes-root";
import { createFolder, createNote, listTree } from "@/features/notes/lib/store";
import { folderName } from "@/features/skill-workspace/lib/board";
import { isItemKey } from "@/features/skill-workspace/lib/items";
import { dateKey } from "@/features/tools/tasks/lib/dates";
import { readSkill, updateAppData, updateSkill } from "@/features/user-data/lib/skill-store";
import { clampPercent, GOAL_MAX, normalizeBoard, NOTE_MAX, withGoal, withItems, type SkillBoardData } from "./skill-board-rules";
import { syncSkillGoal, syncSkillName } from "./skill-goal-promise";
import { ensureSkillProject } from "./skill-project";
import { cleanSubskillName } from "./subskill-edit";

type Result = { ok: true } | { ok: false; error: string };

const FAILED: Result = { ok: false, error: "Could not save. Please try again." };

function refresh(skillId: string) {
  revalidatePath(`/dashboard/skills/${skillId}`);
  revalidatePath("/dashboard");
}

async function changeBoard(skillId: string, change: (board: SkillBoardData) => SkillBoardData): Promise<Result> {
  const { username } = await validateIdentity();
  try {
    await updateAppData<unknown>(username, { area: "skill", skillId }, "board", {}, (stored) => change(normalizeBoard(stored)));
    refresh(skillId);
    return { ok: true };
  } catch (error) {
    console.error("[dashboard-v2] Could not save the skill page:", error);
    return FAILED;
  }
}

export async function saveSkillDetails(skillId: string, name: string, kind: MasterSubjectKind): Promise<Result> {
  const { username } = await validateIdentity();
  const clean = cleanSubskillName(name);
  if (!clean) return { ok: false, error: "Give the skill a name of 1 to 80 characters." };
  if (!MASTER_SUBJECT_KINDS.includes(kind)) return { ok: false, error: "Choose what kind of skill this is." };
  try {
    await updateSkill(username, skillId, (skill) => ({ ...skill, name: clean, kind }));
    // Keeps the project's name in step with the skill. The Tasks tab also fixes it on first use.
    await ensureSkillProject(username, skillId, clean).catch((error) => console.error("[dashboard-v2] Could not rename the skill's project:", error));
    // The goal's label in Promise Land follows the new name.
    await syncSkillName(username, { id: skillId, name: clean }).catch((error) => console.error("[dashboard-v2] Could not rename the skill's goal tag:", error));
    refresh(skillId);
    return { ok: true };
  } catch (error) {
    console.error("[dashboard-v2] Could not change the skill:", error);
    return FAILED;
  }
}

export async function setSkillArchived(skillId: string, archived: boolean): Promise<Result> {
  const { username } = await validateIdentity();
  try {
    await updateSkill(username, skillId, (skill) => ({ ...skill, archived: archived === true }));
    refresh(skillId);
    return { ok: true };
  } catch (error) {
    console.error("[dashboard-v2] Could not archive the skill:", error);
    return FAILED;
  }
}

/** Saves the goal on the skill page and keeps its goal in Promise Land in step. */
export async function saveSkillGoal(skillId: string, goal: string): Promise<Result> {
  const { username } = await validateIdentity();
  const saved = await changeBoard(skillId, (board) => withGoal(board, String(goal)));
  if (!saved.ok) return saved;
  try {
    const skill = await readSkill(username, skillId);
    if (!skill) return { ok: true };
    await syncSkillGoal(username, { id: skillId, name: skill.name }, String(goal).slice(0, GOAL_MAX));
    return { ok: true };
  } catch (error) {
    // The goal is saved. Saving again retries the Promise Land part, and changes nothing else.
    console.error("[dashboard-v2] Could not add the goal to Promise Land:", error);
    return { ok: false, error: "The goal is saved, but Promise Land could not be updated. Save again to retry." };
  }
}

export async function saveSkillProgress(skillId: string, percent: number, note: string): Promise<Result> {
  if (!Number.isFinite(percent)) return { ok: false, error: "Give a number from 0 to 100." };
  const progress = { percent: clampPercent(percent), note: String(note).trim().slice(0, NOTE_MAX), on: dateKey(new Date()) };
  return changeBoard(skillId, (board) => ({ ...board, progress }));
}

export async function setSkillApps(skillId: string, keys: string[], on: boolean): Promise<Result> {
  if (!Array.isArray(keys) || keys.length === 0 || !keys.every(isItemKey)) return { ok: false, error: "Some items cannot be added." };
  return changeBoard(skillId, (board) => withItems(board, keys, on === true));
}

/** Creates a note in the skill's own folder (Skills/<name>) and returns its path. */
export async function createSkillNoteV2(skillId: string, title: string): Promise<{ ok: true; path: string } | { ok: false; error: string }> {
  const { username } = await validateIdentity();
  const name = String(title).trim().replace(/[\\/\x00-\x1f<>:"|?*]/g, "-").replace(/^\.+/, "").slice(0, 100);
  if (!name) return { ok: false, error: "Give the note a title." };
  try {
    const skill = await readSkill(username, skillId);
    if (!skill) return { ok: false, error: "That skill no longer exists." };
    const root = await currentNotesRoot();
    const folders = new Set((await listTree(root)).filter((item) => item.kind === "folder").map((item) => item.path));
    let path = "";
    await updateAppData<unknown>(username, { area: "skill", skillId }, "board", {}, async (stored) => {
      const board = normalizeBoard(stored);
      let folder = board.notesFolder;
      if (!folder || !folders.has(folder)) {
        if (!folders.has("Skills")) await createFolder(root, "", "Skills");
        // createFolder numbers a taken name, so two skills never share a folder.
        folder = await createFolder(root, "Skills", folderName(skill.name));
      }
      path = await createNote(root, folder, name);
      return { ...board, notesFolder: folder };
    });
    refresh(skillId);
    return { ok: true, path };
  } catch (error) {
    console.error("[dashboard-v2] Could not create the note:", error);
    return { ok: false, error: "Could not create the note. Please try again." };
  }
}
