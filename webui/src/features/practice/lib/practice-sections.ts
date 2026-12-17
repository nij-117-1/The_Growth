// src/features/practice/lib/practice-sections.ts
/**
 * Practice area groups. Read by the Practice sidebar (src/config/navigation-areas.ts)
 * and the Practice All page, so both always match. Edit this file to regroup tools.
 */
import type { ToolSection } from "@/features/learning/lib/tool-section";
import { testingPortalTools } from "@/features/practice/lib/testing-portal-tools";
import { graderTools } from "@/features/practice/lib/grader-tools";
import { reasoningTools } from "@/features/practice/lib/reasoning-tools";
import { communicationTools } from "@/features/practice/lib/communication-tools";
import { simulationTools } from "@/features/practice/lib/simulation-tools";

export const practiceSections: ToolSection[] = [
  { id: "assessment", label: "Assessment", tools: testingPortalTools },
  { id: "feedback", label: "Feedback", tools: graderTools },
  { id: "reasoning", label: "Reasoning & Logic", tools: reasoningTools },
  { id: "communication", label: "Communication & EQ", tools: communicationTools },
  { id: "simulations", label: "Simulations", tools: simulationTools },
];
