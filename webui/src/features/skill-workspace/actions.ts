"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { coachId } from "@/features/agent-builder/lib/coach-id";
import { enabledPrebuiltIds, setPrebuiltEnabled } from "@/features/agent-builder/lib/prebuilt-store";
import { saveSkillOff } from "@/features/agent-builder/lib/skill-scope-store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { readMasterSubjectFile } from "@/features/master-subject/lib/store";
import { currentNotesRoot } from "@/features/notes/lib/notes-root";
import { createFolder, createNote, listTree } from "@/features/notes/lib/store";
import { folderName, isBox, type Box } from "./lib/board";
import { SKILL_FOCUS_COOKIE } from "./lib/focus";
import { agentKey, appKey, isItemKey } from "./lib/items";
import { STARTER_PACKS } from "./lib/starter-packs";
import { readBoards, readWorkspaces, saveWorkspaceItem, saveWorkspaceItems, updateBoard } from "./lib/store";

export type ActionResult = { ok: true } | { ok: false; error: string };

/** Puts an app or agent on one skill's dashboard, or takes it off. */
export async function setWorkspaceItem(subjectId: string, key: string, on: boolean): Promise<ActionResult> {
  const { username } = await validateIdentity();
  if (!isItemKey(key)) return { ok: false, error: "That item cannot be added." };
  try {
    const { subjects } = await readMasterSubjectFile(username);
    if (!subjects.some((subject) => subject.id === subjectId)) return { ok: false, error: "That skill no longer exists." };
    await saveWorkspaceItem(username, subjectId, key, on === true);
    revalidatePath("/dashboard");
    return { ok: true };
  } catch (error) {
    console.error("[skill-workspace] Could not save:", error);
    return { ok: false, error: "Could not save. Please try again." };
  }
}

/** Puts many apps or agents on one skill's dashboard at once. Every key is checked first. */
export async function setWorkspaceItems(subjectId: string, keys: string[], on: boolean): Promise<ActionResult> {
  const { username } = await validateIdentity();
  if (!Array.isArray(keys) || keys.length === 0 || !keys.every(isItemKey)) return { ok: false, error: "Some items cannot be added." };
  try {
    const { subjects } = await readMasterSubjectFile(username);
    if (!subjects.some((subject) => subject.id === subjectId)) return { ok: false, error: "That skill no longer exists." };
    await saveWorkspaceItems(username, subjectId, keys, on === true);
    revalidatePath("/dashboard");
    return { ok: true };
  } catch (error) {
    console.error("[skill-workspace] Could not save:", error);
    return { ok: false, error: "Could not save. Please try again." };
  }
}

/**
 * Puts the chosen part of a starter pack on a skill board and switches its agents on for that
 * skill. An agent that was off everywhere stays off for the other skills.
 */
export async function applyStarterPack(subjectId: string, packId: string, keys: string[]): Promise<ActionResult> {
  const { username } = await validateIdentity();
  const pack = STARTER_PACKS.find((item) => item.id === packId);
  if (!pack) return { ok: false, error: "Unknown starter pack." };
  const agentIds = [coachId(subjectId), ...pack.agents];
  const allowed = new Set([...pack.apps.map(appKey), ...agentIds.map(agentKey)]);
  if (!Array.isArray(keys) || keys.length === 0 || !keys.every((key) => isItemKey(key) && allowed.has(key))) {
    return { ok: false, error: "Some items are not in this pack." };
  }
  try {
    const { subjects } = await readMasterSubjectFile(username);
    if (!subjects.some((subject) => subject.id === subjectId)) return { ok: false, error: "That skill no longer exists." };
    const [enabled, boards] = await Promise.all([enabledPrebuiltIds(username), readWorkspaces(username)]);
    for (const id of agentIds.filter((id) => keys.includes(agentKey(id)))) {
      if (!enabled.has(id)) {
        await setPrebuiltEnabled(username, id, true);
        // A coach is only ever in its own skill.
        if (id !== coachId(subjectId)) {
          for (const other of subjects) {
            if (other.id !== subjectId && !boards[other.id]?.includes(agentKey(id))) await saveSkillOff(username, id, other.id, true);
          }
        }
      }
      await saveSkillOff(username, id, subjectId, false);
    }
    await saveWorkspaceItems(username, subjectId, keys, true);
    revalidatePath("/dashboard");
    revalidatePath("/chat/agents");
    revalidatePath("/agent-builder/setup");
    return { ok: true };
  } catch (error) {
    console.error("[skill-workspace] Could not add the starter pack:", error);
    return { ok: false, error: "Could not add the starter pack. Please try again." };
  }
}

