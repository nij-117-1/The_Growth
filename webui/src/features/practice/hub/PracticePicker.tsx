// src/features/practice/hub/PracticePicker.tsx
/**
 * The Practice chooser. The search, group filter, and "Pick up again" row are the shared menu hub;
 * this file only supplies Practice's groups and the words people search for (KEYWORDS).
 */
"use client";

import { MenuHub } from "@/features/menu-hubs/components/MenuHub";
import { groupsFromToolSections } from "@/features/menu-hubs/lib/hub-groups";
import { practiceSections } from "@/features/practice/lib/practice-sections";

/** Extra words people search for that a tool's title and description may not contain. */
const KEYWORDS: Record<string, string> = {
  "clarity-trainer": "concise clear rambling meeting update",
  "executive-eq": "boss manager difficult conversation tact stakeholder",
  "joke-coach": "humour humor funny",
  "flattery-trainer": "compliment praise appreciate charm rapport",
  negotiation: "salary raise price deal bargain",
  "confidence-builder": "shy anxiety nervous fear boundary boundaries",
  extempore: "presentation public speaking impromptu story stories",
  debate: "argue argument persuade",
  interview: "job hiring career",
  mcq: "quiz test exam revise multiple choice",
  theoretical: "exam written answer quiz",
  "expert-answer": "model answer example",
  "solve-mcq": "multiple choice help",
  grader: "score mark check my answer feedback",
  puzzle: "logic brain",
  riddle: "logic brain",
  battleground: "strategy pressure decision",
  "foresight-trainer": "consequences planning decision",
  "cross-examine": "liar lie interrogation witness spy",
  deduction: "deduction evidence reasoning detective",
  "guess-game": "questions deduction fun",
  "observation-trainer": "attention detail memory picture",
  simulator: "role play scenario environment",
  "practice-log": "timer streak habit sport music",
  "visual-feedback": "drawing posture stance photo",
  "daily-task": "today karate music guitar drawing language habit",
  "martial-arts": "boxing fight punch footwork sport solo",
};

const groups = groupsFromToolSections(practiceSections, KEYWORDS);

export function PracticePicker() {
  return (
    <MenuHub
      hubId="practice"
      groups={groups}
      noun="tool"
      searchLabel="Search practice tools"
      placeholder="Search by goal, e.g. salary"
      searchExample="speak"
    />
  );
}
