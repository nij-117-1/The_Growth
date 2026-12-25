// src/features/practice/lib/practice-sections.ts
/**
 * Practice area groups, named by what the user wants to get better at. Read by the Practice sidebar
 * (src/config/navigation-areas.ts) and the Practice page, so both always match. Edit this file to
 * regroup tools.
 */
import type { ToolSection } from "@/features/learning/lib/tool-section";
import { testingPortalTools } from "@/features/practice/lib/testing-portal-tools";
import { graderTools } from "@/features/practice/lib/grader-tools";
import { reasoningTools } from "@/features/practice/lib/reasoning-tools";
import { communicationTools } from "@/features/practice/lib/communication-tools";
import { simulationTools } from "@/features/practice/lib/simulation-tools";
import { practiceLogTools } from "@/features/practice/lib/practice-log-tools";
import { visualFeedbackTools } from "@/features/practice/lib/visual-feedback-tools";
import { dailyTaskTools } from "@/features/practice/lib/daily-task-tools";
import { lifeSkillsTools } from "@/features/practice/lib/life-skills-tools";
import { martialArtsTools } from "@/features/practice/lib/martial-arts-tools";

// Debate and Interview are practised out loud, so they sit with the speaking tools.
const spoken = new Set(["debate", "interview"]);
const otherTools = [...reasoningTools, ...simulationTools];

export const practiceSections: ToolSection[] = [
  {
    id: "speak",
    label: "Speak & persuade",
    tools: [...communicationTools, ...otherTools.filter((tool) => spoken.has(tool.id))],
  },
  { id: "life", label: "Communication & safety", tools: lifeSkillsTools },
  { id: "test", label: "Test what you know", tools: [...testingPortalTools, ...graderTools] },
  { id: "think", label: "Think & decide", tools: otherTools.filter((tool) => !spoken.has(tool.id)) },
  { id: "build", label: "Build a physical or creative skill", tools: [...dailyTaskTools, ...practiceLogTools, ...visualFeedbackTools, ...martialArtsTools] },
];
