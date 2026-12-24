/** A session as a Markdown file: notes first (when there are any), then the transcript. */
import type { TranscriptSession } from "../types";

function list(title: string, items: string[]): string {
  return items.length ? `\n\n## ${title}\n\n${items.map((item) => `- ${item}`).join("\n")}` : "";
}

export function sessionToMarkdown(session: TranscriptSession): string {
  const { notes } = session;
  const summary = notes
    ? `\n\n## Summary (AI-generated)\n\n${notes.summary}${list("Key points", notes.keyPoints)}${list("Action items", notes.actionItems)}${list("Open questions", notes.openQuestions)}`
    : "";
  return `# ${session.title}${summary}\n\n## Transcript\n\n${session.segments.map((s) => s.text).join("\n\n")}\n`;
}

export function downloadFile(name: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name.replace(/[\\/:*?"<>|]+/g, "-").trim() || "download";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
