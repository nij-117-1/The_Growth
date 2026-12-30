// src/features/learning/arxiv/actions/arxiv.ts
/**
 * Server Actions for the arXiv tool: suggest papers, view one paper, and chat about it.
 * The signed-in user comes from the session. Chats are saved per user.
 */
"use server";

import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { unstable_rethrow } from "next/navigation";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import { safeParse } from "@/lib/validate";
import { parseArxivId } from "../lib/arxiv-id";
import { buildArxivQuery } from "../lib/atom";
import { fetchPaper, getPaperText, searchPapers } from "../lib/arxiv-client";
import { appendTurn, clearChat, listChats, loadChat } from "../lib/chat-store";
import { pickContext, splitIntoChunks } from "../lib/sections";
import { answerFromPaper, CONTEXT_BUDGET_CHARS } from "../lib/paper-chat";
import { rankPapers } from "../lib/rank";
import { toReadingList, type ReadingItem } from "../lib/reading-list";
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

/** Errors come back as values: production replaces thrown Server Action messages with a generic one. */
export type ArxivResult<T> = { ok: true; data: T } | { ok: false; error: string };

async function attempt<T>(task: () => Promise<T>): Promise<ArxivResult<T>> {
  try {
    return { ok: true, data: await task() };
  } catch (error) {
    unstable_rethrow(error);
    return { ok: false, error: error instanceof Error ? error.message : "Something went wrong. Please try again." };
  }
}

function resolveId(paper: string): string {
  const id = parseArxivId(paper);
  if (!id) throw new Error("That is not an arXiv id or arxiv.org link. Example: 1706.03762");
  return id;
}

/** Finds candidate papers for the interest, then has the model rank them. Unranked list when the AI step fails. */
export async function suggestPapersAction(input: SuggestFormValues): Promise<ArxivResult<SuggestResponse>> {
  await validateIdentity();
  return attempt(() => suggest(input));
}

async function suggest(input: SuggestFormValues): Promise<SuggestResponse> {
  const form = safeParse(SuggestFormSchema, input, "Invalid request");
  const query = buildArxivQuery(form.interest);
  const generated_at = new Date().toISOString();
  if (!query) {
    throw new Error("Use a few specific words, such as “retrieval augmented generation”.");
  }

  let queryUsed = query;
  let candidates = await searchPapers(query, form.sort, CANDIDATE_LIMIT);
  let widened: string | undefined;
  if (candidates.length === 0 && query.includes(" AND ")) {
    queryUsed = query.replaceAll(" AND ", " OR ");
    candidates = await searchPapers(queryUsed, form.sort, CANDIDATE_LIMIT);
    widened = "No paper matched all your words, so these match any of them.";
  }
  const base = { interest: form.interest, query_used: queryUsed, generated_at };
  if (candidates.length === 0) {
    return { ...base, papers: [], note: "No papers matched. Try fewer or broader words." };
  }

  const ranked = await rankPapers(form.interest, candidates);
  if (!ranked.ok) {
    return {
      ...base,
      papers: candidates.map((paper) => ({ ...paper, why_read: "" })),
      note: [widened, `The AI ranking could not be made, so the papers are shown in arXiv's order. (${ranked.error})`].filter(Boolean).join(" "),
    };
  }
  if (ranked.picks.length === 0) {
    return {
      ...base,
      papers: candidates.map((paper) => ({ ...paper, why_read: "" })),
      note: [widened, "The AI ranking did not pick any papers, so all matches are shown."].filter(Boolean).join(" "),
    };
  }
  return {
    ...base,
    papers: ranked.picks.map((pick) => ({ ...pick.paper, why_read: pick.why_read })),
    note: widened,
  };
}

/** The papers this user has asked questions about, in the active master subject, newest first. */
export async function listReadingAction(): Promise<ArxivResult<ReadingItem[]>> {
  const identity = await validateIdentity();
  return attempt(async () =>
    toReadingList(await listChats(identity.username), await getMasterSubjectScope(identity.username)),
  );
}

export interface LoadedPaper {
  paper: Awaited<ReturnType<typeof fetchPaper>>;
  /** "missing": arXiv has no HTML text. "failed": the text could not be fetched right now. */
  text_status: "available" | "missing" | "failed";
  chat: PaperChat | null;
}

/** Loads one paper by id or link, with the AI-free metadata. Text availability is reported, not forced. */
export async function getPaperAction(input: unknown): Promise<ArxivResult<LoadedPaper>> {
  const identity = await validateIdentity();
  return attempt<LoadedPaper>(async () => {
    const { paper: ref } = safeParse(PaperRefInputSchema, input, "Invalid paper request");
    const id = resolveId(ref);

    const paper = await fetchPaper(id);
    if (!paper) return { paper: null, text_status: "missing", chat: null };

    // A failed text download must not hide the paper itself.
    const text_status = await getPaperText(id).then(
      (text) => (text === null ? ("missing" as const) : ("available" as const)),
      () => "failed" as const,
    );
    const chat = await loadChat(identity.username, id, await getMasterSubjectScope(identity.username));
    return { paper, text_status, chat };
  });
}

/** Asks one question about a paper and saves the turn to the user's chat. */
export async function askPaperAction(paperRef: string, input: unknown): Promise<ArxivResult<PaperChat>> {
  const identity = await validateIdentity();
  return attempt(async () => {
    const { question } = safeParse(QuestionSchema, input, "Invalid question");
    const id = resolveId(paperRef);

    const paper = await fetchPaper(id);
    if (!paper) throw new Error("arXiv does not have a paper with that id.");

    const text = await getPaperText(id);
    if (!text) {
      throw new Error("The full text of this paper is not available for chat. Read it on arXiv instead.");
    }

    // Read once, so the turn is saved under the subject it was asked in.
    const scope = await getMasterSubjectScope(identity.username);
    const existing = await loadChat(identity.username, id, scope);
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
    ], scope);
  });
}

export async function clearPaperChatAction(paperRef: string): Promise<ArxivResult<null>> {
  const identity = await validateIdentity();
  return attempt(async () => {
    await clearChat(identity.username, resolveId(paperRef), await getMasterSubjectScope(identity.username));
    return null;
  });
}
