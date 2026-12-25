/**
 * Pure: turns the items a learner missed in a saved set into question-bank cards.
 * A card already in the bank is made due again instead of being added twice.
 */
import type { MemoryQuestion } from "../../memory-questions/types";
import type { MemorySet } from "../types";

const LABEL_LENGTH = 80;
const QUESTION_LENGTH = 1000;
const ANSWER_LENGTH = 2000;

export interface MissedItem {
  /** Stays the same when the set title or the question wording is edited. */
  sourceKey: string;
  label: string;
  question: string;
  answer: string;
}

const clean = (text: string) => text.replace(/\s+/g, " ").trim();
const clip = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

/** The ticked hooks as cards. Unknown indexes are ignored; hooks with the same concept share one card. */
export function missedItemsOf(set: Pick<MemorySet, "id" | "title" | "memory_hooks">, indexes: readonly number[]): MissedItem[] {
  const items = new Map<string, MissedItem>();
  for (const index of new Set(indexes)) {
    const hook = set.memory_hooks[index];
    if (!hook) continue;
    const concept = clean(hook.concept);
    const answer = hook.hook.trim();
    if (!concept || !answer) continue;
    const sourceKey = `set:${set.id}:${concept.toLowerCase()}`;
    const earlier = items.get(sourceKey);
    items.set(sourceKey, {
      sourceKey,
      label: clip(clean(set.title), LABEL_LENGTH),
      question: clip(`From “${clean(set.title)}”, recall: ${concept}`, QUESTION_LENGTH),
      answer: clip(earlier ? `${earlier.answer}\n\n${answer}` : answer, ANSWER_LENGTH),
    });
  }
  return [...items.values()];
}

export interface MissedContext {
  owner: string;
  masterSubjectId: string | null;
  now: string;
  newId: () => string;
}

/**
 * `existing` holds only this owner's cards in the current subject. `added` are new cards;
 * `reset` are existing ones, back in box 0 and due now with their history kept.
 */
export function planMissed(
  existing: readonly MemoryQuestion[],
  items: readonly MissedItem[],
  context: MissedContext,
): { added: MemoryQuestion[]; reset: MemoryQuestion[] } {
  const added: MemoryQuestion[] = [];
  const reset: MemoryQuestion[] = [];
  const { owner, masterSubjectId, now } = context;
  for (const item of items) {
    const found =
      existing.find((q) => q.sourceKey === item.sourceKey) ??
      existing.find((q) => q.label === item.label && clean(q.question).toLowerCase() === item.question.toLowerCase());
    if (found) {
      reset.push({ ...found, box: 0, dueAt: now, updatedAt: now });
    } else {
      added.push({
        id: context.newId(),
        owner,
        masterSubjectId,
        ...item,
        box: 0,
        dueAt: now,
        timesAsked: 0,
        timesCorrect: 0,
        lastAskedAt: null,
        createdAt: now,
        updatedAt: now,
      });
    }
  }
  return { added, reset };
}

/** What the learner is told after the cards are saved. */
export function missedMessage(added: number, reset: number): string {
  const count = (n: number) => `${n} ${n === 1 ? "item" : "items"}`;
  const parts = [
    ...(added ? [`added ${count(added)} to your question bank`] : []),
    ...(reset ? [`made ${count(reset)} already there due again`] : []),
  ];
  if (parts.length === 0) return "No missed items could be added.";
  const text = parts.join(" and ");
  return `${text[0].toUpperCase()}${text.slice(1)}.`;
}
