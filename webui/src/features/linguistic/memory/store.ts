/** Per-user storage for learner memory. Server-only. */
import "server-only";
import { randomUUID } from "node:crypto";
import { getCurrentIdentity } from "@/features/ai/lib/llm";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import { getChosenLanguagePairForCurrentUser } from "@/features/linguistic/language-profiles/lib/profiles-store";
import { updateWordsForCurrentUser } from "@/features/linguistic/words/lib/words-store";
import { addWords } from "@/features/linguistic/words/lib/words";
import { logDone, shortHash } from "@/features/practice/communication/log";
import { dateKey } from "@/features/tools/tasks/lib/dates";
import { addMistake, addPractice, memoryFor, readMemory } from "./memory";
import { NewMistakeSchema, NewPracticeSchema, type LearnerMemory, type NewMistake, type NewPractice } from "./types";

const NAMESPACE = "linguistic-memory";

/** Memory for the chosen target language. */
export async function getMemoryForCurrentUser(): Promise<LearnerMemory> {
  const { username } = await getCurrentIdentity();
  const { targetLanguage } = await getChosenLanguagePairForCurrentUser();
  return memoryFor(readMemory(await readUserData<unknown>(username, NAMESPACE, null)), targetLanguage);
}

async function change(apply: (memory: LearnerMemory, language: string) => LearnerMemory): Promise<void> {
  const { username } = await getCurrentIdentity();
  const { targetLanguage } = await getChosenLanguagePairForCurrentUser();
  await updateUserData<unknown>(username, NAMESPACE, null, (raw) => apply(readMemory(raw), targetLanguage));
}

/** Their answers are throwaway values (a price, a phone number), not words worth reviewing. */
const NOT_WORDS = new Set(["numbers"]);

/** Remembers a mistake and puts the correct form into My Words, so it comes back for review. */
export async function recordMistake(input: NewMistake): Promise<void> {
  const item = NewMistakeSchema.parse(input);
  await change((memory, language) => addMistake(memory, language, item, new Date()));
  if (NOT_WORDS.has(item.activity)) return;
  const { targetLanguage } = await getChosenLanguagePairForCurrentUser();
  await updateWordsForCurrentUser((words) =>
    addWords(
      words,
      [{ language: targetLanguage, text: item.right, meaning: item.note || item.right, source: "mistake" }],
      new Date(),
      randomUUID,
    ),
  );
}

/** Fixed names for the activity log. The activity id comes from the client, so it is never shown as is. */
const PRACTICE_LABELS: Record<string, string> = {
  trainer: "Today's Session",
  situation: "Everyday places",
  reply: "Reply practice",
  snap: "Snap and Learn",
  politeness: "Politeness practice",
  overheard: "Overheard",
  patterns: "Sentence patterns",
  story: "Story Time",
  sounds: "Sounds and Script",
  numbers: "Numbers and Time",
};

export async function recordPractice(input: NewPractice): Promise<void> {
  const item = NewPracticeSchema.parse(input);
  await change((memory, language) => addPractice(memory, language, item, new Date()));
  const { username } = await getCurrentIdentity();
  await logDone(username, `linguistic:${item.activity}:${shortHash(item.topic)}:${dateKey(new Date())}`, {
    source: "linguistic",
    area: "language",
    proof: "session",
    label: PRACTICE_LABELS[item.activity] ?? "Language practice",
  });
}
