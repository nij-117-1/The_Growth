/** Server Actions for "Be the liar". The evidence you have not seen travels encrypted. */
"use server";

import { z } from "zod";
import { decryptSecret, encryptSecret } from "@/features/ai/lib/crypto";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { safeAction, UserFacingError, type ActionResult } from "@/lib/action-result";
import { judgeAccount, nextQuestion, writeCover } from "../lib/model";
import {
  caseRequestSchema, MAX_QUESTIONS, MAX_STORY_CHARS, replySchema,
  type CaseRequest, type CoverCase, type CoverDraft, type Reply, type Verdict,
} from "../types";

const accountSchema = z.object({
  sealed: z.string().min(1).max(60_000),
  story: z.string().trim().min(1).max(MAX_STORY_CHARS),
  replies: z.array(replySchema).max(MAX_QUESTIONS),
});
interface Account {
  sealed: string;
  story: string;
  replies: Reply[];
}

function open(input: Account) {
  const parsed = accountSchema.safeParse(input);
  if (!parsed.success) throw new UserFacingError("Write a shorter story or answer.");
  try {
    return { ...parsed.data, secret: JSON.parse(decryptSecret(parsed.data.sealed)) as CoverDraft };
  } catch {
    throw new UserFacingError("This case can no longer be opened. Start a new one.");
  }
}

export async function newCoverAction(input: CaseRequest): Promise<ActionResult<{ sealed: string; data: CoverCase }>> {
  return safeAction(async () => {
    const parsed = caseRequestSchema.safeParse(input);
    if (!parsed.success) throw new UserFacingError("Choose a setting and a level.");
    const draft = await writeCover(await getLlmForCurrentUser(), parsed.data);
    const { title, incident, secret, shown } = draft;
    return { sealed: encryptSecret(JSON.stringify(draft)), data: { title, incident, secret, evidence: shown } };
  });
}

export async function interrogateAction(input: Account): Promise<ActionResult<string>> {
  return safeAction(async () => {
    const { secret, story, replies } = open(input);
    return nextQuestion(await getLlmForCurrentUser({ tier: "light" }), secret, story, replies);
  });
}

export async function judgeAction(input: Account): Promise<ActionResult<Verdict>> {
  return safeAction(async () => {
    const { secret, story, replies } = open(input);
    return judgeAccount(await getLlmForCurrentUser(), secret, story, replies);
  });
}
