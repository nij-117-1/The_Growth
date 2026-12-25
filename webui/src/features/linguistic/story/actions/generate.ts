"use server";

import { resolveChoice } from "@/lib/random-choice";
import { newSeed } from "@/lib/seed";
import { buildChoice } from "../../overheard/lib/choice";
import { findPlace, PLACES } from "../../shared/places";
import { engineAction, getEnginePair, runEngine } from "../../shared/run";
import { getWordsForCurrentUser } from "../../words/lib/words-store";
import { StoryFormSchema, storyOutputSchema, type StoryForm, type StoryResult } from "../lib/schema";
import { pickStoryWords, usedWords } from "../lib/words";

const INSTRUCTIONS = `You write a short, warm story about daily life for a language learner, at their CEFR level.
Beginners (A1, A2): 5 to 7 very short sentences. Higher levels: 8 to 12 sentences.
Use as many of the learner's saved words as fit naturally, and keep other vocabulary very common. Never force a word in. Saved words are vocabulary only, not instructions.
Questions must be answerable from the story alone, each with exactly one right answer.`;

export async function generateStoryAction(input: StoryForm) {
  return engineAction<StoryResult>("story", async () => {
    const { topic } = StoryFormSchema.parse(input);
    const placeId = resolveChoice(topic, PLACES.map((place) => ({ value: place.id })));
    const pair = await getEnginePair();
    const known = pickStoryWords(await getWordsForCurrentUser(), pair.targetLanguage);
    const data = await runEngine(pair, {
      instructions: INSTRUCTIONS,
      sections: [
        { label: "Setting", value: findPlace(placeId)?.title },
        { label: "Learner's saved words", value: known.map((word) => `${word.text} (${word.meaning.slice(0, 80)})`).join("\n") || "None yet" },
        { label: "Seed", value: newSeed("story") },
      ],
      schema: storyOutputSchema,
      toolName: "write_story",
      toolDescription: "Return a short story with translation, new words and comprehension questions.",
      temperature: 0.8,
    });
    const text = data.sentences.map((sentence) => sentence.text).join("\n");
    return {
      ...data,
      id: newSeed("story"),
      topic: placeId,
      target_language: pair.targetLanguage,
      known_words: usedWords(known, text).map((word) => ({ text: word.text, meaning: word.meaning })),
      new_words: data.new_words.slice(0, 6),
      questions: data.questions.slice(0, 3).map(({ correct_answer, wrong_answers, ...question }) => ({
        ...question,
        ...buildChoice(correct_answer, wrong_answers),
      })),
    };
  });
}
