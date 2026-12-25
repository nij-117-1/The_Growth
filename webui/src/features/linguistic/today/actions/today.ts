/** Server Actions for Today's Session: the lesson for a place and the short scene. */
"use server";

import { z } from "zod";
import { engineAction, getEnginePair, runEngine } from "../../shared/run";
import { cachedContent } from "../../shared/cache";
import { findPlace, type Place } from "../../shared/places";
import { getMemoryForCurrentUser, recordMistake } from "../../memory/store";
import { LessonSchema, OpeningSchema, ReplySchema } from "../lib/schemas";
import { isMistake, SCENE_TURNS } from "../lib/session";

function placeFor(id: unknown): Place {
  const place = findPlace(String(id));
  if (!place) throw new Error("That place is not available. Start a new session.");
  return place;
}

const placeSection = (place: Place) => ({ label: "Place", value: `${place.title}: ${place.canDo}` });

export async function todayLessonAction(placeId: string) {
  return engineAction("today", async () => {
    const place = placeFor(placeId);
    const pair = await getEnginePair();
    return cachedContent(
      "linguistic-today",
      [pair.targetLanguage, pair.nativeLanguage, pair.level, pair.goal, place.id],
      LessonSchema,
      async () => {
        const { mistakes } = await getMemoryForCurrentUser();
        return runEngine(pair, {
          instructions:
            "Teach 3 to 5 phrases the learner needs in this place, at their level. Include one likely thing they will hear. Where it fits, use a phrase that practises one of their recent mistakes.",
          sections: [
            placeSection(place),
            { label: "Recent mistakes", value: mistakes.slice(0, 5).map((item) => item.right).join("\n") },
          ],
          schema: LessonSchema,
          toolName: "teach_phrases",
          toolDescription: "Teach a few phrases for one place.",
        });
      },
    );
  });
}

const phrasesSchema = z.array(z.string().max(500)).max(5);

export async function todayOpeningAction(placeId: string, phrases: string[]) {
  return engineAction("today", async () => {
    const place = placeFor(placeId);
    const known = phrasesSchema.parse(phrases);
    return runEngine(await getEnginePair(), {
      instructions: `Start a very short role-play in this place. The learner will answer ${SCENE_TURNS} times. You are the other person. Open with one simple line at the learner's level that invites an answer.`,
      sections: [placeSection(place), { label: "Phrases just learned", value: known.join("\n") }],
      schema: OpeningSchema,
      toolName: "open_scene",
      toolDescription: "Set the scene and say the first line.",
    });
  });
}

const replyInput = z.object({
  placeId: z.string().max(40),
  setting: z.string().max(1000),
  /** Character lines and learner messages so far, oldest first. */
  transcript: z.array(z.string().max(1000)).max(SCENE_TURNS * 2),
  message: z.string().trim().min(1, "Write your answer first.").max(300),
});

export async function todayReplyAction(input: z.input<typeof replyInput>) {
  return engineAction("today", async () => {
    const parsed = replyInput.safeParse(input);
    if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? "Check your answer.");
    const { placeId, setting, transcript, message } = parsed.data;
    const place = placeFor(placeId);
    const last = transcript.filter((_, index) => index % 2 === 1).length === SCENE_TURNS - 1;
    const reply = await runEngine(await getEnginePair(), {
      instructions: `You are the other person in a short role-play. First assess the learner's latest message kindly and correct it. Accept romanized typing and give the correction in the proper script. Then reply in character with one simple line. ${
        last ? "This is the last turn: close the conversation warmly and ask nothing." : "End with something the learner can answer."
      }`,
      sections: [
        placeSection(place),
        { label: "Setting", value: setting },
        { label: "Conversation so far", value: transcript.join("\n") },
        { label: "Learner's latest message", value: message },
      ],
      schema: ReplySchema,
      toolName: "answer_in_scene",
      toolDescription: "Assess the learner's message and reply in character.",
    });
    const is_correct = !isMistake(message, reply.correction, reply.is_correct);
    if (!is_correct) {
      // The turn is still shown if saving the mistake fails.
      await recordMistake({
        wrong: message,
        right: reply.correction.slice(0, 500),
        note: reply.assessment.slice(0, 500),
        activity: "trainer",
      }).catch((error) => console.error("[linguistic:today] Could not save the mistake:", error));
    }
    return { ...reply, is_correct };
  });
}
