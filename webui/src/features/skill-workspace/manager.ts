"use server";

/** The app manager: a short chat that suggests apps and agents for one skill. It never adds anything itself. */
import { z } from "zod";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import { suggestsDanger } from "@/features/gym/feel/lib/safety";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { readMasterSubjectFile } from "@/features/master-subject/lib/store";
import { getPages } from "@/features/masteradmin/admin/actions/page-actions";
import { UserFacingError } from "@/lib/action-result";
import { listWorkspaceAgents } from "./lib/agents";
import { buildAgents, buildApps, forSkillBoard, withReplacements } from "./lib/catalog";
import { BOXES, BOX_TITLES } from "./lib/board";
import { appKey } from "./lib/items";
import { readBoards, readWorkspaces } from "./lib/store";

const messagesSchema = z
  .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().trim().min(1).max(1000) }))
  .min(1)
  .max(20);

export type ManagerMessage = z.infer<typeof messagesSchema>[number];
export type ManagerReply =
  | { ok: true; reply: string; picks: { key: string; why: string }[]; urgent: boolean; profile?: string; model?: string }
  | { ok: false; error: string };

const INSTRUCTIONS = `You are the app manager of a personal growth app. You help a person choose which apps and agents to put on the board for one skill, so they stay focused.
The Conversation section is what the person has said so far. Answer their latest message.
- If you do not yet know what they want to get better at within this skill, ask one short question and suggest nothing. Never ask more than two questions in the whole conversation.
- Otherwise suggest at most six candidates, the most useful first. Fewer is better than padding. Do not repeat what is already on the board.
- "why" is one short sentence saying how that candidate helps this skill. Claim only what its description says.
- If nothing fits something they asked for, say so plainly.
- "On the board now" lists the boxes and apps the person already uses. Never suggest those again. You may mention them to explain a suggestion, for example "works alongside your Tasks box".
- "reply" is at most three short sentences, in the person's language.`;

const resultSchema = z.object({
  reasoning: z.string().describe("What the person needs for this skill and which candidates fit."),
  reply: z.string(),
  picks: z.array(z.object({ candidate: z.string().describe("The candidate's number."), why: z.string() })).max(6),
});

export async function askAppManager(subjectId: string, input: ManagerMessage[]): Promise<ManagerReply> {
  const { username } = await validateIdentity();
  const parsed = messagesSchema.safeParse(input);
  if (!parsed.success || parsed.data.at(-1)?.role !== "user") return { ok: false, error: "Keep each message under 1000 characters, or start a new chat." };

  // Someone in danger gets help lines at once, and their words are not sent to a model.
  if (suggestsDanger(parsed.data.at(-1)!.content)) return { ok: true, reply: "", picks: [], urgent: true };

  try {
    const subject = (await readMasterSubjectFile(username)).subjects.find((item) => item.id === subjectId);
    if (!subject) return { ok: false, error: "That skill no longer exists." };

    const [pages, agents, workspaces, boards] = await Promise.all([
      getPages(),
      listWorkspaceAgents(username, subjectId),
      readWorkspaces(username),
      readBoards(username),
    ]);
    const hidden = new Set(boards[subjectId]?.hidden ?? []);
    const boxes = BOXES.filter((box) => !hidden.has(box)).map((box) => BOX_TITLES[box]);
    // Tasks and Notes already have their own boxes on every board.
    const boxed = new Set([appKey("/tasks"), appKey("/personal/notes")]);
    const agentEntries = buildAgents(agents);
    const { apps, byKey } = withReplacements(buildApps(pages), agentEntries);
    const all = [...forSkillBoard(apps), ...agentEntries];
    const added = new Set((workspaces[subjectId] ?? []).map((key) => byKey.get(key)?.key ?? key));
    const candidates = all.filter((entry) => !added.has(entry.key) && !boxed.has(entry.key));
    const onBoard = [...boxes, ...[...added].flatMap((key) => byKey.get(key)?.title ?? [])];

    const llm = await getLlmForCurrentUser({ tier: "light" });
    const result = await runStructured({
      client: llm.client,
      modelName: llm.modelName,
      instructions: INSTRUCTIONS,
      sections: [
        { label: "On the board now", value: onBoard.join(", ") },
        { label: "Candidates", value: candidates.map((entry, i) => `${i + 1}. ${entry.title} (${entry.label}): ${entry.description.slice(0, 120)}`).join("\n") },
        { label: "Conversation", value: parsed.data.map((message) => `${message.role === "user" ? "Person" : "You"}: ${message.content}`).join("\n") },
      ],
      schema: resultSchema,
      toolName: "suggest_for_skill",
      toolDescription: "Reply to the person and suggest apps and agents for the skill.",
      temperature: 0.3,
      masterSubject: subject,
    });
    // Say which profile was used: the light one can be broken while the complex one works.
    if (!result.ok) return { ok: false, error: `${result.error} The app manager used the profile "${llm.profileName}".` };

    // The model only returns candidate numbers, so it cannot invent a link.
    const picks = new Map<string, string>();
    for (const { candidate, why } of result.data.picks) {
      const entry = candidates[Number.parseInt(candidate, 10) - 1];
      if (entry) picks.set(entry.key, why);
    }
    // The profile and model names are labels only. No key or base URL is returned.
    return {
      ok: true,
      reply: result.data.reply.trim(),
      picks: [...picks].map(([key, why]) => ({ key, why })),
      urgent: false,
      profile: llm.profileName,
      model: llm.modelName,
    };
  } catch (error) {
    if (error instanceof UserFacingError) return { ok: false, error: error.message };
    console.error("[skill-workspace] app manager failed:", error);
    return { ok: false, error: "The app manager could not answer. Try again, or add apps by hand." };
  }
}
