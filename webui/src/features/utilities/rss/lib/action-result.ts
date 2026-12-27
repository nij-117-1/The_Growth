/**
 * Runs a Server Action body and returns failures as values.
 */
import type { RssActionResult } from "../types";
import { FeedError } from "./safe-get";

export async function toResult<T>(work: () => Promise<T>): Promise<RssActionResult<T>> {
  try {
    return { ok: true, data: await work() };
  } catch (error) {
    if (error instanceof FeedError) return { ok: false, error: error.message };
    console.error("[RSS] Action failed:", error);
    return { ok: false, error: "Something went wrong on the server. Please try again." };
  }
}
