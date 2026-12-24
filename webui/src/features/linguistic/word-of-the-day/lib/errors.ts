/** Turns a thrown error into a message that is safe and useful to show. Server-only. */
import "server-only";
import { AiNotConfiguredError } from "@/features/ai/lib/llm";
import { ProfileError } from "@/features/linguistic/language-profiles/lib/profiles";

export function userMessage(error: unknown): string {
  if (error instanceof ProfileError || error instanceof AiNotConfiguredError) return error.message;
  console.error("[word-of-the-day]", error);
  return "Something went wrong. Please try again.";
}
