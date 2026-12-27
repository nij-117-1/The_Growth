/**
 * Server Actions for Codebreaker. The answer is sealed here and opened only here, so the browser
 * never holds it in readable form. The owner always comes from validateIdentity().
 */
"use server";

import { randomInt, randomUUID } from "node:crypto";
import { z } from "zod";
import { decryptSecret, encryptSecret } from "@/features/ai/lib/crypto";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import { logPractice } from "@/features/gym/practice/lib/store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { safeAction, UserFacingError, type ActionResult } from "@/lib/action-result";
import { recordSession } from "../progress/lib/store";
import { checkScene, messageRule, readyScene, type Scene } from "./lib/cases";
import {
  CODE_KINDS, CODE_NAMES, encrypt, hintFor, LEVELS, MAX_HINTS, optionsFor, sameAnswer, solutionSteps, type CodeKind,
} from "./lib/ciphers";
import type { CodeProgress } from "./lib/progress";
import { addOutcome } from "./lib/store";

const level = z.union([z.literal(1), z.literal(2), z.literal(3)]);
const token = z.string().min(1).max(2000);

const sealedCase = z.object({
  owner: z.string(),
  id: z.string(),
  level,
  kind: z.enum(CODE_KINDS),
  plaintext: z.string(),
  shift: z.number(),
});

export interface CaseView {
  token: string;
  level: 1 | 2 | 3;
  sender: string;
  scene: string;
  ciphertext: string;
  options: CodeKind[];
  source: "ai" | "ready";
  /** Why a ready-made case was used although AI was asked for. */
  notice?: string;
}

async function open(value: string) {
  const { username } = await validateIdentity();
  try {
    const data = sealedCase.parse(JSON.parse(decryptSecret(token.parse(value))));
    if (data.owner === username) return { username, data };
  } catch {
    // Forged, damaged, or sealed with another key: same message as below.
  }
  throw new UserFacingError("This case can no longer be checked. Open a new case.");
}

const sceneSchema = z.object({
  sender: z.string().max(80).describe("Who or where the intercepted text came from."),
  scene: z.string().max(400).describe("2 or 3 sentences on how it was found. Never hint at the message or the code."),
  message: z.string().max(60).describe("The hidden plain message: English letters and spaces only."),
});

async function aiScene(kind: CodeKind): Promise<Scene> {
  const { client, modelName } = await getLlmForCurrentUser({ tier: "light" });
  const { words, min, max } = messageRule(kind);
  const result = await runStructured({
    client,
    modelName,
    instructions:
      "You write short, realistic training cases for professionals learning to spot and decode concealed messages. " +
      "Use an ordinary workplace setting and fictional names. Keep the tone factual, with no violence or real people or organisations. " +
      "The app encrypts the message itself, so write it in plain English. No word of the message may appear in the sender or scene.",
    sections: [
      { label: "Message length", value: `At most ${words} word(s), ${min} to ${max} letters in total.` },
      { label: "Variety seed", value: randomUUID() },
    ],
    schema: sceneSchema,
    toolName: "write_scene",
    toolDescription: "Return the case: sender, scene and plain message.",
    temperature: 0.9,
  });
  if (!result.ok) throw new UserFacingError(result.error);
  return result.data;
}

export async function newCaseAction(input: { level: number; useAi: boolean }): Promise<ActionResult<CaseView>> {
  return safeAction(async () => {
    const { username } = await validateIdentity();
    const chosen = level.parse(input.level);
    const kinds = LEVELS[chosen].kinds;
    const kind = kinds[randomInt(kinds.length)];

    let scene: Scene | null = null;
    let notice: string | undefined;
    if (input.useAi) {
      try {
        const written = await aiScene(kind);
        const message = checkScene(kind, written);
        if (message) scene = { ...written, message };
        else notice = "The AI case did not pass the checks, so this is a ready-made one.";
      } catch (error) {
        const reason = error instanceof UserFacingError ? error.message : "The AI is not available.";
        notice = `${reason} This is a ready-made case.`;
      }
    }
    const source = scene ? "ai" : "ready";
    scene ??= readyScene(kind, randomInt(1000));

    const data = { owner: username, id: randomUUID(), level: chosen, kind, plaintext: scene.message, shift: kind === "caesar" ? randomInt(1, 26) : 0 };
    return {
      token: encryptSecret(JSON.stringify(data)),
      level: chosen,
      sender: scene.sender,
      scene: scene.scene,
      ciphertext: encrypt(data),
      options: optionsFor(chosen),
      source,
      notice,
    };
  });
}

