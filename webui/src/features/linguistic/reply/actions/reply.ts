/** Server Actions for the Reply Helper. */
"use server";

import { z } from "zod";
import { UserFacingError } from "@/lib/action-result";
import { recordMistake, recordPractice } from "@/features/linguistic/memory/store";
import { engineAction, getEnginePair, runEngine } from "@/features/linguistic/shared/run";
import {
  cleanDraftCheck, DRAFT_INSTRUCTIONS, DRAFT_MAX, DraftCheckSchema, MESSAGE_MAX,
  REPLY_INSTRUCTIONS, ReplyFormSchema, ReplySchema, type ReplyForm,
} from "../lib/reply";

/** Memory is a bonus: a failed write must not lose the answer. */
const quietly = (task: Promise<unknown>) => task.catch((error) => console.error("[linguistic:reply]", error));

export async function explainMessageAction(input: ReplyForm) {
  return engineAction("reply", async () => {
    const form = ReplyFormSchema.safeParse(input);
    if (!form.success) throw new UserFacingError(form.error.issues[0].message);
    const pair = await getEnginePair();
    const data = await runEngine(pair, {
      instructions: REPLY_INSTRUCTIONS,
      sections: [
        { label: "Received message", value: form.data.message },
        { label: "The learner wants to say", value: form.data.intent },
      ],
      schema: ReplySchema,
      toolName: "explain_message",
      toolDescription: "Explain the message and draft replies.",
      temperature: 0.3,
    });
    await quietly(recordPractice({ activity: "reply", topic: "Understood a message" }));
    return { ...data, targetLanguage: pair.targetLanguage, nativeLanguage: pair.nativeLanguage };
  });
}

const DraftSchema = z.object({
  message: z.string().trim().min(1).max(MESSAGE_MAX),
  draft: z.string().trim().min(1, "Write your reply first").max(DRAFT_MAX, `Use ${DRAFT_MAX} characters or fewer`),
});

export async function checkDraftAction(input: z.input<typeof DraftSchema>) {
  return engineAction("reply", async () => {
    const form = DraftSchema.safeParse(input);
    if (!form.success) throw new UserFacingError(form.error.issues[0].message);
    const pair = await getEnginePair();
    const check = cleanDraftCheck(
      form.data.draft,
      await runEngine(pair, {
        instructions: DRAFT_INSTRUCTIONS,
        sections: [
          { label: "Received message", value: form.data.message },
          { label: "Learner's reply", value: form.data.draft },
        ],
        schema: DraftCheckSchema,
        toolName: "check_reply",
        toolDescription: "Check the learner's reply.",
        temperature: 0.2,
      }),
    );
    for (const fix of check.fixes.slice(0, 3)) {
      await quietly(recordMistake({ wrong: fix.wrong.slice(0, 500), right: fix.right.slice(0, 500), note: fix.note.slice(0, 500), activity: "reply" }));
    }
    await quietly(recordPractice({ activity: "reply", topic: "Wrote a reply" }));
    return { ...check, targetLanguage: pair.targetLanguage };
  });
}
