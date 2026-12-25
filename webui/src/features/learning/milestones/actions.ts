// src/features/learning/milestones/actions.ts
/**
 * Server Actions for Milestones & Portfolio. The owner always comes from validateIdentity().
 * Every change names the master subject the page was loaded for (`subjectId`); if the learner
 * has switched subjects since, the change is refused so a stale page cannot write to the new one.
 */
"use server";

import { z } from "zod";
import { getTree, listTreeFiles } from "@/features/learning/skill-architect/lib/db";
import { AiNotConfiguredError } from "@/features/ai/lib/llm";
import { recordActivity, removeActivity } from "@/features/activity-log/lib/store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import {
  addEvidenceTo,
  appendDrafts,
  applyDraft,
  moveMilestone,
  removeEvidenceFrom,
  renumber,
  transitionMilestone,
  validateDraft,
  validateEvidence,
} from "./lib/milestones";
import { runMilestoneSuggestion } from "./lib/suggest";
import { readMilestones, updateMilestones } from "./lib/store";
import { findNode, toTreeOption } from "./lib/tree-link";
import {
  LIMITS,
  MILESTONE_STATUSES,
  type ActionResult,
  type EvidenceDraft,
  type Milestone,
  type MilestoneDraft,
  type MilestoneStatus,
  type MilestonesData,
  type SuggestionBatch,
} from "./types";

const NO_SUBJECT = "Choose a master subject first from the Learning page.";
const SUBJECT_CHANGED = "Your master subject changed. Reload the page and try again.";

function failure(error: unknown): { ok: false; error: string } {
  if (error instanceof AiNotConfiguredError) return { ok: false, error: error.message };
  return { ok: false, error: error instanceof Error ? error.message : "Request failed." };
}

async function context() {
  const identity = await validateIdentity();
  const scope = await getMasterSubjectScope(identity.username);
  return { username: identity.username, scope };
}

/** Everything the page needs. The clock is read here, never during render. */
export async function loadMilestonesAction(): Promise<ActionResult<MilestonesData>> {
  try {
    const { username, scope } = await context();
    const [milestones, trees] = await Promise.all([readMilestones(username, scope), listTreeFiles(username)]);
    return {
      ok: true,
      data: {
        milestones,
        subject: scope.subject ? { id: scope.subject.id, name: scope.subject.name, kind: scope.subject.kind } : null,
        trees: trees.map(toTreeOption),
        asOf: new Date().toISOString(),
      },
    };
  } catch (error) {
    return failure(error);
  }
}

/** Checks that every tree and skill a draft links to belongs to this user and still exists. */
async function checkLinks(username: string, drafts: readonly MilestoneDraft[]): Promise<void> {
  for (const draft of drafts) {
    if (!draft.treeId) continue;
    const tree = await getTree(draft.treeId, username);
    if (!tree) throw new Error("The linked skill tree was not found.");
    if (draft.nodeId && !findNode(tree.response.skill_tree_levels, draft.nodeId)) {
      throw new Error("The linked skill was not found in that tree.");
    }
  }
}

async function mutate(
  subjectId: string,
  change: (current: Milestone[], now: string) => Milestone[],
  beforeWrite?: (username: string) => Promise<void>,
): Promise<ActionResult<Milestone[]>> {
  try {
    const { username, scope } = await context();
    if (!scope.activeId) return { ok: false, error: NO_SUBJECT };
    if (scope.activeId !== subjectId) return { ok: false, error: SUBJECT_CHANGED };
    if (beforeWrite) await beforeWrite(username);
    const now = new Date().toISOString();
    const saved = await updateMilestones(username, scope, (current) => renumber(change(current, now)));
    return { ok: true, data: saved };
  } catch (error) {
    return failure(error);
  }
}

function find(current: readonly Milestone[], id: string): Milestone {
  const found = current.find((m) => m.id === id);
  if (!found) throw new Error("That milestone no longer exists. Reload the page.");
  return found;
}

const SuggestRequestSchema = z.object({
  topic: z.string().trim().max(LIMITS.topic).optional(),
  treeId: z.string().trim().max(100).optional(),
  nodeId: z.string().trim().max(100).optional(),
});

export interface SuggestRequest {
  /** Free-text topic or skill. Optional when a skill-tree skill is chosen. */
  topic?: string;
  treeId?: string;
  nodeId?: string;
}

/**
 * Asks the model for 4 to 8 milestones. Nothing is saved: the learner edits and accepts them first.
 * Sent to the model: the topic, the chosen skill's tree text, the titles and criteria of existing
 * milestones, and the master subject (name, kind, profile including any constraints).
 */
