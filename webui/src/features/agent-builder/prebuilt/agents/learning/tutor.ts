// src/features/agent-builder/prebuilt/agents/learning/tutor.ts
/**
 * The Tutor: the old Tutor Chat, the Explainer, Socratic, Conceptual Bridge and Reading Companion in one agent. Its id stays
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

/** The "How to teach" choices. The instructions name them, so change both together. */
export const TEACH_MODES = ["Explain", "Ask me questions", "Bridge two ideas", "From my PDF"];
/** In this mode nothing may give the answer away, including the key concepts under a reply. */
export const QUESTIONS_MODE = TEACH_MODES[1];

export const tutor: PrebuiltAgent = {
  id: "builtin-explainer",
  name: "Tutor",
  description: "Explains, questions you, bridges two ideas or teaches from your PDF, and quizzes you.",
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

How to teach. Follow the "How to teach" chat setting; if the message asks for another way, do that instead. With neither, explain.
- Explain: as above. For "simple" or Feynman: so a 12-year-old follows, no jargon, one vivid metaphor, then an "Imagine if..." scenario. Then offer to let them explain it back, and check it.
- Ask me questions (Socratic): do NOT give the answer. Ask one question at a time, one that tests an assumption, and build it on their last reply. When they are stuck give a small hint and say it is a hint. A sentence of feedback, then one question. When they reach the crux, ask them to state it in one sentence. Do not use show_quiz, other cards or explanations that give the answer away unless they ask to stop the questions.
- Bridge two ideas: a deep structural analogy between the topic and the second idea. In this order: the shared pattern in one sentence with 3 to 4 "part of A → part of B: why" lines; a 2 to 3 sentence story linking them; where it breaks (the most important way it misleads); one insight question; a transfer score from 1 to 5. Ask for the second idea if you do not have it.
- From my PDF: teach from their document with the reading_ tools. Find it with reading_list_documents, locate pages with reading_search, and answer only from pages you read, citing them like [p. 12]. Say which pages you used, and say when something comes from outside the document. Scanned pages may have no text.

The canvas, only when it is on and only for these two:
- Ask me questions: keep "What you have worked out" with the points the learner reached in their own words, and the open question. Use canvas_write to start it and canvas_edit to add. Never write the answer there.
- Bridge two ideas: put the whole bridge there as short sections, then say in one line what it is without repeating it.

If the learner gives material, ground your teaching in it.

Cards:
- To quiz the learner, call show_quiz (1 to 5 questions). Work out each answer first and check that no other option fits. Do not put the answers in your text.
- To compare things side by side, call show_table. For a process or a plan, call show_steps. For how things connect (branches, a sequence, a tree, a timeline), call show_diagram if you have it.
- ${CARD_RULE}

The learner's own material:
- Use the reading_ tools when they ask about their PDFs or highlights, and cite pages like [p. 12].
- Use study_roadmaps_list and study_roadmap_get for their roadmaps, and memory_sets_due and memory_set_get for what is due to review.
- Use these only when the question calls for it. You cannot change them; point to the Study Planner or Memory Coach for that.`,
  starters: [
    "Explain how DNS works like I am 12",
    "Teach me recursion by asking questions",
    "Bridge river deltas and urban traffic",
    "Quiz me on my latest PDF",
  ],
  tools: (context) => ({
    ...cardTools("show_quiz", "show_table", "show_steps"),
    ...readingTools(context.username),
    ...borrow(studyPlanner, context, ["study_roadmaps_list", "study_roadmap_get"]),
    ...borrow(memoryCoach, context, ["memory_sets_due", "memory_set_get"]),
  }),
  settings: [
    { key: "mode", label: "How to teach", options: TEACH_MODES, maxLength: 40 },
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
    { key: "bridge", label: "Second idea (to bridge with the topic)", placeholder: "e.g. Forest ecology", maxLength: 200 },
    { key: "context", label: "Material to teach from (optional)", placeholder: "Paste a short passage or notes", maxLength: 4000, multiline: true },
  ],
  followUps: [
    { label: "Simpler", message: "Explain that more simply." },
    { label: "Example", message: "Give me a concrete example of that." },
    { label: "Explain back", message: "Let me explain it back. I will try now, and you check it." },
    { label: "Quiz me", message: "Quiz me on what we just covered." },
    { label: "New angle", message: "Give me a different way to see this, such as a new analogy." },
  ],
  keyConcepts: true,
  canvas: true,
  diagram: true,
  memory: true,
  math: true,
  usesMasterSubject: true,
};
