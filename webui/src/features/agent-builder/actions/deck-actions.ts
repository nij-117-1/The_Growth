"use server";

/**
 * Actions for "Build with AI". Personal agents are the signed-in user's own. Shared agents need an
 * administrator, the same rule as saving them in the full editor.
 */
import { revalidatePath } from "next/cache";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import { ADMIN_ONLY_ERROR, agentAdmin } from "../lib/admin";
import { getAgent, updateAgent } from "../lib/agent-store";
import { cardSchema, CARD_INSTRUCTIONS, DECK_INSTRUCTIONS, DECK_WRITER_TEMPERATURE, deckSchema } from "../lib/deck-writer";
import { cleanStarters, DEFAULT_AVATAR, PERSONAL_LIMITS } from "../lib/personal-model";
import { DECK_CARDS, type CardId } from "../lib/persona-deck";

export type DeckKind = "personal" | "shared";

export interface DraftedDeck {
  name: string;
  description: string;
  avatar: string;
  cards: Record<CardId, string>;
  starters: string[];
  questions: string[];
}

type Failure = { ok: false; error: string };

const MAX_IDEA = 2000;
const MAX_CONTEXT = 8000;

async function allowed(kind: DeckKind): Promise<Failure | null> {
  if (kind !== "personal") return (await agentAdmin()) ? null : { ok: false, error: ADMIN_ONLY_ERROR };
  await validateIdentity();
  return null;
}

function failure(error: unknown): Failure {
  console.error("Build with AI failed", error);
  return { ok: false, error: error instanceof Error && error.message.length < 200 ? error.message : "The AI could not write that. Try again." };
}

function clip(value: unknown, max: number): string {
  return String(value ?? "").trim().slice(0, max);
}

/** Models sometimes repeat the card's heading despite being told not to. */
function cardText(value: string): string {
  return value.replace(/^\s*#{1,6}[^\n]*\n/, "").trim();
}

function lines(value: string): string[] {
  return value.split("\n").map((line) => line.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, "").trim()).filter(Boolean);
}

export async function draftDeckAction(input: {
  kind: DeckKind;
  idea: string;
  answers: string;
  keep: string;
}): Promise<{ ok: true; deck: DraftedDeck } | Failure> {
  const denied = await allowed(input.kind);
  if (denied) return denied;
  const idea = clip(input.idea, MAX_IDEA);
  if (!idea) return { ok: false, error: "Describe the agent first." };
  try {
    const { client, modelName } = await getLlmForCurrentUser({ tier: "light" });
    const result = await runStructured({
      client,
      modelName,
      instructions: DECK_INSTRUCTIONS,
      sections: [
        { label: "Idea", value: idea },
        { label: "Answers to earlier questions", value: clip(input.answers, MAX_IDEA) },
        { label: "Cards to keep as they are", value: clip(input.keep, MAX_CONTEXT) },
      ],
      schema: deckSchema,
      toolName: "write_agent_cards",
      toolDescription: "Save the agent's cards.",
      temperature: DECK_WRITER_TEMPERATURE,
    });
    if (!result.ok) return { ok: false, error: result.error };
    const data = result.data;
    const cards = Object.fromEntries(DECK_CARDS.map((card) => [card.id, cardText(data[card.id])])) as Record<CardId, string>;
    if (!cards.role) return { ok: false, error: "The AI returned an empty agent. Try again." };
    return {
      ok: true,
      deck: {
        name: clip(data.name, PERSONAL_LIMITS.nameChars),
        description: clip(data.description, PERSONAL_LIMITS.descriptionChars),
        avatar: Array.from(data.avatar.trim()).slice(0, PERSONAL_LIMITS.avatarChars).join("") || DEFAULT_AVATAR,
        cards,
        starters: cleanStarters(lines(data.starters)),
        questions: lines(data.questions).slice(0, 3),
      },
    };
  } catch (error) {
    return failure(error);
  }
}

export async function rewriteCardAction(input: {
  kind: DeckKind;
  card: CardId;
  current: string;
  request: string;
  instructions: string;
}): Promise<{ ok: true; text: string } | Failure> {
  const denied = await allowed(input.kind);
  if (denied) return denied;
  const card = DECK_CARDS.find((item) => item.id === input.card);
  if (!card) return { ok: false, error: "Unknown card." };
  try {
    const { client, modelName } = await getLlmForCurrentUser({ tier: "light" });
    const result = await runStructured({
      client,
      modelName,
      instructions: CARD_INSTRUCTIONS,
      sections: [
        { label: "All cards", value: clip(input.instructions, MAX_CONTEXT) },
        { label: "Card to revise", value: `${card.title}: ${card.hint}` },
        { label: "Current text", value: clip(input.current, MAX_CONTEXT) },
        { label: "Change request", value: clip(input.request, 500) || "Write it again in a noticeably different way." },
      ],
      schema: cardSchema,
      toolName: "write_card",
      toolDescription: "Save the card's new text.",
      temperature: DECK_WRITER_TEMPERATURE,
    });
    if (!result.ok) return { ok: false, error: result.error };
    const text = cardText(result.data.text);
    return text ? { ok: true, text } : { ok: false, error: "The AI returned an empty card. Try again." };
  } catch (error) {
    return failure(error);
  }
}

/**
 * Saves only what the card builder edits on an existing shared agent. Its model, tools, skills,
 * and other settings stay as they are.
 */
export async function saveDeckAction(
  id: string,
  input: { name: string; description: string; instructions: string; starters: string[] },
): Promise<{ ok: true; id: string } | Failure> {
  if (!(await agentAdmin())) return { ok: false, error: ADMIN_ONLY_ERROR };
  const name = String(input.name ?? "").trim();
  const instructions = String(input.instructions ?? "").trim();
  if (!name || name.length > 80) return { ok: false, error: "Give the agent a name of up to 80 characters." };
  if (!instructions) return { ok: false, error: "Fill in at least one card." };

  const current = await getAgent(id);
  const updated =
    current &&
    (await updateAgent(id, {
      ...current,
      name,
      description: String(input.description ?? "").trim(),
      instructions,
      starters: cleanStarters(input.starters),
    }));
  if (!updated) return { ok: false, error: "This agent no longer exists. Refresh the page." };

  revalidatePath("/agent-builder/setup");
  revalidatePath("/chat/agents");
  return { ok: true, id };
}