export async function hintAction(input: { token: string; index: number }): Promise<ActionResult<string>> {
  return safeAction(async () => {
    const { data } = await open(input.token);
    return hintFor(data, z.number().int().min(0).max(MAX_HINTS - 1).parse(input.index));
  });
}

const checkInput = z.object({
  token,
  /** Empty when the person asks for the solution without choosing. */
  kind: z.union([z.enum(CODE_KINDS), z.literal("")]),
  answer: z.string().max(200),
  hints: z.number().int().min(0).max(MAX_HINTS),
  reveal: z.boolean(),
});

export interface CheckResult {
  identified: boolean;
  solved: boolean;
  /** Sent only once solved or revealed. */
  solution: string[] | null;
  /** True when this check is the one that went on the record. */
  counted: boolean;
  progress: CodeProgress;
}

export async function checkCaseAction(input: z.input<typeof checkInput>): Promise<ActionResult<CheckResult>> {
  return safeAction(async () => {
    const values = checkInput.parse(input);
    const { username, data } = await open(values.token);
    const identified = values.kind === data.kind;
    const solved = !values.reveal && sameAnswer(data.kind, values.answer, data.plaintext);
    const { progress, counted } = await addOutcome(username, {
      id: data.id, kind: data.kind, level: data.level, identified, solved, hints: values.hints,
    });
    if (counted) {
      // History is secondary: if it fails, the saved progress still counts.
      try {
        await logPractice(username, { kind: "think", activity: "codes", correct: solved ? 1 : 0, total: 1, ms: null });
        await recordSession(username, {
          key: `gym:codes:${data.id}`,
          result: { area: "think", activity: "Codebreaker", correct: solved ? 1 : 0, total: 1 },
          log: { area: "mind", label: "Codebreaker", proof: "measured", correct: solved ? 1 : 0, total: 1 },
        });
      } catch (error) {
        console.error("codes: could not write the practice history", error);
      }
    }
    return { identified, solved, counted, progress, solution: solved || values.reveal ? solutionSteps(data) : null };
  });
}

const debriefSchema = z.object({
  wentWell: z.string().describe("One specific thing done well in the reasoning or method."),
  tryNext: z.string().describe("The most useful correction or sharper technique."),
  habit: z.string().describe("One habit to practise on the next case."),
});
export type Debrief = z.infer<typeof debriefSchema>;

const debriefInput = z.object({
  token,
  kind: z.union([z.enum(CODE_KINDS), z.literal("")]),
  answer: z.string().max(200),
  reasoning: z.string().max(1000),
});

export async function debriefAction(input: z.input<typeof debriefInput>): Promise<ActionResult<Debrief>> {
  return safeAction(async () => {
    const values = debriefInput.parse(input);
    const { data } = await open(values.token);
    const { client, modelName } = await getLlmForCurrentUser({ tier: "light" });
    const result = await runStructured({
      client,
      modelName,
      instructions:
        "You are an instructor debriefing a professional after a codebreaking case. Be direct, specific and respectful. " +
        "The app has already marked the answer: do not re-mark it and do not give scores. Base your points on their reasoning.",
      sections: [
        { label: "Code used", value: CODE_NAMES[data.kind] },
        { label: "Encrypted text", value: encrypt(data) },
        { label: "Correct message", value: data.plaintext },
        { label: "Code they chose", value: values.kind ? CODE_NAMES[values.kind] : "" },
        { label: "Their answer", value: values.answer },
        { label: "Their reasoning", value: values.reasoning },
      ],
      schema: debriefSchema,
      toolName: "debrief_attempt",
      toolDescription: "Return the debrief.",
      temperature: 0.3,
    });
    if (!result.ok) throw new UserFacingError(result.error);
    return result.data;
  });
}
