// src/features/linguistic/word-of-the-day/actions/generate.ts
/**
 * Server Action for the Word of the Day.
 *
 * "Of the day" means stable: the same settings on the same day return the same
 * word from the per-user store. Only a new day or changed settings call the model.
 */
"use server";

import { getLlmForCurrentUser, getCurrentIdentity } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import { getChosenLanguagePairForCurrentUser } from "@/features/linguistic/language-profiles/lib/profiles-store";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import { choiceText } from "@/lib/random-choice";
import { WotdFormSchema, type ActionResult, type WotdFormValues, type WotdResponse } from "../types";
import {
  WOTD_TOOL_DESCRIPTION,
  WOTD_TOOL_NAME,
  wotdInstructions,
  wotdOutputSchema,
} from "../lib/prompt";
import { localDateString } from "../lib/format";
import { userMessage } from "../lib/errors";
import {
  findTodaysWord,
  getPastWordsForCurrentUser,
  saveTodaysWord,
  settingsKey,
} from "../lib/daily-store";

const TEMPERATURE = 0.7;
const AVOID_LIMIT = 60;
/** The learner's date can differ from the server's by time zone, but never by more than this. */
const MAX_DATE_DRIFT_MS = 2 * 24 * 60 * 60 * 1000;

export async function wotdGenerateAction(input: WotdFormValues): Promise<ActionResult<WotdResponse>> {
  const check = WotdFormSchema.safeParse(input);
  if (!check.success) {
    return { ok: false, error: check.error.issues.map((i) => i.message).join(", ") };
  }
  try {
    // The languages come from the learner's saved pair, never from the browser.
    const pair = await getChosenLanguagePairForCurrentUser();
    const values = {
      ...check.data,
      target_language: pair.targetLanguage,
      native_language: pair.nativeLanguage,
    };
    // A far-off date would push real days out of the store, so fall back to the server's.
    const serverDay = localDateString(new Date());
    const sent = check.data.today;
    const today =
      sent && Math.abs(Date.parse(sent) - Date.parse(serverDay)) <= MAX_DATE_DRIFT_MS ? sent : serverDay;

    const identity = await getCurrentIdentity();
    const subjectId = (await getMasterSubjectScope(identity.username)).activeId;
    const key = subjectId ? `${settingsKey(values)}@${subjectId}` : settingsKey(values);

    let avoid: string[] = [];
    try {
      const saved = await findTodaysWord(today, key);
      if (saved) return { ok: true, data: saved };
      avoid = (await getPastWordsForCurrentUser())
        .filter((word) => word.target_language === values.target_language)
        .slice(0, AVOID_LIMIT)
        .map((word) => word.word);
    } catch (error) {
      // A damaged store must not block the feature; generate a fresh word instead.
      console.error("[word-of-the-day] Could not read saved words:", error);
    }

    const { client, modelName } = await getLlmForCurrentUser({ tier: "light" });
    const result = await runStructured({
      client,
      modelName,
      instructions: wotdInstructions,
      sections: [
        { label: "Date", value: today },
        { label: "Target language", value: values.target_language },
        { label: "Native language", value: values.native_language },
        {
          label: "Word style",
          value: choiceText(values.proficiency, "Random: choose a style that suits the theme."),
        },
        {
          label: "Thematic focus",
          value: choiceText(values.theme, "Random: choose a theme with a rich word behind it."),
        },
        { label: "Words already given", value: avoid.join(", ") },
        { label: "User custom instructions", value: values.custom_instructions },
      ],
      schema: wotdOutputSchema,
      toolName: WOTD_TOOL_NAME,
      toolDescription: WOTD_TOOL_DESCRIPTION,
      temperature: TEMPERATURE,
    });
    if (!result.ok) return { ok: false, error: result.error };

    const word: WotdResponse = {
      ...result.data,
      modern_usage_sentence: "",
      date: today,
      target_language: values.target_language,
      native_language: values.native_language,
      ...(subjectId ? { masterSubjectId: subjectId } : {}),
    };
    try {
      return { ok: true, data: await saveTodaysWord(today, key, word) };
    } catch (error) {
      // The word is still shown; it just will not be the same on a later click today.
      console.error("[word-of-the-day] Could not save today's word:", error);
      return { ok: true, data: word };
    }
  } catch (error) {
    return { ok: false, error: userMessage(error) };
  }
}
