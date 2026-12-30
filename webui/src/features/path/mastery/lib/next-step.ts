/** Pure rules for the one next step on the Mastery page, and the progress line above it. */
import { MAX_LEVEL, PROOF_LEVELS, type Field, type Topic } from "../types";
import { isDue, pickTopic } from "./mastery";

export type NextStepKind = "draft" | "resume" | "examine";

export interface NextStep {
  kind: NextStepKind;
  /** Short heading for the card. */
  title: string;
  /** Why this is the next step, in plain words. */
  body: string;
  /** Label of the one primary button. */
  action: string;
}

export interface FieldProgress {
  levels: number;
  maxLevels: number;
  topics: number;
  openMistakes: number;
  due: number;
}

export function fieldProgress(field: Field, today: string): FieldProgress {
  return {
    levels: field.topics.reduce((sum, topic) => sum + topic.level, 0),
    maxLevels: field.topics.length * MAX_LEVEL,
    topics: field.topics.length,
    openMistakes: field.misses.filter((miss) => !miss.fixedDay).length,
    due: field.topics.filter((topic) => isDue(topic, today)).length,
  };
}

/** Why this topic is the weakest spot, in one sentence. Mirrors the order in pickTopic. */
export function reasonFor(topic: Topic, field: Field, today: string): string {
  const open = field.misses.filter((miss) => !miss.fixedDay && miss.topicId === topic.id);
  if (open.some((miss) => miss.sure)) return "You were certain of a wrong answer here. It comes back first.";
  if (open.length) return "You have an open mistake here.";
  if (isDue(topic, today)) return "It is due for a check, so you do not lose what you proved.";
  if (topic.pendingDay && topic.pendingDay < today) return "One more pass on a later day earns the next level.";
  if (topic.level === 0) return "Not proven yet. The first level is Recall: say the key facts from memory.";
  if (topic.level >= MAX_LEVEL) return "Fully proven. This is a recheck to keep it sharp.";
  return `Proven to ${PROOF_LEVELS[topic.level - 1].name}. The next level is ${PROOF_LEVELS[topic.level].name}.`;
}

/** The one thing to do next in this field. */
export function nextStep(field: Field, today: string): NextStep {
  if (field.exam) {
    const title = field.topics.find((topic) => topic.id === field.exam?.topicId)?.title ?? "your exam";
    return {
      kind: "resume",
      title: `Finish your exam on ${title}`,
      body: `Question ${field.exam.turns.length || 1} of ${PROOF_LEVELS[field.exam.level - 1].turns}. Answer, then get the verdict.`,
      action: "Resume exam",
    };
  }
  if (field.topics.length === 0) {
    return {
      kind: "draft",
      title: "Start with your topics",
      body: `The AI can draft a list of topics for ${field.name}. You then remove what does not belong and add what is missing.`,
      action: "Draft my topics",
    };
  }
  const pick = pickTopic(field.topics, field.misses, today);
  const title = pick ? `Next: ${pick.title}` : "Next: examine yourself";
  const body = pick ? reasonFor(pick, field, today) : "Take an exam to find your weakest spot.";
  return { kind: "examine", title, body, action: field.last ? "Next question" : "Examine me on my weakest spot" };
}
