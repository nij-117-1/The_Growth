// src/features/practice/puzzle/lib/seal.ts
/**
 * Seals a puzzle solution so the browser never holds it in readable form.
 * Uses the app's AES-256-GCM helper with AI_ENCRYPTION_KEY, which is already required for AI features.
 * Server-only: the key never reaches the client.
 */
import "server-only";
import { decryptSecret, encryptSecret } from "@/features/ai/lib/crypto";
import { UserFacingError } from "@/lib/action-result";

export function sealSolution(solution: string): string {
  return encryptSecret(solution);
}

/** Opens a sealed solution. Throws a readable error if the token is missing, forged, or from another key. */
export function openSolution(sealed: string): string {
  try {
    return decryptSecret(sealed);
  } catch {
    throw new UserFacingError("This puzzle can no longer be checked. Generate a new puzzle to keep going.");
  }
}
