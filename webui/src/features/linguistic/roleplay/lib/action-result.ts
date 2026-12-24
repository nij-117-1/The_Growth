/**
 * Turns a thrown error into a returned one. Next.js hides the message of an error thrown by a
 * Server Action in production, so expected failures must be returned as data.
 */
import "server-only";
import { unstable_rethrow } from "next/navigation";
import type { ActionResult } from "../types";

export async function toResult<T>(run: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await run() };
  } catch (error) {
    unstable_rethrow(error);
    console.error("[roleplay]", error);
    return { ok: false, error: error instanceof Error ? error.message : "Something went wrong." };
  }
}
