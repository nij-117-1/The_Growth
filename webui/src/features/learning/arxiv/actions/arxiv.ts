// src/features/learning/arxiv/actions/arxiv.ts
/**
 * Server Actions for the arXiv tool: suggest papers, view one paper, and chat about it.
 * The signed-in user comes from the session. Chats are saved per user.
 */
"use server";

import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { safeParse } from "@/lib/validate";
import { parseArxivId } from "../lib/arxiv-id";
import { buildArxivQuery } from "../lib/atom";
import { fetchPaper, getPaperText, searchPapers } from "../lib/arxiv-client";
import { appendTurn, clearChat, loadChat } from "../lib/chat-store";
import { pickContext, splitIntoChunks } from "../lib/sections";
import { answerFromPaper, CONTEXT_BUDGET_CHARS } from "../lib/paper-chat";
import { rankPapers } from "../lib/rank";
import {
  PaperRefInputSchema,
  QuestionSchema,
  SuggestFormSchema,
  type ChatMessage,
  type PaperChat,
  type SuggestFormValues,
  type SuggestResponse,
} from "../types";

const CANDIDATE_LIMIT = 10;


function resolveId(paper: string): string {
  const id = parseArxivId(paper);
  if (!id) throw new Error("That is not an arXiv id or arxiv.org link. Example: 1706.03762");
  return id;
}

/** Finds candidate papers for the interest, then has the model rank them. Unranked list when the AI step fails. */
export async function suggestPapersAction(input: SuggestFormValues): Promise<SuggestResponse> {
  await validateIdentity();
  const form = safeParse(SuggestFormSchema, input, "Invalid request");
  const query = buildArxivQuery(form.interest);
  const generated_at = new Date().toISOString();
  if (!query) {
    throw new Error("Use a few specific words, such as “retrieval augmented generation”.");
  }

  const candidates = await searchPapers(query, form.sort, CANDIDATE_LIMIT);
  const base = { interest: form.interest, query_used: query, generated_at };
  if (candidates.length === 0) {
    return { ...base, papers: [], note: "No papers matched. Try fewer or broader words." };
  }

  const ranked = await rankPapers(form.interest, candidates);
  if (!ranked.ok) {
    return {
      ...base,
      papers: candidates.map((paper) => ({ ...paper, why_read: "" })),
      note: `The AI ranking could not be made, so the papers are shown in arXiv's order. (${ranked.error})`,
    };
  }
  if (ranked.picks.length === 0) {
    return {
      ...base,
      papers: candidates.map((paper) => ({ ...paper, why_read: "" })),
      note: "The AI ranking did not pick any papers, so all matches are shown.",
    };
  }
  return {
    ...base,
    papers: ranked.picks.map((pick) => ({ ...pick.paper, why_read: pick.why_read })),
  };
}

/** Loads one paper by id or link, with the AI-free metadata. Text availability is reported, not forced. */
export async function getPaperAction(input: unknown): Promise<{
  paper: Awaited<ReturnType<typeof fetchPaper>>;
  text_available: boolean;
  chat: PaperChat | null;
}> {
  const identity = await validateIdentity();
  const { paper: ref } = safeParse(PaperRefInputSchema, input, "Invalid paper request");
  const id = resolveId(ref);

  const paper = await fetchPaper(id);
  if (!paper) return { paper: null, text_available: false, chat: null };

  const text = await getPaperText(id);
  const chat = await loadChat(identity.username, id);
  return { paper, text_available: text !== null, chat };
}

/** Asks one question about a paper and saves the turn to the user's chat. */
export async function askPaperAction(paperRef: string, input: unknown): Promise<PaperChat> {
  const identity = await validateIdentity();
  const { question } = safeParse(QuestionSchema, input, "Invalid question");
  const id = resolveId(paperRef);

  const paper = await fetchPaper(id);
  if (!paper) throw new Error("arXiv does not have a paper with that id.");

  const text = await getPaperText(id);
  if (!text) {
    throw new Error("The full text of this paper is not available for chat. Read it on arXiv instead.");
  }

  const existing = await loadChat(identity.username, id);
  const chunks = splitIntoChunks(text);
  const picked = pickContext(chunks, question, CONTEXT_BUDGET_CHARS);
  const note =
    picked.omitted > 0
      ? `The paper has ${picked.total} sections. ${picked.omitted} were left out to fit, so the answer may miss parts of it.`
      : undefined;

  const history: ChatMessage[] = existing?.messages ?? [];
  const result = await answerFromPaper({
    title: paper.title,
    question,
    excerpts: picked.text,
    history,
    note,
  });
  if (!result.ok) throw new Error(result.error);

  return appendTurn(identity.username, id, paper.title, [
    { role: "user", content: question },
    { role: "assistant", content: result.answer },
  ]);
}

export async function clearPaperChatAction(paperRef: string): Promise<void> {
  const identity = await validateIdentity();
  await clearChat(identity.username, resolveId(paperRef));
}

