// src/features/learning/lib/tool-goals.ts
/**
 * Goal-first view of the Learning tools: "what do you want to do?" mapped to the tools that do it,
 * plus extra words the directory search understands. Pure data keyed by route, so it adds no tools
 * of its own: the registry stays in learning-sections.ts.
 */

export interface ToolGoal {
  id: string;
  label: string;
  /** Best first. `why` says when to pick this tool over the others under the same goal. */
  picks: { href: string; why: string }[];
}

export const TOOL_GOALS: ToolGoal[] = [
  {
    id: "understand",
    label: "Understand a topic",
    picks: [
      { href: "/learning/explainer", why: "You want a direct explanation, in plain words or through questions." },
      { href: "/learning/tutor-chat", why: "You want to keep asking follow-up questions." },
      { href: "/learning/key-points", why: "You want the main points first and details only where needed." },
      { href: "/learning/adaptive-tutor", why: "You want it shaped to your level, style, and situation." },
    ],
  },
  {
    id: "plan",
    label: "Plan my learning",
    picks: [
      { href: "/learning/roadmap", why: "You need the route: long-term roadmap, today's plan, or one next step." },
      { href: "/learning/sessions", why: "You want a skill tree, a full course, or a top-1% path." },
      { href: "/learning/knowledge-map", why: "You want to see how the parts of a field connect." },
      { href: "/learning/tasks", why: "You want a to-do list for your studying, with mentor feedback." },
    ],
  },
  {
    id: "next",
    label: "Decide what to study next",
    picks: [
      { href: "/learning/topic-suggestions", why: "You want suggestions based on what you have already learned." },
      { href: "/learning/pareto-topics", why: "You are new to a field and want the few topics that matter most." },
      { href: "/learning/topic-of-the-day", why: "You want one small topic and task for today." },
    ],
  },
  {
    id: "remember",
    label: "Remember it",
    picks: [
      { href: "/learning/story-sayer", why: "You want to remember how ideas connect, told as one story." },
      { href: "/learning/memory-helper", why: "You have facts that will not stick and want memory hooks." },
      { href: "/learning/memory-quiz", why: "You want to test yourself on questions that are due." },
      { href: "/learning/memory-revision", why: "You want to review your saved mnemonic sets." },
      { href: "/learning/memory-questions", why: "You want to turn your notes into recall questions." },
    ],
  },
  {
    id: "practise",
    label: "Test or prove my skill",
    picks: [
      { href: "/learning/challenges", why: "You want a problem at your level and a check of your answer." },
      { href: "/learning/memory-quiz", why: "You want quick recall questions." },
      { href: "/learning/milestones", why: "You want to record level-ups with evidence you can show." },
      { href: "/learning/projects", why: "You want to learn by building something." },
    ],
  },
  {
    id: "find",
    label: "Find material or news",
    picks: [
      { href: "/learning/resource-suggestor", why: "You want courses, books, or articles that fit your background." },
      { href: "/learning/trends", why: "You want the latest news on a topic, with links." },
      { href: "/learning/arxiv", why: "You want research papers to read and question." },
    ],
  },
  {
    id: "motivate",
    label: "Get unstuck or motivated",
    picks: [
      { href: "/learning/motivation", why: "You want encouragement or prompts to reflect on your progress." },
      { href: "/learning/roadmap", why: "You feel overwhelmed and need one next step." },
    ],
  },
  {
    id: "resume",
    label: "Continue where I left off",
    picks: [{ href: "/learning/sessions", why: "Your saved courses, skill trees, paths, and conversations." }],
  },
];

/** Words people type that are not in a tool's name or description. */
export const TOOL_KEYWORDS: Record<string, string> = {
  "/learning/roadmap": "schedule goal syllabus daily next step",
  "/learning/tasks": "todo to-do checklist mentor",
  "/learning/knowledge-map": "mind map skill tree diagram graph",
  "/learning/milestones": "progress portfolio evidence achievement",
  "/learning/sessions": "history saved resume continue course skill tree 1% coach",
  "/learning/explainer": "explain eli5 feynman socratic analogy understand",
  "/learning/key-points": "summary summarise summarize outline tldr",
  "/learning/adaptive-tutor": "teach lesson level style prompt templates",
  "/learning/tutor-chat": "chat ask question doubt conversation",
  "/learning/topic-suggestions": "next subtopic recommend",
  "/learning/pareto-topics": "pareto important essential basics",
  "/learning/topic-of-the-day": "daily today habit",
  "/learning/resource-suggestor": "book course video article material link",
  "/learning/trends": "news latest recent current",
  "/learning/arxiv": "paper research academic pdf",
  "/learning/story-sayer": "story narrative storytelling retain connect dots",
  "/learning/memory-helper": "mnemonic memorise memorize memory spaced repetition",
  "/learning/memory-questions": "quiz flashcard recall questions",
  "/learning/memory-quiz": "test flashcard recall practice practise",
  "/learning/memory-revision": "review revise spaced repetition",
  "/learning/challenges": "exercise problem practice practise test",
  "/learning/projects": "build portfolio idea blueprint hands-on",
  "/learning/motivation": "quote journal reflect stuck tired burnout",
};
