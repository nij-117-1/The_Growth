/** Form, model output and result shapes for Story Time. */
import { z } from "zod";
import { PLACES } from "../../shared/places";

export const ANY_TOPIC = "random";

export const StoryFormSchema = z.object({
  topic: z.enum([ANY_TOPIC, ...PLACES.map((place) => place.id)]),
});
export type StoryForm = z.infer<typeof StoryFormSchema>;

const reading = z.string().describe("Romanized reading. Empty string for Latin scripts.");
const sentence = z.object({
  text: z.string().min(1).describe("One sentence in the target language's usual script."),
  reading,
  translation: z.string().describe("The sentence in the native language."),
});
const newWord = z.object({
  text: z.string().min(1).describe("A word from the story, target language, dictionary form."),
  reading,
  meaning: z.string().min(1).describe("Meaning in the native language."),
});

export const storyOutputSchema = z.object({
  title: z.string().describe("Title in the target language."),
  title_translation: z.string(),
  sentences: z.array(sentence).min(3),
  new_words: z.array(newWord).describe("Up to 6 useful words in the story that are not in the learner's list."),
  questions: z
    .array(
      z.object({
        question: z.string().describe("Comprehension question in the native language."),
        correct_answer: z.string().describe("Native language."),
        wrong_answers: z.array(z.string()).min(1).describe("Two wrong answers, native language."),
        key_phrase: z.string().min(1).describe("The target-language phrase from the story that gives the answer."),
        key_phrase_meaning: z.string().describe("Native language."),
      }),
    )
    .min(2)
    .describe("Two or three questions."),
});

export const StoryResultSchema = z.object({
  id: z.string(),
  topic: z.string(),
  target_language: z.string(),
  title: z.string(),
  title_translation: z.string(),
  sentences: z.array(sentence).min(1),
  new_words: z.array(newWord),
  known_words: z.array(z.object({ text: z.string(), meaning: z.string() })),
  questions: z.array(
    z.object({
      question: z.string(),
      options: z.array(z.string()).min(2),
      answer: z.string(),
      key_phrase: z.string(),
      key_phrase_meaning: z.string(),
    }),
  ),
});
export type StoryResult = z.infer<typeof StoryResultSchema>;
