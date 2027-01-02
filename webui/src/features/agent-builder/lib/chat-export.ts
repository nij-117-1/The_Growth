// src/features/agent-builder/lib/chat-export.ts
/**
 * Turns a conversation into Markdown for download. Pure apart from downloadText,
 * which runs in the browser. Replies are marked as AI-generated so an exported
 * transcript keeps that label.
 */
import { getToolName, isToolUIPart, type UIMessage } from "ai";
import { cardToMarkdown, readCard } from "./cards";
import { diagramToMarkdown, readDiagram } from "./diagram";
import { readCustomCard } from "./custom-cards";

export function messageText(message: UIMessage): string {
  return message.parts.flatMap((part) => (part.type === "text" ? [part.text] : [])).join("\n\n");
}

interface ExportInput {
  title: string;
  agentName: string;
  messages: UIMessage[];
  exportedAt: string;
  /** Key concepts under replies, by message id. */
  concepts?: Record<string, { title: string; description: string }[]>;
}

export function threadToMarkdown({ title, agentName, messages, exportedAt, concepts = {} }: ExportInput): string {
  const lines: string[] = [`# ${title || "Conversation"}`, "", `Agent: ${agentName}`, `Exported: ${exportedAt}`, ""];

  for (const message of messages) {
    const heading = message.role === "user" ? "You" : `${agentName} (AI-generated)`;
    const body = messageText(message).trim();
    const tools = message.parts.filter(isToolUIPart).map((part) => {
      const custom = readCustomCard(part);
      if (custom) return `**${custom.kind}: ${custom.title}**\n\n\`\`\`json\n${JSON.stringify(custom.data, null, 2)}\n\`\`\``;
      const diagram = readDiagram(getToolName(part), part.input);
      if (diagram) return diagramToMarkdown(diagram);
      const card = readCard(getToolName(part), part.input);
      return card ? cardToMarkdown(card) : `_Tool used: ${getToolName(part)} (${part.state})_`;
    });
    const points = (concepts[message.id] ?? []).map((item) => `- **${item.title}**: ${item.description}`);
    if (!body && tools.length === 0) continue;
    lines.push(`## ${heading}`, "");
    if (body) lines.push(body, "");
    for (const line of tools) lines.push(line, "");
    if (points.length) lines.push("Key concepts:", "", ...points, "");
  }

  return lines.join("\n");
}

/** A file name from the conversation title: letters, digits, spaces, and dashes only. */
export function exportFileName(title: string): string {
  const safe = title.replace(/[^\p{L}\p{N} -]+/gu, "").trim().replace(/\s+/g, "-").slice(0, 60);
  return `${safe || "conversation"}.md`;
}

/** Saves text as a file in the browser. Browser-only. */
export function downloadText(fileName: string, content: string): void {
  const url = URL.createObjectURL(new Blob([content], { type: "text/markdown;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
