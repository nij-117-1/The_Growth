/** Pure helpers for Real Situations. */
import { savedSchema, type SavedFeedback, type TalkMessage } from "../types";

const oneLine = (text: string) => text.replace(/\s+/g, " ").trim();

/** One line per message, so a message cannot pose as another speaker's line. */
export function transcript(opening: string, messages: readonly TalkMessage[]): string {
  const all: TalkMessage[] = opening ? [{ from: "them", text: opening }, ...messages] : [...messages];
  return all.map((m) => `${m.from === "you" ? "Learner" : "Other person"}: ${oneLine(m.text)}`).join("\n");
}

/** Drops stored records that do not parse. */
export function normalizeSaved(stored: unknown): SavedFeedback[] {
  return (Array.isArray(stored) ? stored : []).flatMap((item) => {
    const parsed = savedSchema.safeParse(item);
    return parsed.success ? [parsed.data] : [];
  });
}

/**
 * Feedback to list for the active path: its own, plus any with no path or a deleted path,
 * so nothing stored becomes impossible to see and delete.
 */
export function visibleFor(list: SavedFeedback[], activeId: string | null, pathIds: readonly string[]): SavedFeedback[] {
  return list.filter((item) => activeId === null || item.pathId === activeId || !pathIds.includes(item.pathId));
}
