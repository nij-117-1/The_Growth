"use server";

/**
 * "Write with AI" and "Edit with AI" for an agent's system prompt. Personal agents are the
 * signed-in user's own. Shared agents need an administrator, the same rule as saving them.
 * Returns the text only; the form decides whether to keep it.
 */
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import { agentAdmin, ADMIN_ONLY_ERROR } from "../lib/admin";
import { PERSONAL_LIMITS } from "../lib/personal-model";
import {
  normalizePrompt,
  PROMPT_WRITER_INSTRUCTIONS,
  PROMPT_WRITER_TEMPERATURE,
  PROMPT_WRITER_TOOL,
  promptWriterSchema,
  type PromptWriterMode,
} from "../lib/prompt-writer";

export type PromptWriterKind = "persona" | "agent";

export interface WriteSystemPromptInput {
  kind: PromptWriterKind;
  /** "write" when the prompt box is empty, "edit" when it has text. */
  mode: PromptWriterMode;
  /** The current prompt. Required for edit mode. */
  current: string;
  /** What the user wants: a description to write from, or a change to make. */
  request: string;
  name: string;
  description: string;
}

export type WriteSystemPromptResult =
  | { ok: true; prompt: string; note: string }
  | { ok: false; error: string };

const MAX_REQUEST = 1000;
const MAX_CURRENT = 8000;

export async function writeSystemPromptAction(input: WriteSystemPromptInput): Promise<WriteSystemPromptResult> {
  if (input.kind === "agent") {
    const admin = await agentAdmin();
    if (!admin) return { ok: false, error: ADMIN_ONLY_ERROR };
  } else {
    await validateIdentity();
  }

  const request = String(input.request ?? "").trim().slice(0, MAX_REQUEST);
  const current = String(input.current ?? "").trim().slice(0, MAX_CURRENT);
  if (!request) return { ok: false, error: input.mode === "edit" ? "Say what to change first." : "Describe the agent first." };
  if (input.mode === "edit" && !current) return { ok: false, error: "Write a prompt first, or use Write with AI." };
  const name = String(input.name ?? "").trim().slice(0, PERSONAL_LIMITS.nameChars);
  const description = String(input.description ?? "").trim().slice(0, PERSONAL_LIMITS.descriptionChars);

  try {
    const { client, modelName } = await getLlmForCurrentUser({ tier: "light" });
    const result = await runStructured({
      client,
      modelName,
      instructions: PROMPT_WRITER_INSTRUCTIONS[input.mode],
      sections:
        input.mode === "edit"
          ? [
              { label: "Assistant name", value: name },
              { label: "Short description", value: description },
              { label: "Current system prompt", value: current },
              { label: "Change request", value: request },
            ]
          : [
              { label: "Assistant name", value: name },
              { label: "Short description", value: description },
              { label: "What it should do", value: request },
            ],
      schema: promptWriterSchema,
      toolName: PROMPT_WRITER_TOOL.name,
      toolDescription: PROMPT_WRITER_TOOL.description,
      temperature: PROMPT_WRITER_TEMPERATURE,
    });
    if (!result.ok) return { ok: false, error: result.error };
    const normalised = normalizePrompt(result.data);
    if (!normalised) return { ok: false, error: "The AI returned an empty prompt. Try again." };
    return { ok: true, prompt: normalised.prompt, note: normalised.note };
  } catch (error) {
    console.error("Could not write a system prompt", error);
    return { ok: false, error: error instanceof Error && error.message.length < 200 ? error.message : "The prompt could not be written. Try again." };
  }
}
