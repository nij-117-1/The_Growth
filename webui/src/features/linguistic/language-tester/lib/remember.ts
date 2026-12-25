/** Sends mistakes to learner memory from a quiz. A failed save never interrupts the quiz. */
import { recordMistakeAction } from "../../memory/actions";
import type { NewMistake } from "../../memory/types";

export async function remember(items: readonly (NewMistake | null)[]): Promise<void> {
  for (const item of items) {
    if (!item) continue;
    try {
      await recordMistakeAction(item);
    } catch (error) {
      console.error("[language-tester] could not save a mistake", error);
    }
  }
}