export async function suggestMilestonesAction(request: SuggestRequest): Promise<ActionResult<SuggestionBatch>> {
  try {
    const { username, scope } = await context();
    if (!scope.activeId) return { ok: false, error: NO_SUBJECT };
    const parsed = SuggestRequestSchema.safeParse(request);
    if (!parsed.success) return { ok: false, error: `Keep the topic under ${LIMITS.topic} characters.` };
    const treeId = parsed.data.treeId || undefined;
    const nodeId = treeId ? parsed.data.nodeId || undefined : undefined;

    let node = null;
    let treeTopic: string | null = null;
    if (treeId) {
      const tree = await getTree(treeId, username);
      if (!tree) return { ok: false, error: "That skill tree was not found." };
      treeTopic = tree.topic;
      if (nodeId) {
        node = findNode(tree.response.skill_tree_levels, nodeId);
        if (!node) return { ok: false, error: "That skill was not found in the tree." };
      }
    }
    const skill = (node?.name || parsed.data.topic || treeTopic || "").trim();
    if (skill.length < 2) return { ok: false, error: "Type a topic or skill, or pick one from a skill tree." };
    if (skill.length > LIMITS.topic) return { ok: false, error: `Keep the topic under ${LIMITS.topic} characters.` };

    const existing = await readMilestones(username, scope);
    const data = await runMilestoneSuggestion({ skill, treeId, nodeId, node, treeTopic, subject: scope.subject, existing });
    return { ok: true, data };
  } catch (error) {
    return failure(error);
  }
}

/** Saves the milestones the learner accepted, after the ones already on the ladder. */
export async function addMilestonesAction(subjectId: string, drafts: MilestoneDraft[]): Promise<ActionResult<Milestone[]>> {
  const checked: MilestoneDraft[] = [];
  for (const draft of Array.isArray(drafts) ? drafts : []) {
    const v = validateDraft(draft);
    if (!v.ok) return { ok: false, error: v.error };
    checked.push(v.value);
  }
  if (checked.length === 0) return { ok: false, error: "Pick at least one milestone to save." };
  return mutate(
    subjectId,
    (current, now) => {
      if (current.length + checked.length > LIMITS.maxMilestones) {
        throw new Error(`You can keep up to ${LIMITS.maxMilestones} milestones for one subject.`);
      }
      return appendDrafts(current, checked, now, subjectId, () => crypto.randomUUID());
    },
    (username) => checkLinks(username, checked),
  );
}

export async function updateMilestoneAction(subjectId: string, id: string, draft: MilestoneDraft): Promise<ActionResult<Milestone[]>> {
  const v = validateDraft(draft);
  if (!v.ok) return { ok: false, error: v.error };
  return mutate(
    subjectId,
    (current, now) => {
      find(current, id);
      return current.map((m) => (m.id === id ? applyDraft(m, v.value, now) : m));
    },
    (username) => checkLinks(username, [v.value]),
  );
}

/**
 * Changes a status. `reflection` is optional proof written while marking achieved: it is saved
 * with the status in the same write, so neither can be lost on its own.
 */
export async function setMilestoneStatusAction(
  subjectId: string,
  id: string,
  status: MilestoneStatus,
  reflection?: string,
): Promise<ActionResult<Milestone[]>> {
  if (!(MILESTONE_STATUSES as readonly string[]).includes(status)) return { ok: false, error: "Unknown status." };
  let note: EvidenceDraft | null = null;
  if (status === "achieved" && typeof reflection === "string" && reflection.trim()) {
    const v = validateEvidence({ kind: "reflection", text: reflection });
    if (!v.ok) return { ok: false, error: v.error };
    note = v.value;
  }
  const result = await mutate(subjectId, (current, now) => {
    find(current, id);
    return current.map((m) => {
      if (m.id !== id) return m;
      const next = transitionMilestone(m, status, now);
      return note ? addEvidenceTo(next, note, crypto.randomUUID(), now) : next;
    });
  });
  if (result.ok) await logMilestone(id, status === "achieved");
  return result;
}

async function logMilestone(id: string, achieved: boolean): Promise<void> {
  const { username } = await validateIdentity();
  const now = new Date().toISOString();
  if (!achieved) await removeActivity(username, [`milestone:${id}`]);
  else await recordActivity(username, [{ key: `milestone:${id}`, day: now.slice(0, 10), at: now, source: "learning", area: "knowledge", proof: "self", label: "Milestone" }]);
}

export async function moveMilestoneAction(subjectId: string, id: string, direction: -1 | 1): Promise<ActionResult<Milestone[]>> {
  if (direction !== -1 && direction !== 1) return { ok: false, error: "Unknown direction." };
  return mutate(subjectId, (current) => {
    find(current, id);
    return moveMilestone(current, id, direction);
  });
}

export async function deleteMilestoneAction(subjectId: string, id: string): Promise<ActionResult<Milestone[]>> {
  const result = await mutate(subjectId, (current) => {
    find(current, id);
    return current.filter((m) => m.id !== id);
  });
  if (result.ok) await logMilestone(id, false);
  return result;
}

export async function addEvidenceAction(subjectId: string, id: string, draft: EvidenceDraft): Promise<ActionResult<Milestone[]>> {
  const v = validateEvidence(draft);
  if (!v.ok) return { ok: false, error: v.error };
  return mutate(subjectId, (current, now) => {
    find(current, id);
    return current.map((m) => (m.id === id ? addEvidenceTo(m, v.value, crypto.randomUUID(), now) : m));
  });
}

export async function removeEvidenceAction(subjectId: string, id: string, evidenceId: string): Promise<ActionResult<Milestone[]>> {
  return mutate(subjectId, (current, now) => {
    find(current, id);
    return current.map((m) => (m.id === id ? removeEvidenceFrom(m, evidenceId, now) : m));
  });
}
