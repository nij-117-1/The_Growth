// src/features/learning/sessions-hub/types.ts
/** Shared shape for the Sessions hub: one row per saved session, whichever feature made it. */

export type HubToolId =
  | "skill-architect"
  | "one-percent"
  | "course-builder"
  | "quick-explain"
  | "feynman"
  | "socratic"
  | "conceptual-bridge";

export interface HubItem {
  /** Unique across tools, e.g. "one-percent:abc". */
  key: string;
  tool: HubToolId;
  id: string;
  title: string;
  /** ISO time of the last change. The list is sorted newest first. */
  updatedAt: string;
  /** One short line of detail shown under the title. */
  detail: string;
  /** Where the row opens. */
  href: string;
}

export interface HubToolInfo {
  id: HubToolId;
  label: string;
  description: string;
  newLabel: string;
  newHref: string;
}

export const HUB_TOOLS: HubToolInfo[] = [
  {
    id: "skill-architect",
    label: "Skill Architect",
    description: "A skill tree for any topic, from root skills down to advanced levels.",
    newLabel: "New skill tree",
    newHref: "/learning/skill-architect/new",
  },
  {
    id: "one-percent",
    label: "How to Be 1%",
    description: "A coach conversation that builds a plan from what top practitioners do.",
    newLabel: "New path",
    newHref: "/learning/how-to-be-1-percent",
  },
  {
    id: "course-builder",
    label: "Course Builder",
    description: "A course built one chapter at a time, with an outline you can change.",
    newLabel: "New course",
    newHref: "/learning/course-builder",
  },
  {
    id: "quick-explain",
    label: "Quick Explain",
    description: "Ask about any topic and get a structured explanation, tuned to your level.",
    newLabel: "New conversation",
    newHref: "/chat/agents?agent=builtin-explain",
  },
  {
    id: "feynman",
    label: "Feynman (Simple)",
    description: "Simplify a hard concept with metaphors, for a chosen age.",
    newLabel: "New conversation",
    newHref: "/chat/agents?agent=builtin-feynman",
  },
  {
    id: "socratic",
    label: "Socratic",
    description: "Guiding questions and hints that lead you to the crux of a topic.",
    newLabel: "New conversation",
    newHref: "/chat/agents?agent=builtin-socratic",
  },
  {
    id: "conceptual-bridge",
    label: "Conceptual Bridge",
    description: "Connect two unrelated concepts through a deep structural analogy.",
    newLabel: "New conversation",
    newHref: "/chat/agents?agent=builtin-bridge",
  },
];

export const HUB_TOOL_LABEL: Record<HubToolId, string> = Object.fromEntries(
  HUB_TOOLS.map((tool) => [tool.id, tool.label]),
) as Record<HubToolId, string>;
