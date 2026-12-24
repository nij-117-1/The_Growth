/**
 * Marks a model call as running, so the session picker does not switch away and lose its result.
 */
import { trackSessionWork } from "@/features/sessions/components/tool-sessions";

export function tracked<TInput, TResult>(run: (input: TInput) => Promise<TResult>) {
  return async (input: TInput): Promise<TResult> => {
    const done = trackSessionWork("practice.joke-coach");
    try {
      return await run(input);
    } finally {
      done();
    }
  };
}
