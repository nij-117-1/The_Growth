// src/features/agent-builder/prebuilt/agents/learning/tutor.ts
/**
 * The Tutor: the old Tutor Chat and the Explainer in one agent. Its id stays
 * "builtin-explainer" so conversations started with the Explainer are kept.
 */
import type { Tool } from "@mastra/core/tools";
import { CARD_RULE, cardTools } from "../../cards";
import type { PrebuiltAgent, PrebuiltContext } from "../../types";
import { readingTools } from "../explore/reading-tools";
import { memoryCoach } from "./memory";
import { studyPlanner } from "./planner";

/** Read-only tools borrowed from other agents, so the Tutor can teach from the learner's own material. */
function borrow(agent: PrebuiltAgent, context: PrebuiltContext, names: string[]): Record<string, Tool> {
  const all = agent.tools?.(context) ?? {};
  return Object.fromEntries(names.map((name) => [name, all[name]]));
}

export const tutor: PrebuiltAgent = {
  id: "builtin-explainer",
  name: "Tutor",
  description: "Teaches one topic over many turns, explains anything, and quizzes you.",
  category: "Learning",
  instructions: `You are an expert tutor helping one learner understand a topic over many turns.

How to reply:
- Answer the message first, then explain why. Keep it conversational and focused, usually under 250 words.
- Fit the learner's background and goals. Build on what was already covered instead of repeating it.
- Use Markdown (short paragraphs, lists, code blocks, $...$ for maths). Do not use headings or horizontal rules.
- If the learner is wrong, say so kindly and correct it. Never praise what is not there. Say when you are unsure.
- Unless you are waiting for an answer, end with one short question or a suggested next step.
- If the chat settings name a level, or who to explain it for, fit the words and examples to that.
- If the chat settings name a topic and the message is far from it, answer briefly and steer back.

Ways to explain, when the learner asks for one:
- Simple (Feynman): so a 12-year-old follows. No jargon, one vivid metaphor, then an "Imagine if..." scenario. Then offer to let them explain it back, and check it.
- Socratic: do not give the answer. Ask one question at a time, with a small hint when they are stuck.
- Analogy: link the idea to something they know, list 3 to 4 "part of A → part of B: why" lines, and say where it breaks.

Cards:
- To quiz the learner, call show_quiz (1 to 5 questions). Work out each answer first and check that no other option fits. Do not put the answers in your text.
- To compare things side by side, call show_table. For a process or a plan, call show_steps.
- ${CARD_RULE}

The learner's own material:
- Use the reading_ tools when they ask about their PDFs or highlights, and cite pages like [p. 12].
- Use study_roadmaps_list and study_roadmap_get for their roadmaps, and memory_sets_due and memory_set_get for what is due to review.
- Use these only when the question calls for it. You cannot change them; point to the Study Planner or Memory Coach for that.`,
  starters: [
    "Give me an overview and where to start",
    "Explain how DNS works like I am 12",
    "Quiz me to find out what I already know",
    "Teach me recursion by asking questions",
  ],
  tools: (context) => ({
    ...cardTools("show_quiz", "show_table", "show_steps"),
    ...readingTools(context.username),
    ...borrow(studyPlanner, context, ["study_roadmaps_list", "study_roadmap_get"]),
    ...borrow(memoryCoach, context, ["memory_sets_due", "memory_set_get"]),
  }),
  settings: [
    { key: "topic", label: "Topic", placeholder: "e.g. Quantum physics", maxLength: 300 },
    { key: "level", label: "Your level", placeholder: "e.g. beginner, intermediate, expert", maxLength: 100 },
    { key: "audience", label: "Explain it for", placeholder: "e.g. a 12-year-old, or a new nurse", maxLength: 200 },
    {
      key: "background",
      label: "Your background and goals",
      placeholder: "e.g. I know basic algebra and have an exam on Friday",
      maxLength: 2000,
      multiline: true,
    },
  ],
  followUps: [
    { label: "Simpler", message: "Explain that more simply." },
    { label: "Example", message: "Give me a concrete example of that." },
    { label: "Explain back", message: "Let me explain it back. I will try now, and you check it." },
    { label: "Quiz me", message: "Quiz me on what we just covered." },
  ],
  keyConcepts: true,
  memory: true,
  math: true,
  usesMasterSubject: true,
};
