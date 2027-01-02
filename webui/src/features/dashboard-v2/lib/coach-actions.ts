"use server";
/**
 * The coach on a v2 skill page: switch it on or off, talk to it, and answer its proposals.
 * The username always comes from validateIdentity(). The browser sends only ids for a proposal;
 * what is applied is the one saved on the server.
 */
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { readActivity } from "@/features/activity-log/lib/store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { generateStructured } from "@/features/practice/testing-portal/lib/generation";
import { skillEntries } from "@/features/skill-workspace/lib/progress";
import { dateKey } from "@/features/tools/tasks/lib/dates";
import { readAppData, readSkill, updateAppData, updateSkill } from "@/features/user-data/lib/skill-store";
import { UserFacingError } from "@/lib/action-result";
import {
  applyChange,
  coachOutput,
  coachRefs,
  COACH_HISTORY,
  COACH_KEEP,
  COACH_TEXT_MAX,
  describeChange,
  LEVEL_LABEL,
  normalizeCoach,
  toProposals,
  type CoachData,
  type CoachMessage,
} from "./coach-rules";
import { normalizeBoard } from "./skill-board-rules";
import { subskillStats } from "./skill-stats";
import { withSubskills } from "./skill-entries";

type Result = { ok: true } | { ok: false; error: string };

const INSTRUCTIONS = `You are the coach for one skill. You help the person split it into subskills and find the right level for each one.
- A level is the difficulty to practise next: Easy, Normal, Hard or Expert.
- Before you set a level, use the results given and what the person says. If you do not know enough, ask one short question and wait. To check a level, ask one concrete question about the subskill at a time.
- You cannot change anything yourself. Put every change in "changes"; the person applies or ignores each one. Never say a change is already made.
- Propose a change only when the person asks for it or agrees it would help. A level you propose must follow from your reason.
- A good list has 6 to 20 subskills, each narrow enough to practise on its own. Do not propose one that already exists.
- Archive instead of deleting. Refer to existing subskills by their reference, such as S2, in "subskill", and by name in your reply.
- Keep the reply short and plain: under 120 words unless the person asks for more. Markdown is allowed.
- Stay on this skill.`;

function refresh(skillId: string) {
  revalidatePath(`/dashboardv2/skills/${skillId}`);
  revalidatePath("/dashboardv2");
}

const coachPlace = (skillId: string) => ({ area: "skill", skillId }) as const;

async function changeCoach(username: string, skillId: string, change: (coach: CoachData) => CoachData | Promise<CoachData>) {
  await updateAppData<unknown>(username, coachPlace(skillId), "coach", {}, async (stored) => change(normalizeCoach(stored)));
}

function failed(what: string, error: unknown, fallback: string): { ok: false; error: string } {
  console.error(`[dashboard-v2] ${what}:`, error);
  // A readable message from the model layer or the rules is shown; anything with a path is not.
  const shown =
    error instanceof UserFacingError || (error instanceof Error && error.message.length < 200 && !/[\\/]/.test(error.message));
  return { ok: false, error: shown ? (error as Error).message : fallback };
}

export async function setCoachOn(skillId: string, on: boolean): Promise<Result> {
  const { username } = await validateIdentity();
  try {
    await changeCoach(username, skillId, (coach) => ({ ...coach, on: on === true }));
    refresh(skillId);
    return { ok: true };
  } catch (error) {
    return failed("Could not switch the coach", error, "Could not save. Please try again.");
  }
}

export async function clearCoachChat(skillId: string): Promise<Result> {
  const { username } = await validateIdentity();
  try {
    await changeCoach(username, skillId, (coach) => ({ ...coach, messages: [] }));
    refresh(skillId);
    return { ok: true };
  } catch (error) {
    return failed("Could not clear the coach chat", error, "Could not clear the chat. Please try again.");
  }
}

