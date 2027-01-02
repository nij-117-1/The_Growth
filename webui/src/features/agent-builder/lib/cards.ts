// src/features/agent-builder/lib/cards.ts
/**
 * Cards an agent can show in chat. A card is a display tool: its input is what the
 * card draws, and running it changes nothing. Pure and client-safe, so the tool
 * (server) and the card (browser) share one schema.
 */
import { z } from "zod";

const quiz = z.object({
  title: z.string().max(200).optional(),
  questions: z
    .array(
      z.object({
        question: z.string().min(1).max(1000),
        options: z.array(z.string().min(1).max(500)).min(2).max(6),
        answerIndex: z.number().int().min(0).describe("0-based position of the correct option"),
        explanation: z.string().max(1500).describe("Why that option is right"),
      }),
    )
    .min(1)
    .max(8),
});

const table = z.object({
  title: z.string().max(200),
  columns: z.array(z.string().max(100)).min(2).max(8),
  rows: z.array(z.array(z.string().max(500)).max(8)).min(1).max(50),
});

const steps = z.object({
  title: z.string().max(200),
  steps: z.array(z.object({ title: z.string().min(1).max(200), detail: z.string().max(800).optional() })).min(1).max(20),
});

const posts = z.object({
  platform: z.string().max(100),
  posts: z
    .array(
      z.object({
        content: z.string().min(1).max(6000).describe("The post, ready to paste: plain text with real line breaks"),
        notes: z.string().max(800).describe("Why this post works for the platform"),
      }),
    )
    .min(1)
    .max(10),
});

const ideas = z.object({
  title: z.string().max(200),
  ideas: z
    .array(
      z.object({
        text: z.string().min(1).max(500).describe("The name, title, tag or line itself"),
        why: z.string().max(500).describe("Why it suits this audience and style"),
      }),
    )
    .min(1)
    .max(20),
});

export const CARD_TOOLS = {
  show_quiz: {
    schema: quiz,
    description: "Show a multiple-choice quiz as an interactive card. The learner sees the answers only after choosing.",
  },
  show_table: {
    schema: table,
    description: "Show data as a table: records, facts, a schedule, or things side by side. Each row has one cell per column.",
  },
  show_steps: { schema: steps, description: "Show a plan or process as a numbered steps card." },
  show_posts: { schema: posts, description: "Show social media post drafts as cards the user can copy." },
  show_ideas: { schema: ideas, description: "Show names, titles, hashtags or marketing lines as a list the user can copy." },
} as const;

export type CardToolName = keyof typeof CARD_TOOLS;

/** The built-in cards named in a saved list, each once. Anything else is dropped. */
export function cleanCardTools(value: unknown): CardToolName[] {
  if (!Array.isArray(value)) return [];
  return [...new Set(value)].filter((name): name is CardToolName => typeof name === "string" && Object.hasOwn(CARD_TOOLS, name));
}

/** How each card is named to people, and what it is for. */
export const CARD_INFO: Record<CardToolName, { label: string; shows: string }> = {
  show_table: { label: "Table", shows: "Any rows and columns of data." },
  show_steps: { label: "Steps", shows: "A numbered plan or process." },
  show_quiz: { label: "Quiz", shows: "Multiple-choice questions, answered in the card." },
  show_ideas: { label: "List", shows: "Names, titles or lines to copy." },
  show_posts: { label: "Posts", shows: "Post drafts with a character count." },
};
export type QuizCardData = z.infer<typeof quiz>;
export type TableCardData = z.infer<typeof table>;
export type StepsCardData = z.infer<typeof steps>;
export type PostsCardData = z.infer<typeof posts>;
export type IdeasCardData = z.infer<typeof ideas>;

export type Card =
  | { name: "show_quiz"; data: QuizCardData }
  | { name: "show_table"; data: TableCardData }
  | { name: "show_steps"; data: StepsCardData }
  | { name: "show_posts"; data: PostsCardData }
  | { name: "show_ideas"; data: IdeasCardData };

export function isCardTool(name: string): name is CardToolName {
  return Object.hasOwn(CARD_TOOLS, name);
}

/** The card for a tool call, or null when it is not a card or its input does not fit. */
export function readCard(name: string, input: unknown): Card | null {
  if (!isCardTool(name)) return null;
  const parsed = CARD_TOOLS[name].schema.safeParse(input);
  if (!parsed.success) return null;
  if (name === "show_quiz" && (parsed.data as QuizCardData).questions.some((q) => q.answerIndex >= q.options.length)) return null;
  return { name, data: parsed.data } as Card;
}

/** The card as Markdown, for exported chats. */
export function cardToMarkdown(card: Card): string {
  if (card.name === "show_quiz") {
    return card.data.questions
      .map((q, i) => `**${i + 1}. ${q.question}**\n${q.options.map((o) => `- ${o}`).join("\n")}\n\nAnswer: ${q.options[q.answerIndex]}. ${q.explanation}`)
      .join("\n\n");
  }
  if (card.name === "show_table") {
    const row = (cells: string[]) => `| ${cells.map((c) => c.replaceAll("|", "\\|").replaceAll("\n", " ")).join(" | ")} |`;
    const { columns, rows, title } = card.data;
    return [`**${title}**`, "", row(columns), row(columns.map(() => "---")), ...rows.map((r) => row(columns.map((_, i) => r[i] ?? "")))].join("\n");
  }
  if (card.name === "show_posts") {
    return card.data.posts.map((post, i) => `**${card.data.platform} post ${i + 1}**\n\n${post.content}\n\nWhy it works: ${post.notes}`).join("\n\n");
  }
  if (card.name === "show_ideas") {
    return [`**${card.data.title}**`, "", ...card.data.ideas.map((idea, i) => `${i + 1}. ${idea.text}: ${idea.why}`)].join("\n");
  }
  return [`**${card.data.title}**`, "", ...card.data.steps.map((s, i) => `${i + 1}. ${s.title}${s.detail ? `: ${s.detail}` : ""}`)].join("\n");
}
