// src/features/learning/tutor-chat/lib/transcript-markdown.ts
/**
 * Pure helpers that turn a tutor chat session into a Markdown transcript for
 * copying or downloading. Replies are labelled as AI-generated, and each reply's
 * concept breakdown is listed under it.
 */
import type { TutorChatSession } from "../types";

/** Builds the Markdown document for a session. */
export function transcriptToMarkdown(session: TutorChatSession): string {
  const title = session.title?.trim() || session.master_topic;
  const lines: string[] = [`# ${title}`, "", `**Topic:** ${session.master_topic}`];

  const context = session.additional_context.trim();
  if (context) {
    lines.push("", "**Background and context:**", "", context);
  }

  let replyIndex = 0;
  for (const message of session.chat_history) {
    lines.push("", "---", "");
    if (message.role === "user") {
      lines.push(message.edited ? "### You (edited)" : "### You", "", message.content);
      continue;
    }

    lines.push("### AI tutor (AI-generated)", "", message.content);
    const breakdown = session.breakdowns[replyIndex] ?? [];
    replyIndex += 1;
    if (breakdown.length > 0) {
      lines.push("", "**Concepts**", "");
      for (const item of breakdown) {
        lines.push(`- **${item.title}:** ${item.description}`);
      }
    }
  }

  return `${lines.join("\n")}\n`;
}

/** A safe, short file name for the exported transcript. */
export function transcriptFileName(session: TutorChatSession): string {
  const base = (session.title?.trim() || session.master_topic)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return `${base || "tutor-chat"}.md`;
}
