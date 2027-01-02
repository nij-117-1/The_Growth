/**
 * What a conversation has made besides text: cards, diagrams and canvas changes, read from its
 * tool calls, and the quiz answers kept on its thread. Pure and client-safe.
 */
import { getToolName, isToolUIPart, type UIMessage } from "ai";
import { CARD_INFO, readCard, type Card } from "./cards";
import { readCustomCard, type CustomCard } from "./custom-cards";
import { readDiagram, type Diagram } from "./diagram";

export type WorkspaceItem =
  | { id: string; kind: "card"; card: Card }
  | { id: string; kind: "custom"; card: CustomCard }
  | { id: string; kind: "diagram"; diagram: Diagram };

type Part = UIMessage["parts"][number];

/** The card or diagram of one message part, once its input is complete. */
export function readItem(part: Part): WorkspaceItem | null {
  if (!isToolUIPart(part) || part.state === "input-streaming") return null;
  const id = part.toolCallId;
  const custom = readCustomCard(part);
  if (custom) return { id, kind: "custom", card: custom };
  const diagram = readDiagram(getToolName(part), part.input);
  if (diagram) return { id, kind: "diagram", diagram };
  const card = readCard(getToolName(part), part.input);
  return card ? { id, kind: "card", card } : null;
}

/** Oldest first. */
export const readItems = (messages: UIMessage[]) => messages.flatMap((message) => message.parts.flatMap((part) => readItem(part) ?? []));

export function itemName(item: WorkspaceItem): { label: string; title: string } {
  if (item.kind === "diagram") return { label: "Diagram", title: item.diagram.title };
  if (item.kind === "custom") return { label: item.card.kind, title: item.card.title };
  const { label } = CARD_INFO[item.card.name];
  const { data } = item.card;
  return { label, title: "platform" in data ? `${data.platform} posts` : (data.title ?? label) };
}

/** A finished, successful change to the canvas by the agent, with its first heading when known. */
export function canvasChange(part: Part): { title: string } | null {
  if (!isToolUIPart(part) || part.state !== "output-available") return null;
  const name = getToolName(part);
  if (name !== "canvas_write" && name !== "canvas_edit") return null;
  if (typeof (part.output as { version?: unknown } | null)?.version !== "number") return null;
  const content = (part.input as { content?: unknown } | null)?.content;
  const heading = typeof content === "string" ? /^#{1,6}\s+(.+)$/m.exec(content)?.[1] : undefined;
  return { title: heading?.trim() || "Updated" };
}

export const QUIZ_ANSWERS_KEY = "quizAnswers";
const MAX_ANSWERED_QUIZZES = 100;

/** Chosen option per question number, per quiz. */
export type QuizAnswers = Record<string, Record<number, number>>;

/** A quiz is known by its call and its questions, because some models repeat call ids. */
export function quizKey(callId: string, questions: { question: string }[]): string {
  let hash = 5381;
  for (const char of questions.map((q) => q.question).join("\n")) hash = (hash * 33 + char.charCodeAt(0)) >>> 0;
  return `${callId.slice(0, 120)}:${hash.toString(36)}`;
}

const within = (value: unknown, below: number): value is number => Number.isInteger(value) && (value as number) >= 0 && (value as number) < below;

export function validAnswer(key: unknown, question: unknown, choice: unknown): boolean {
  return typeof key === "string" && /^[\w.:-]{1,140}$/.test(key) && within(question, 8) && within(choice, 6);
}

export function readQuizAnswers(metadata: Record<string, unknown> | null | undefined): QuizAnswers {
  const value = metadata?.[QUIZ_ANSWERS_KEY];
  return value && typeof value === "object" ? (value as QuizAnswers) : {};
}

/** The first answer to a question stays, as the card shows the right one after it. The oldest quizzes are dropped. */
export function withAnswer(answers: QuizAnswers, key: string, question: number, choice: number): QuizAnswers {
  const next = { ...answers, [key]: { [question]: choice, ...answers[key] } };
  return Object.fromEntries(Object.entries(next).slice(-MAX_ANSWERED_QUIZZES));
}

/** Saved answers plus any still being saved. */
export function mergeAnswers(saved: QuizAnswers, local: QuizAnswers): QuizAnswers {
  const merged = { ...local };
  for (const [key, answers] of Object.entries(saved)) merged[key] = { ...local[key], ...answers };
  return merged;
}
