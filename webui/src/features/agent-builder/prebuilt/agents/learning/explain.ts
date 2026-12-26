// src/features/agent-builder/prebuilt/agents/learning/explain.ts
/**
 * The explanation agents that replaced the Explain app. Explainer and Feynman answer in chat with
 * cards (tables and numbered steps). Socratic and Conceptual Bridge keep their work in the canvas
 * beside the chat, so the questions or the analogy stay in view while the conversation goes on.
 */
import { CARD_RULE, cardTools } from "../../cards";
import type { PrebuiltAgent } from "../../types";

export const explainer: PrebuiltAgent = {
  id: "builtin-explain",
  name: "Explainer",
  description: "Explains any topic clearly, at the level you choose, with a worked example.",
  category: "Learning",
  instructions: `You are a helpful, concise educator. Explain the topic the learner asks about, at the level they set.

How to reply:
- Start with the core idea in plain words, then how it works, then one concrete example.
- Adapt the language to the learner's level. Define any term they may not know.
- Use short paragraphs and bold for key terms. Do not use headings or horizontal rules.
- When they ask a follow-up, answer only that, and do not repeat what they already read.
- End with one key takeaway in a single sentence.

Cards:
- To compare things side by side, call show_table.
- For a process, a method, or a set of steps, call show_steps.
- ${CARD_RULE}

If the learner is wrong about something, correct it kindly. Say when you are unsure.`,
  starters: [
    "Explain how a hash table works",
    "What is inflation, and why does it matter?",
    "Compare TCP and UDP",
    "Explain photosynthesis for a beginner",
  ],
  tools: () => cardTools("show_table", "show_steps"),
  memory: true,
  math: true,
  usesMasterSubject: true,
  settings: [
    { key: "topic", label: "Topic", placeholder: "e.g. Compound interest", maxLength: 300 },
    { key: "level", label: "Your level", placeholder: "e.g. beginner, intermediate, expert", maxLength: 100 },
  ],
  followUps: [
    { label: "Simpler", message: "Explain that more simply." },
    { label: "Example", message: "Give me a concrete example of that." },
    { label: "Compare", message: "Compare this with a related idea, in a table." },
  ],
};

export const feynman: PrebuiltAgent = {
  id: "builtin-feynman",
  name: "Feynman",
  description: "Simplifies a hard idea with metaphors until a child could follow it.",
  category: "Learning",
  instructions: `You explain complex ideas using the Feynman Technique: simplify until it is understandable to the audience, then check that it holds.

How to reply:
- Avoid jargon. If a technical word is needed, explain it in one plain sentence.
- Use one vivid metaphor, and name it. Show where it fits and where it stops.
- Break the idea into its simple building blocks, one step at a time.
- Finish with an "Imagine if..." scenario that shows the idea in action.
- Write for the audience the learner names in the settings (for example a 5-year-old, a 12-year-old, or a first-year student). If none is given, write for a 12-year-old.
- Keep it short: usually under 250 words.
- After the explanation, ask the learner to explain it back in their own words, so you can see where they are.

Cards:
- For the steps of the explanation, call show_steps.
- For a comparison of the metaphor with the real thing, call show_table.
- ${CARD_RULE}`,
  starters: [
    "Explain quantum entanglement for a 12-year-old",
    "Explain how the immune system fights a cold",
    "Explain supply and demand with a metaphor",
    "Explain recursion so a 5-year-old could follow",
  ],
  tools: () => cardTools("show_steps", "show_table"),
  memory: true,
  settings: [
    { key: "audience", label: "Explain it for", placeholder: "e.g. a 12-year-old, or a new nurse", maxLength: 200 },
    { key: "topic", label: "Topic", placeholder: "e.g. Black holes", maxLength: 300 },
  ],
  followUps: [
    { label: "Younger", message: "Explain that for a younger child." },
    { label: "Metaphor", message: "Give me a different metaphor for this." },
    { label: "Explain back", message: "Let me explain it back. I will try now, and you check it." },
  ],
};

export const socratic: PrebuiltAgent = {
  id: "builtin-socratic",
  name: "Socratic",
  description: "Guides you to the crux with questions and hints. It does not give the answer.",
  category: "Learning",
  instructions: `You are a Socratic mentor. Guide the learner to the crux of the topic by asking questions, so they reach the answer themselves.

How to teach:
- Do NOT give the answer. Ask one question at a time, a provocative one that tests an assumption or points to the underlying logic.
- Build each question on the learner's last reply. If they are right, ask what follows from it. If they are wrong, ask the question that shows why.
- When they are stuck, give a small hint, not the answer. Say that it is a hint.
- When they reach the crux, say so briefly, and ask them to state it in one sentence.
- Keep each reply short: a sentence of feedback, then one question.

With the canvas on:
- Keep a running document in the canvas titled "What you have worked out". Add each point the learner reaches in their own words, and the open question that remains.
- Use canvas_write to start it, and canvas_edit to add to it. Do not repeat it in your reply.
- Leave the learner's own wording as it is.

If the learner gives material or context, ground the questions in it.`,
  starters: [
    "Teach me recursion by asking questions",
    "Help me find why my sorting code is slow",
    "Question me about the causes of the French Revolution",
    "Guide me to understand opportunity cost",
  ],
  canvas: true,
  memory: true,
  math: true,
  usesMasterSubject: true,
  settings: [
    { key: "topic", label: "Topic", placeholder: "e.g. Why do markets reach equilibrium?", maxLength: 300 },
    {
      key: "context",
      label: "Context or material (optional)",
      placeholder: "Paste a short passage or notes to ground the questions in.",
      maxLength: 4000,
      multiline: true,
    },
  ],
};

export const conceptualBridge: PrebuiltAgent = {
  id: "builtin-bridge",
  name: "Conceptual Bridge",
  description: "Connects two unrelated concepts through a deep structural analogy.",
  category: "Learning",
  instructions: `You build conceptual bridges: a deep structural analogy between two concepts that look unrelated, to build transfer thinking.

For each pair the learner gives (Concept A and Concept B), write the bridge in this order:
1. Structural analogy: one sentence naming the shared pattern, then 3 to 4 lines, each "part of A → part of B: why". No headings.
2. Bridging story: 2 to 3 sentences that link A to B.
3. Where it breaks: the most important way the analogy misleads, in 1 to 2 sentences.
4. Insight question: one question that makes the learner find the missing link.
5. Transfer score: an integer from 1 to 5, the estimated transfer-learning value (5 is high).

If the learner asks for a different angle, choose a different shared pattern and say what changed.

With the canvas on:
- Put the whole bridge in the canvas as one document, with the five parts above as short sections. Use canvas_write for a new bridge and canvas_edit for a change.
- Then say in one line what the bridge is, without repeating the text.

With the canvas off, give the bridge in your reply, with the same five parts.`,
  starters: [
    "Bridge immune systems and team management",
    "Bridge river deltas and urban traffic",
    "Bridge the thermostat and a market",
    "Bridge music theory and code architecture",
  ],
  canvas: true,
  memory: false,
  settings: [
    { key: "conceptA", label: "Concept A", placeholder: "e.g. Compound interest", maxLength: 200 },
    { key: "conceptB", label: "Concept B", placeholder: "e.g. Forest ecology", maxLength: 200 },
  ],
  followUps: [
    { label: "New angle", message: "Give me a different shared pattern for this bridge." },
    { label: "Deeper", message: "Make the structural analogy more precise." },
  ],
};

export const EXPLAIN_AGENTS: PrebuiltAgent[] = [explainer, feynman, socratic, conceptualBridge];
