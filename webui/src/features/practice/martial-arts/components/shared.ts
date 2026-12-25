/** Small shared pieces for the Boxing Coach screen. */
import type { MartialArtsResult } from "../types";

export const REST_MESSAGE =
  "Do not train with sharp pain. Rest today, and see a doctor or physiotherapist if it is severe, came from a knock or fall, or does not settle.";

export const errorClass = "rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive";

export const linkButtonClass =
  "inline-flex min-h-11 items-center rounded-lg border border-border px-3 text-sm font-medium transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none motion-reduce:transition-none sm:min-h-9";

export const choiceClass =
  "flex min-h-11 cursor-pointer items-center justify-center rounded-lg border border-input px-3 text-sm font-medium capitalize has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring/50 has-disabled:cursor-not-allowed has-disabled:opacity-50 sm:min-h-9";

/** A dropped connection rejects the action call; turn that into the same error shape. */
export async function callCoach(run: () => Promise<MartialArtsResult>): Promise<MartialArtsResult> {
  try {
    return await run();
  } catch {
    return { ok: false, error: "Could not reach the server. Check your connection and try again." };
  }
}
