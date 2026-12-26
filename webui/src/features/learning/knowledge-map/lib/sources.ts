/**
 * Reads what the signed-in learner already has in How to Be 1% and Topic of the Day, and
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

const record = (value: unknown): Record<string, unknown> => (value && typeof value === "object" ? (value as Record<string, unknown>) : {});
const text = (value: unknown): string => (typeof value === "string" ? value : "");
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

export async function listImportOptions(username: string): Promise<ImportOptions> {
  const scope = await getMasterSubjectScope(username);
  const [library, sessions] = await Promise.all([loadTopicLibraryFor(username), listSessions(username)]);
  const topics: ImportOption[] = [...library.topics]
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, MAX_OPTIONS)
    .map((topic) => ({ ref: { module: "topic-of-the-day", id: topic.id }, title: topic.title || "Untitled topic", detail: topic.date }));
  const onePercent: ImportOption[] = sessions
    .filter((session) => currentPlan(session.versions) && inMasterSubjectScope(session, scope))
    .slice(0, MAX_OPTIONS)
    .map((session) => ({ ref: { module: "one-percent", id: session.id }, title: session.title, detail: "Current plan" }));
  return { topics, onePercent };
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
    // Imports from the retired Explain app. Maps that already hold them keep their nodes; nothing new is read.
    case "explainer":
    case "explainer-saved":
      return null;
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
