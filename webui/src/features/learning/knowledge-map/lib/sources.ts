/**
 * Reads what the signed-in learner already has in Explainer, How to Be 1%, and Topic of the Day, and
 * turns one item into map nodes. Server-only. Each module's own scoping applies: topics and plans are
 * read for the active master subject only. Nothing in those modules is changed.
 */
import "server-only";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import { inMasterSubjectScope } from "@/features/master-subject/lib/scope";
import { listSessions, readSession } from "@/features/learning/one-percent/lib/store";
import { currentPlan } from "@/features/learning/one-percent/lib/versions";
import { PLAN_SECTIONS } from "@/features/learning/one-percent/types";
import { loadTopicLibraryFor } from "@/features/learning/topic-of-the-day/lib/store";
import { readAllSessionData } from "@/features/sessions/lib/session-repo";
import { MAX_MAP_NODES, NODE_SUMMARY_MAX, SUBJECT_MAX, type ImportOption, type ImportOptions, type ImportRef, type KnowledgeNode, type MapSource } from "../types";
import { explanationBranch, planBranch, topicBranch, type ImportedBranch } from "./import-content";
import { newNode } from "./node-ops";

const MAX_OPTIONS = 30;

/** The Explainer tools whose saved answers can be imported, with the session key each one writes. */
const EXPLAINER_TOOLS = {
  explain: { toolId: "learning.explainer.explain", key: "learning.explainer.explain.history.v1", label: "Quick Explain" },
  feynman: { toolId: "learning.explainer.feynman", key: "learning.explainer.feynman.history.v1", label: "Feynman" },
  socratic: { toolId: "learning.explainer.socratic", key: "learning.explainer.socratic.history.v1", label: "Socratic" },
} as const;
type ExplainerTool = keyof typeof EXPLAINER_TOOLS;

interface SavedAnswer {
  id: string;
  topic: string;
  branch: () => ImportedBranch;
  label: string;
}

const record = (value: unknown): Record<string, unknown> => (value && typeof value === "object" ? (value as Record<string, unknown>) : {});
const text = (value: unknown): string => (typeof value === "string" ? value : "");
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

function answerBranch(tool: ExplainerTool, topic: string, result: Record<string, unknown>): ImportedBranch | null {
  if (tool === "explain") {
    const body = text(result.explanation);
    return body ? explanationBranch(topic, text(result.key_takeaway), body) : null;
  }
  if (tool === "feynman") {
    const body = text(result.explanation);
    if (!body) return null;
    const metaphors = list(result.key_metaphors).map(text).filter(Boolean).map((item) => `- ${item}`);
    const branch = explanationBranch(topic, text(result.fun_analogy), [body, metaphors.length ? `## Key metaphors\n${metaphors.join("\n")}` : ""].join("\n\n"));
    return branch;
  }
  const questions = list(result.questions_for_discovery).map(record).filter((q) => text(q.question_text));
  if (!questions.length) return null;
  return {
    title: topic,
    summary: text(result.pedagogical_goal),
    children: questions.map((q) =>
      newNode(text(q.question_text), {
        origin: "import",
        kind: "question",
        summary: [text(q.question_text), text(q.guiding_hint) && `**Hint:** ${text(q.guiding_hint)}`].filter(Boolean).join("\n\n"),
      }),
    ),
  };
}

async function explainerAnswers(username: string): Promise<SavedAnswer[]> {
  const found: Array<SavedAnswer & { savedAt: string }> = [];
  for (const [tool, config] of Object.entries(EXPLAINER_TOOLS) as Array<[ExplainerTool, (typeof EXPLAINER_TOOLS)[ExplainerTool]]>) {
    for (const session of await readAllSessionData(username, config.toolId)) {
      let entries: unknown[] = [];
      try {
        entries = list(JSON.parse(session.data[config.key] ?? "[]"));
      } catch {
        continue; // A damaged session value only hides that session from the import list.
      }
      for (const entry of entries.map(record)) {
        const topic = text(record(entry.form).topic).trim();
        const result = record(entry.result);
        if (!topic || !answerBranch(tool, topic, result)) continue;
        found.push({
          id: `${tool}:${session.id}:${text(entry.id)}`,
          topic: text(entry.label) || topic,
          label: config.label,
          savedAt: text(entry.savedAt),
          branch: () => answerBranch(tool, topic, result) as ImportedBranch,
        });
      }
    }
  }
  return found.sort((a, b) => b.savedAt.localeCompare(a.savedAt));
}