/** What the coach knows about the skill, as labelled sections for the model. */
async function context(username: string, skillId: string, coach: CoachData) {
  const skill = await readSkill(username, skillId);
  if (!skill) throw new UserFacingError("That skill no longer exists.");
  const [board, log] = await Promise.all([
    readAppData<unknown>(username, coachPlace(skillId), "board", {}).then(normalizeBoard),
    readActivity(username).catch(() => []),
  ]);
  const entries = await withSubskills(username, skillId, skillEntries(log, skillId, null));
  const refs = coachRefs(skill);
  const stats = new Map(subskillStats(refs.map(({ item }) => item), entries).map((item) => [item.id, item]));
  const subskills = refs.map(({ ref, item }) => {
    const found = stats.get(item.id)!;
    const results = entries
      .filter((entry) => entry.subskillId === item.id && entry.total)
      .slice(-3)
      .map((entry) => `${entry.correct ?? 0}/${entry.total} on ${entry.day}`);
    return [
      `${ref}: ${item.name}`,
      item.archived ? "archived" : `level: ${item.stage ? LEVEL_LABEL[item.stage] : "not set"}`,
      found.sessions === 0 ? "not practised" : `practised ${found.sessions} times, last ${found.lastDay}`,
      found.accuracy === null ? null : `${found.accuracy}% right`,
      results.length ? `recent: ${results.join(", ")}` : null,
    ]
      .filter(Boolean)
      .join("; ");
  });
  const history = coach.messages.slice(-COACH_HISTORY).map((message) => {
    const changes = message.proposals.map((item) => `${describeChange(item)} (${item.status})`).join("; ");
    return `${message.role === "user" ? "Person" : "Coach"}: ${message.text}${changes ? `\n[Proposed: ${changes}]` : ""}`;
  });
  return {
    skill,
    sections: [
      { label: "Today", value: dateKey(new Date()) },
      { label: "Skill", value: `${skill.name} (${skill.kind})` },
      { label: "Goal", value: board.goal },
      { label: "Person's own progress estimate", value: board.progress ? `${board.progress.percent}%. ${board.progress.note}` : "" },
      { label: "Subskills", value: subskills.join("\n") },
      { label: "Conversation so far", value: history.join("\n\n") },
    ],
  };
}

export async function sendToCoach(skillId: string, text: string): Promise<Result> {
  const { username } = await validateIdentity();
  const message = typeof text === "string" ? text.trim() : "";
  if (!message || message.length > COACH_TEXT_MAX) return { ok: false, error: `Write a message of 1 to ${COACH_TEXT_MAX} characters.` };
  try {
    const coach = normalizeCoach(await readAppData<unknown>(username, coachPlace(skillId), "coach", {}));
    if (!coach.on) return { ok: false, error: "The coach is off. Turn it on to chat." };
    const { skill, sections } = await context(username, skillId, coach);
    const asked: CoachMessage = { id: randomUUID(), role: "user", text: message, at: new Date().toISOString(), proposals: [] };
    const output = await generateStructured({
      instructions: INSTRUCTIONS,
      sections: [...sections, { label: "New message from the person", value: message }],
      schema: coachOutput,
      toolName: "coach_reply",
      toolDescription: "Reply to the person and list any changes you propose.",
    });
    const reply: CoachMessage = {
      id: randomUUID(),
      role: "coach",
      text: output.reply.trim(),
      at: new Date().toISOString(),
      proposals: toProposals(output.changes, skill, randomUUID),
    };
    // Saved only after the model answered, so a failed call leaves the chat as it was.
    await changeCoach(username, skillId, (current) => ({ ...current, messages: [...current.messages, asked, reply].slice(-COACH_KEEP) }));
    refresh(skillId);
    return { ok: true };
  } catch (error) {
    return failed("The coach could not answer", error, "The coach could not answer. Please try again.");
  }
}

/** Applies or dismisses one saved proposal. A proposal can be answered once. */
export async function answerCoachProposal(skillId: string, messageId: string, proposalId: string, apply: boolean): Promise<Result> {
  const { username } = await validateIdentity();
  try {
    await changeCoach(username, skillId, async (coach) => {
      const proposal = coach.messages.find((item) => item.id === messageId)?.proposals.find((item) => item.id === proposalId);
      if (!proposal || proposal.status !== "pending") throw new UserFacingError("That suggestion was already answered.");
      if (apply === true) await updateSkill(username, skillId, (skill) => applyChange(skill, proposal, randomUUID()));
      proposal.status = apply === true ? "applied" : "dismissed";
      return coach;
    });
    refresh(skillId);
    return { ok: true };
  } catch (error) {
    return failed("Could not answer the suggestion", error, "Could not save. Please try again.");
  }
}
