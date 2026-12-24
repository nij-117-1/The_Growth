/**
 * Turns study material from other Learning modules into map nodes, without a model call. Headings
 * and list items become branches. Everything else is kept as reference text, so imported material is
 * never mistaken for what the learner knows. Pure.
 */
import { NODE_SUMMARY_MAX, type KnowledgeNode, type NodeKind } from "../types";
import { newNode } from "./node-ops";

/** Most branches taken under any one node, so an import stays readable. */
const MAX_PER_LEVEL = 10;
/** A list item longer than this is split into a short title and reference text. */
const TITLE_SOFT_MAX = 80;

export function plain(text: string): string {
  return text
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/(\*\*|__|`|~~)/g, "")
    .replace(/(^|\s)[*_](\S[^*_]*?)[*_](?=\s|$|[.,:;!?])/g, "$1$2")
    .trim();
}

export function importedNode(
  text: string,
  extra: { summary?: string; kind?: NodeKind; subtopics?: KnowledgeNode[] } = {},
): KnowledgeNode {
  const full = plain(text) || "Untitled";
  let title = full;
  let rest = "";
  if (full.length > TITLE_SOFT_MAX) {
    const cut = /^(.{3,80}?)(?::\s|\.\s|\s[–—-]\s|;\s)/.exec(full);
    title = cut ? cut[1] : `${full.slice(0, TITLE_SOFT_MAX).replace(/\s+\S*$/, "")}…`;
    rest = full;
  }
  return newNode(title, {
    origin: "import",
    kind: extra.kind ?? "topic",
    summary: [rest, extra.summary ?? ""].filter(Boolean).join("\n\n").slice(0, NODE_SUMMARY_MAX),
    subtopics: (extra.subtopics ?? []).slice(0, MAX_PER_LEVEL),
  });
}

interface Draft {
  text: string;
  level: number;
  body: string[];
  children: Draft[];
}

function toNode(draft: Draft): KnowledgeNode {
  return importedNode(draft.text, {
    summary: draft.body.join("\n").trim(),
    subtopics: draft.children.slice(0, MAX_PER_LEVEL).map(toNode),
  });
}

/** Reads headings and list items as a tree. Fenced code stays with the text around it. */
export function markdownToNodes(markdown: string): KnowledgeNode[] {
  const top: Draft = { text: "", level: 0, body: [], children: [] };
  const stack: Draft[] = [top];
  let fenced = false;

  for (const line of markdown.split("\n")) {
    if (/^\s*(```|~~~)/.test(line)) fenced = !fenced;
    const heading = fenced ? null : /^(#{1,4})\s+(.+?)\s*#*$/.exec(line);
    const item = fenced || heading ? null : /^(\s*)(?:[-*+]|\d+[.)])\s+(.+)$/.exec(line);
    if (!heading && !item) {
      stack[stack.length - 1].body.push(line);
      continue;
    }
    // Headings are levels 1 to 4. List items always sit below the nearest heading.
    const level = heading ? heading[1].length : 10 + Math.floor((item as RegExpExecArray)[1].length / 2);
    const draft: Draft = { text: heading ? heading[2] : (item as RegExpExecArray)[2], level, body: [], children: [] };
    while (stack.length > 1 && stack[stack.length - 1].level >= level) stack.pop();
    stack[stack.length - 1].children.push(draft);
    stack.push(draft);
  }

  return top.children.slice(0, MAX_PER_LEVEL).map(toNode);
}

export interface ImportedBranch {
  title: string;
  summary: string;
  children: KnowledgeNode[];
}

export function topicBranch(topic: {
  title: string;
  whyItMatters: string;
  keyIdeas: string[];
  explanation: string;
  workedExample: string;
  starterQuestion: string;
  tryToday: string;
}): ImportedBranch {
  const part = (title: string, text: string, kind: NodeKind, subtopics: KnowledgeNode[] = []) =>
    text.trim() || subtopics.length ? [importedNode(title, { summary: text, kind, subtopics })] : [];
  return {
    title: topic.title,
    summary: topic.explanation,
    children: [
      ...part("Key ideas", "", "topic", topic.keyIdeas.filter((idea) => idea.trim()).map((idea) => importedNode(idea))),
      ...part("Why it matters", topic.whyItMatters, "topic"),
      ...part("Worked example", topic.workedExample, "application"),
      ...part("Think about", topic.starterQuestion, "question"),
      ...part("Try it today", topic.tryToday, "application"),
    ],
  };
}

export function planBranch(title: string, sections: readonly { title: string; body: string }[]): ImportedBranch {
  return {
    title,
    summary: "",
    children: sections.map((section) => {
      const points = markdownToNodes(section.body);
      // With no list to break out, the section text itself is the reference.
      return importedNode(section.title, { summary: points.length ? "" : section.body, subtopics: points });
    }),
  };
}

export function explanationBranch(topic: string, takeaway: string, body: string): ImportedBranch {
  const children = markdownToNodes(body);
  return {
    title: plain(topic),
    summary: [takeaway.trim() && `**Key takeaway:** ${takeaway.trim()}`, body.trim()].filter(Boolean).join("\n\n"),
    children,
  };
}