export async function listImportOptions(username: string): Promise<ImportOptions> {
  const scope = await getMasterSubjectScope(username);
  const [library, sessions, answers] = await Promise.all([
    loadTopicLibraryFor(username),
    listSessions(username),
    explainerAnswers(username),
  ]);
  const topics: ImportOption[] = [...library.topics]
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, MAX_OPTIONS)
    .map((topic) => ({ ref: { module: "topic-of-the-day", id: topic.id }, title: topic.title || "Untitled topic", detail: topic.date }));
  const onePercent: ImportOption[] = sessions
    .filter((session) => currentPlan(session.versions) && inMasterSubjectScope(session, scope))
    .slice(0, MAX_OPTIONS)
    .map((session) => ({ ref: { module: "one-percent", id: session.id }, title: session.title, detail: "Current plan" }));
  const explainer: ImportOption[] = answers
    .slice(0, MAX_OPTIONS)
    .map((answer) => ({ ref: { module: "explainer-saved", id: answer.id }, title: answer.topic, detail: answer.label }));
  return { topics, onePercent, explainer };
}

async function loadBranch(username: string, ref: ImportRef): Promise<{ branch: ImportedBranch; module: MapSource["module"] } | null> {
  switch (ref.module) {
    case "topic-of-the-day": {
      const topic = (await loadTopicLibraryFor(username)).topics.find((item) => item.id === ref.id);
      return topic ? { branch: topicBranch(topic), module: "topic-of-the-day" } : null;
    }
    case "one-percent": {
      const session = await readSession(ref.id, username);
      const plan = session && inMasterSubjectScope(session, await getMasterSubjectScope(username)) && currentPlan(session.versions);
      if (!session || !plan) return null;
      const sections = PLAN_SECTIONS.map((section) => ({ title: section.title, body: plan[section.id] }));
      return { branch: planBranch(session.form.field, sections), module: "one-percent" };
    }
    case "explainer":
      return { branch: explanationBranch(ref.topic, ref.takeaway ?? "", ref.body), module: "explainer" };
    case "explainer-saved": {
      const answer = (await explainerAnswers(username)).find((item) => item.id === ref.id);
      return answer ? { branch: answer.branch(), module: "explainer" } : null;
    }
  }
}

/** Keeps the first `budget` nodes in reading order, so an import never exceeds the map limit. */
function trim(nodes: KnowledgeNode[], budget: { left: number }): KnowledgeNode[] {
  const kept: KnowledgeNode[] = [];
  for (const node of nodes) {
    if (budget.left <= 0) break;
    budget.left -= 1;
    kept.push({ ...node, subtopics: trim(node.subtopics, budget) });
  }
  return kept;
}

export async function importAsNode(username: string, ref: ImportRef): Promise<{ node: KnowledgeNode; source: MapSource }> {
  const loaded = await loadBranch(username, ref);
  if (!loaded) throw new Error("That item no longer exists, or belongs to another master subject.");
  const { branch, module } = loaded;
  const title = branch.title.trim().slice(0, SUBJECT_MAX) || "Imported topic";
  const node = newNode(title, {
    origin: "import",
    summary: branch.summary.slice(0, NODE_SUMMARY_MAX),
    subtopics: trim(branch.children, { left: MAX_MAP_NODES - 1 }),
  });
  return { node, source: { module, label: title } };
}