/** Removes one of the default boxes from a skill board, or brings it back. */
export async function setBoxShown(subjectId: string, box: Box, shown: boolean): Promise<ActionResult> {
  const { username } = await validateIdentity();
  if (!isBox(box)) return { ok: false, error: "Unknown box." };
  try {
    const { subjects } = await readMasterSubjectFile(username);
    if (!subjects.some((subject) => subject.id === subjectId)) return { ok: false, error: "That skill no longer exists." };
    await updateBoard(username, subjectId, (board) => {
      const others = board.hidden.filter((other) => other !== box);
      return { ...board, hidden: shown === true ? others : [...others, box] };
    });
    revalidatePath("/dashboard");
    return { ok: true };
  } catch (error) {
    console.error("[skill-workspace] Could not save:", error);
    return { ok: false, error: "Could not save. Please try again." };
  }
}

/** Creates a note in the skill's own folder (Skills/<name>) and returns its path. */
export async function createSkillNote(subjectId: string, title: string): Promise<{ ok: true; path: string } | { ok: false; error: string }> {
  const { username } = await validateIdentity();
  const name = String(title).trim().replace(/[\\/\x00-\x1f<>:"|?*]/g, "-").replace(/^\.+/, "").slice(0, 100);
  if (!name) return { ok: false, error: "Give the note a title." };
  try {
    const { subjects } = await readMasterSubjectFile(username);
    const subject = subjects.find((item) => item.id === subjectId);
    if (!subject) return { ok: false, error: "That skill no longer exists." };

    const root = await currentNotesRoot();
    const folders = new Set((await listTree(root)).filter((entry) => entry.kind === "folder").map((entry) => entry.path));
    let folder = (await readBoards(username))[subjectId]?.notesFolder;
    if (!folder || !folders.has(folder)) {
      if (!folders.has("Skills")) await createFolder(root, "", "Skills");
      // createFolder numbers a taken name, so two skills never share a folder.
      folder = await createFolder(root, "Skills", folderName(subject.name));
      const made = folder;
      await updateBoard(username, subjectId, (board) => ({ ...board, notesFolder: made }));
    }
    const path = await createNote(root, folder, name);
    revalidatePath("/dashboard");
    return { ok: true, path };
  } catch (error) {
    console.error("[skill-workspace] Could not create the note:", error);
    return { ok: false, error: "Could not create the note. Please try again." };
  }
}

/** Remembers the skill an app was opened from, so the sidebars list only that skill's apps. */
export async function startSkillFocus(subjectId: string): Promise<ActionResult> {
  const { username } = await validateIdentity();
  try {
    const { subjects } = await readMasterSubjectFile(username);
    if (!subjects.some((subject) => subject.id === subjectId)) return { ok: false, error: "That skill no longer exists." };
    (await cookies()).set(SKILL_FOCUS_COOKIE, subjectId, { path: "/", sameSite: "lax", httpOnly: true });
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (error) {
    console.error("[skill-workspace] Could not set the skill focus:", error);
    return { ok: false, error: "Could not change the sidebar. Please try again." };
  }
}

/** Shows every app again in the sidebars. */
export async function endSkillFocus(): Promise<ActionResult> {
  await validateIdentity();
  (await cookies()).set(SKILL_FOCUS_COOKIE, "", { path: "/", sameSite: "lax", httpOnly: true, maxAge: 0 });
  revalidatePath("/", "layout");
  return { ok: true };
}
