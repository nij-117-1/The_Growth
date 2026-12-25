/**
 * The one way a Linguistic engine calls the model. It takes the languages, level and goal from the
 * learner's saved pair (never from the browser) and returns errors as data. Server-only.
 */
import "server-only";
import { unstable_rethrow } from "next/navigation";
import type { z } from "zod";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { UserFacingError } from "@/lib/action-result";
import { runStructured, type StructuredInput } from "@/features/ai/lib/structured";
import { getChosenLanguagePairForCurrentUser } from "@/features/linguistic/language-profiles/lib/profiles-store";
import { ProfileError } from "@/features/linguistic/language-profiles/lib/profiles";
import type { Level } from "@/features/linguistic/language-profiles/types";
import type { EngineResult } from "./result";

export interface EnginePair {
  nativeLanguage: string;
  targetLanguage: string;
  /** A1 when the learner has not set one. */
  level: Level;
  goal: string;
}

export async function getEnginePair(): Promise<EnginePair> {
  const pair = await getChosenLanguagePairForCurrentUser();
  return { ...pair, level: pair.level ?? "A1", goal: pair.goal ?? "" };
}

export interface EngineCall<S extends z.ZodType> {
  instructions: string;
  /** The engine's own inputs. The language pair, level and goal are added in front. */
  sections: StructuredInput<S>["sections"];
  schema: S;
  toolName: string;
  toolDescription: string;
  orderRule?: StructuredInput<S>["orderRule"];
  images?: StructuredInput<S>["images"];
  temperature?: number;
  maxTokens?: number;
  /** "light" for small, quick calls. */
  tier?: "light";
}

/** Throws a readable Error when the model fails. Use inside engineAction. */
export async function runEngine<S extends z.ZodType>(pair: EnginePair, call: EngineCall<S>): Promise<z.output<S>> {
  const { tier, sections, ...rest } = call;
  const { client, modelName } = await getLlmForCurrentUser(tier ? { tier } : undefined);
  const result = await runStructured({
    ...rest,
    client,
    modelName,
    sections: [
      { label: "Native language (write explanations in this)", value: pair.nativeLanguage },
      { label: "Target language (being learned)", value: pair.targetLanguage },
      { label: "CEFR level", value: pair.level },
      { label: "Learner's goal", value: pair.goal || "Everyday life" },
      ...sections,
    ],
  });
  if (!result.ok) throw new Error(result.error);
  return result.data;
}

/** Wraps a Server Action body. Only messages written for the user are passed through. */
export async function engineAction<T>(name: string, task: () => Promise<T>): Promise<EngineResult<T>> {
  try {
    return { ok: true, data: await task() };
  } catch (error) {
    unstable_rethrow(error);
    console.error(`[linguistic:${name}]`, error);
    const readable = error instanceof ProfileError || error instanceof UserFacingError || (error instanceof Error && error.constructor === Error);
    return { ok: false, error: readable ? (error as Error).message : "Something went wrong. Please try again." };
  }
}
