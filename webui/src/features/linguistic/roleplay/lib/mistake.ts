/** When a roleplay correction is worth remembering. Pure. */
import { isExactAnswer } from "../../language-tester/lib/text";
import type { NewMistake } from "../../memory/types";

/** Null unless there is a corrected sentence that really differs from what the learner wrote. */
export function mistakeFrom(message: string, corrected: string, note: string): NewMistake | null {
  const right = corrected.trim();
  if (!right || right.length > 500 || isExactAnswer(message, right)) return null;
  return { wrong: message.trim().slice(0, 500), right, note: note.trim().slice(0, 500), activity: "roleplay" };
}
