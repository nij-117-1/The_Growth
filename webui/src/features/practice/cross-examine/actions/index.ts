/**
 * Server Actions for Cross-Examine. The answer key and private accounts go to the browser only
 * encrypted, so a saved session can carry the case without revealing it.
 */
"use server";

import { z } from "zod";
import { decryptSecret, encryptSecret } from "@/features/ai/lib/crypto";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { safeAction, UserFacingError, type ActionResult } from "@/lib/action-result";
import { toPublicCase } from "../lib/case";
import { askWitness, writeCase } from "../lib/model";
import {
  caseRequestSchema, exchangeSchema, MAX_QUESTIONS, pickSchema,
  type CaseRequest, type Exchange, type Pick3, type PublicCase, type Reveal, type SecretCase,
} from "../types";

const sealedSchema = z.string().min(1).max(60_000);
const askSchema = z.object({
  sealed: sealedSchema,
  witness: exchangeSchema.shape.witness,
  question: exchangeSchema.shape.question,
  history: z.array(exchangeSchema).max(MAX_QUESTIONS - 1),
});

/** Encryption is authenticated, so a case that opens is one this server wrote. */
function open(sealed: string): SecretCase {
  try {
    return JSON.parse(decryptSecret(sealed)) as SecretCase;
  } catch {
    throw new UserFacingError("This case can no longer be opened. Start a new one.");
  }
}

export async function newInterviewAction(input: CaseRequest): Promise<ActionResult<{ sealed: string; data: PublicCase }>> {
  return safeAction(async () => {
    const parsed = caseRequestSchema.safeParse(input);
    if (!parsed.success) throw new UserFacingError("Choose a setting and a level.");
    const secret = await writeCase(await getLlmForCurrentUser(), parsed.data);
    return { sealed: encryptSecret(JSON.stringify(secret)), data: toPublicCase(secret) };
  });
}

export async function askWitnessAction(input: {
  sealed: string;
  witness: number;
  question: string;
  history: Exchange[];
}): Promise<ActionResult<string>> {
  return safeAction(async () => {
    const parsed = askSchema.safeParse(input);
    if (!parsed.success) throw new UserFacingError("Ask a shorter question, or start a new case.");
    const { sealed, witness, question, history } = parsed.data;
    const secret = open(sealed);
    return askWitness(await getLlmForCurrentUser({ tier: "light" }), secret, witness, question, history);
  });
}

export async function accuseAction(sealed: string, pick: Pick3): Promise<ActionResult<Reveal>> {
  return safeAction(async () => {
    await validateIdentity();
    if (!sealedSchema.safeParse(sealed).success || !pickSchema.safeParse(pick).success) {
      throw new UserFacingError("Choose a witness, a sentence and a piece of evidence.");
    }
    const { truth, key, mistaken, lieWhy, mistakeWhy, crackingQuestion } = open(sealed);
    return { truth, key, mistaken, lieWhy, mistakeWhy, crackingQuestion };
  });
}
