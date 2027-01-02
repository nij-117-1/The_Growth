/** Server Actions for Extempore. The owner always comes from validateIdentity(). */
"use server";

import { z } from "zod";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { logDone } from "@/features/practice/communication/log";
import { safeAction, UserFacingError, type ActionResult } from "@/lib/action-result";
import { extemporeRatingSchema, RATING_INSTRUCTIONS, RATING_ORDER, RATING_TOOL_DESCRIPTION, RATING_TOOL_NAME, type ExtemporeRating } from "./lib/rating";
import { TOPIC_INSTRUCTIONS, TOPIC_TOOL_DESCRIPTION, TOPIC_TOOL_NAME, topicSchema, type TopicSuggestion } from "./lib/topic";

/** Logs one finished take. Only the random take id reaches the server, never audio or text. */
export async function logExtemporeAction(takeId: string): Promise<void> {
  const { username } = await validateIdentity();
  const id = z.uuid().parse(takeId);
  await logDone(username, `practice:extempore:${id}`, { source: "practice", area: "people", proof: "session", label: "Extempore take" });
}

const topicRequest = z.object({ avoid: z.array(z.string().trim().max(200)).max(10) });

/** A new impromptu topic. `avoid` holds recent topics so the suggestion does not repeat them. */
export async function newTopicAction(avoid: string[]): Promise<ActionResult<TopicSuggestion>> {
  await validateIdentity();
  return safeAction(async () => {
    const request = topicRequest.parse({ avoid });
    const { client, modelName } = await getLlmForCurrentUser();
    const result = await runStructured({
      client,
      modelName,
      instructions: TOPIC_INSTRUCTIONS,
      sections: [{ label: "Topics already used (do not repeat)", value: request.avoid.join("\n") }],
      schema: topicSchema,
      toolName: TOPIC_TOOL_NAME,
      toolDescription: TOPIC_TOOL_DESCRIPTION,
      temperature: 0.9,
      maxTokens: 400,
    });
    if (!result.ok) throw new UserFacingError(result.error);
    return result.data;
  }, "A topic is not available right now. Try again, or write your own.");
}

const MAX_TRANSCRIPT_CHARS = 8000;

/** What the browser sends for one take. Self-ratings are never sent, so the AI rates on its own. */
const rateRequest = z.object({
  topic: z.string().trim().min(1).max(400),
  transcript: z.string().trim().min(1).max(MAX_TRANSCRIPT_CHARS),
  seconds: z.number().min(0).max(3600),
  targetSeconds: z.number().min(0).max(3600),
  pauses: z.array(z.number().min(0).max(3600)).max(500),
  fillers: z.array(z.string().max(40)).max(20),
});

export type RateTakeRequest = z.input<typeof rateRequest>;

/** One structured AI rating of one take. Failures come back as text, never thrown. */
export async function rateTakeAction(request: RateTakeRequest): Promise<ActionResult<ExtemporeRating>> {
  await validateIdentity();
  return safeAction(async () => {
    const input = rateRequest.parse(request);
    const longest = input.pauses.length ? Math.max(...input.pauses) : null;
    const { client, modelName } = await getLlmForCurrentUser();
    const result = await runStructured({
      client,
      modelName,
      instructions: RATING_INSTRUCTIONS,
      sections: [
        { label: "Topic the speaker had", value: input.topic },
        { label: "Transcript (typed or transcribed, may drop filler words)", value: input.transcript },
        { label: "Timing", value: `Spoke for ${Math.round(input.seconds)} seconds. Set for ${Math.round(input.targetSeconds)} seconds.` },
        {
          label: "Pauses (rough, measured from the audio)",
          value: input.pauses.length ? `${input.pauses.length} pause(s) of 2 seconds or more. Longest ${longest}s.` : "No pause of 2 seconds or more was measured.",
        },
        { label: "Filler words found in the transcript", value: input.fillers.length ? input.fillers.join(", ") : "None found in the transcript" },
      ],
      schema: extemporeRatingSchema,
      toolName: RATING_TOOL_NAME,
      toolDescription: RATING_TOOL_DESCRIPTION,
      orderRule: RATING_ORDER,
      temperature: 0.3,
      maxTokens: 1200,
    });
    if (!result.ok) throw new UserFacingError(result.error);
    return result.data;
  }, "The AI rating could not be made. Try again.");
}
