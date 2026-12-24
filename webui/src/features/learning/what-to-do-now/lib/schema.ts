// src/features/learning/what-to-do-now/lib/schema.ts
/**
 * Instructions, output schema, and key order for What To Do Now. Server-only use: imported by
 * actions.ts, never by a client component.
 */
import { z } from "zod";
import type { OrderRule } from "@/features/ai/lib/structured";

export const whatToDoNowInstructions = `You are a practical productivity coach. Using the user's goals, the current date and time, their current situation, and any extra information, decide what they should do RIGHT NOW.

Rules:
- Prioritise goals with the nearest deadlines and the highest impact.
- Respect the time of day and the weekday (for example, avoid heavy deep work late at night or when the user is tired).
- Fit the actions into the time realistically available; keep each action small enough to start immediately.
- Give 1 to 3 actions in doNow, in order.
- Use avoid for things that would waste time or work against the goals right now.
- Name the checkpoint at which the user should reassess.
- Start each action with a verb and make it concrete enough to begin without further planning. The first should be startable within two minutes.
- Keep the total minutes within the time the user says they have.
- Never repeat anything listed under Already done; choose what comes after it.
- Use plain text only: no Markdown. Do not invent deadlines or facts the user did not give.

Be concise and encouraging.

Inputs:
- Goals: the user's goals, one per line. May include deadlines or priorities.
- Current date and time: the current local date, time, and weekday, e.g. '2026-11-09 14:30 (Monday)'.
- Current situation: what the user is doing now, how they feel, what they have done so far, and what time or energy they have.
- Already done: actions from the previous plan that the user has finished. 'None' if empty.
- Additional info: any extra constraints or context, such as commitments, location, or resources. 'None' if empty.`;

// timeContext, avoid, and nextCheckpoint are declared before doNow, so every reasoning key is
// written before the first minutes value.
export const whatToDoNowSchema = z.object({
  timeContext: z
    .string()
    .describe("One sentence on how much usable time or energy is left, given the date, time, and situation."),
  avoid: z
    .array(z.string().describe("Something the user should avoid or postpone right now.")),
  nextCheckpoint: z
    .string()
    .describe("When and what to reassess next, e.g. 'At 18:00, check progress on the report.'"),
  doNow: z
    .array(
      z.object({
        action: z.string().describe("A specific action the user can start right now."),
        goal: z.string().describe("The goal this action advances."),
        reason: z.string().describe("Why this action is the best choice right now, in one sentence."),
        minutes: z.number().describe("Suggested minutes for this action."),
      }),
    )
    .describe("The next actions to take now, in priority order (1 to 3 items)."),
});

export const whatToDoNowOrder: OrderRule = {
  reasoning: ["timeContext", "avoid", "nextCheckpoint", "action", "goal", "reason"],
  numeric: ["minutes"],
};
