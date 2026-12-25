/** Server Actions for learner memory, for client components. */
"use server";

import { engineAction } from "../shared/run";
import { recordMistake, recordPractice } from "./store";
import type { NewMistake, NewPractice } from "./types";

export async function recordMistakeAction(input: NewMistake) {
  return engineAction("memory", async () => {
    await recordMistake(input);
    return true;
  });
}

export async function recordPracticeAction(input: NewPractice) {
  return engineAction("memory", async () => {
    await recordPractice(input);
    return true;
  });
}
