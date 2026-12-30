// src/features/practice/simulator/lib/caller.ts
/** Server-only helpers shared by the simulator engine and the simulator builder. */
import "server-only";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import type { StructuredResult } from "@/features/ai/lib/structured";
import type { ModelTier } from "@/features/ai/types";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import type { MasterSubjectScope } from "@/features/master-subject/lib/scope";
import { NO_SUBJECT_MESSAGE } from "../types";

export type EngineResult<T> = { ok: true; data: T } | { ok: false; error: string };

export interface Caller {
  owner: string;
  scope: MasterSubjectScope;
  activeId: string;
}

/** Owner and active subject for the signed-in user. Fails when no subject is active. */
export async function caller(): Promise<Caller | { error: string }> {
  const identity = await validateIdentity();
  const scoped = await getMasterSubjectScope(identity.username);
  if (!scoped.subject || !scoped.activeId) return { error: NO_SUBJECT_MESSAGE };
  return {
    owner: identity.username,
    activeId: scoped.activeId,
    scope: { activeId: scoped.activeId, legacyId: scoped.legacyId },
  };
}

export type Llm = { client: Awaited<ReturnType<typeof getLlmForCurrentUser>>["client"]; modelName: string };

/** The model for the given tier. Defaults to complex. */
export async function modelOrError(tier?: ModelTier): Promise<Llm | { error: string }> {
  try {
    const llm = await getLlmForCurrentUser({ tier });
    return { client: llm.client, modelName: llm.modelName };
  } catch (error) {
    console.error("[simulator] model not available:", error);
    return { error: "No AI profile is set up for your account, so the simulator cannot run. Set one up, then try again." };
  }
}

/** Logs the full model error on the server and returns a readable message to the learner. */
export function modelFailure<T>(result: Exclude<StructuredResult<unknown>, { ok: true }>): EngineResult<T> {
  console.error("[simulator] model step failed:", result.error);
  return { ok: false, error: "The simulator could not answer. Your progress is kept, so try again." };
}
