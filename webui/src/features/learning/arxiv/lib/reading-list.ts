// src/features/learning/arxiv/lib/reading-list.ts
/**
 * Pure rules for the "Continue reading" list: which saved paper chats belong to the active master
 * subject, and how they are summarised. No server imports, so it runs in plain Node tests.
 */
import type { MasterSubjectScope } from "@/features/master-subject/lib/scope";
import type { PaperChat } from "../types";

export interface ReadingItem {
  paper_id: string;
  paper_title: string;
  /** Questions asked so far (user turns). */
  questions: number;
  updatedAt: string;
  /** The latest question, cut short, so the person can recognise where they stopped. */
  lastQuestion: string;
}

const MAX_ITEMS = 8;
const MAX_QUESTION_CHARS = 120;

/**
 * Untagged chats belong to the oldest subject, as in `recordSubjectId`. With no subject active,
 * only untagged chats match.
 */
export function chatInScope(chat: Pick<PaperChat, "masterSubjectId">, scope: MasterSubjectScope): boolean {
  const owner = chat.masterSubjectId || scope.legacyId || null;
  return owner === scope.activeId;
}

export function toReadingList(chats: PaperChat[], scope: MasterSubjectScope): ReadingItem[] {
  return chats
    .filter((chat) => chatInScope(chat, scope))
    .map((chat) => {
      const questions = chat.messages.filter((message) => message.role === "user");
      return { chat, questions };
    })
    .filter(({ questions }) => questions.length > 0)
    .sort((a, b) => (a.chat.updatedAt < b.chat.updatedAt ? 1 : a.chat.updatedAt > b.chat.updatedAt ? -1 : 0))
    .slice(0, MAX_ITEMS)
    .map(({ chat, questions }) => {
      const last = questions[questions.length - 1]?.content ?? "";
      return {
        paper_id: chat.paper_id,
        paper_title: chat.paper_title,
        questions: questions.length,
        updatedAt: chat.updatedAt,
        lastQuestion: last.length > MAX_QUESTION_CHARS ? `${last.slice(0, MAX_QUESTION_CHARS - 1)}…` : last,
      };
    });
}
