import "server-only";
import { unstable_rethrow } from "next/navigation";
import { AiNotConfiguredError } from "@/features/ai/lib/llm";

/** Turns an unexpected error into an action result. Internal details stay in the server log. */
export function actionFailure(error: unknown, context: string): { ok: false; error: string } {
  unstable_rethrow(error); // auth redirects must still redirect
  console.error(`${context}:`, error);
  return {
    ok: false,
    error: error instanceof AiNotConfiguredError ? error.message : "Something went wrong. Please try again.",
  };
}
