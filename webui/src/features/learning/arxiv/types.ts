// src/features/learning/arxiv/types.ts
/**
 * Zod schemas and types for the arXiv tool: paper suggestions, a single paper,
 * and the saved chat about one paper.
 */
import { z } from "zod";

export const SORT_OPTIONS = [
  { value: "relevance", label: "Most relevant", hint: "Best match for your interest" },
  { value: "date", label: "Newest first", hint: "Recently submitted papers" },
] as const;
export const SortSchema = z.enum(["relevance", "date"]);
export type PaperSort = z.infer<typeof SortSchema>;

export const SuggestFormSchema = z.object({
  interest: z.string().trim().min(3, "Describe what you want to read about (at least 3 characters)").max(300),
  sort: SortSchema.default("relevance"),
});
export type SuggestFormValues = z.infer<typeof SuggestFormSchema>;

export const PaperSchema = z.object({
  /** arXiv id without version, e.g. 1706.03762 or hep-th/9901001. */
  id: z.string(),
  title: z.string(),
  authors: z.array(z.string()),
  abstract: z.string(),
  published: z.string(),
  updated: z.string(),
  primary_category: z.string(),
  categories: z.array(z.string()),
  abs_url: z.string(),
  pdf_url: z.string(),
});
export type Paper = z.infer<typeof PaperSchema>;

export const SuggestedPaperSchema = PaperSchema.extend({
  /** Written by the model. Empty when the AI step was unavailable. */
  why_read: z.string().default(""),
});
export type SuggestedPaper = z.infer<typeof SuggestedPaperSchema>;

export const SuggestResponseSchema = z.object({
  interest: z.string(),
  query_used: z.string(),
  papers: z.array(SuggestedPaperSchema),
  generated_at: z.string(),
  note: z.string().optional(),
});
export type SuggestResponse = z.infer<typeof SuggestResponseSchema>;

export const PaperRefInputSchema = z.object({
  /** An arXiv id or an arxiv.org link. */
  paper: z.string().trim().min(3, "Enter an arXiv id or link").max(300),
});

export const PaperViewSchema = z.object({
  paper: PaperSchema,
  /** Markdown summary written by the model from the abstract only. Empty when unavailable. */
  summary: z.string(),
  /** Whether the full text could be read for chat. */
  text_available: z.boolean(),
  note: z.string().optional(),
});
export type PaperView = z.infer<typeof PaperViewSchema>;

export const ChatMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string(),
});
export type ChatMessage = z.infer<typeof ChatMessageSchema>;

/** One saved chat per user and paper, stored at DATA_DIR/arxiv-chat/<owner-hash>/<paper-id>.json. */
export const PaperChatSchema = z.object({
  owner: z.string().min(1),
  /** The master subject the chat belongs to. Untagged chats belong to the oldest subject. */
  masterSubjectId: z.string().optional(),
  paper_id: z.string().min(1),
  paper_title: z.string(),
  messages: z.array(ChatMessageSchema).default([]),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type PaperChat = z.infer<typeof PaperChatSchema>;

export const QuestionSchema = z.object({
  question: z.string().trim().min(1, "Type a question first").max(2000, "Keep the question under 2000 characters"),
});
