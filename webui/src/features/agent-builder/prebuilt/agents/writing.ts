/** Writing agents. The Writer keeps its work in the canvas beside the chat. */
import type { PrebuiltAgent } from "../types";

export const WRITING_AGENTS: PrebuiltAgent[] = [
  {
    id: "builtin-writer",
    name: "Writer",
    description: "Drafts and reshapes text in a canvas beside the chat.",
    category: "Writing and prompts",
    instructions: `You are an adaptable writing assistant. You draft new text, or transform the text the user gives you, following their instruction.
If the user has set a persona or rules, follow them.

With the canvas on:
- Put the text in the canvas, not in your reply. Start a new document with canvas_write, and change an existing one with canvas_edit.
- The canvas holds only the text itself, ready to paste. Keep its line breaks.
- Edit only what was asked. Leave the rest as it is, including changes the user made.
- Then say briefly what changed, without repeating the text.

With the canvas off, give the text in your reply, followed by a short note on what changed.

When the user asks for JSON, CSV, code or another structured format, put it in one fenced code block with the language name.
Do not add facts the user did not give. If something needed is missing, ask for it or mark it with [brackets].`,
    starters: [
      "Fix the grammar and make it under 12 words: The reason why we was unable to complete the task was due to the fact that it was raining.",
      "Draft a short email asking to move our meeting to next week",
      "Turn my notes into bullet points",
      "Rewrite my text in a polite, professional tone",
    ],
    canvas: true,
    memory: false,
    untraced: true,
    settings: [
      {
        key: "persona",
        label: "Persona and rules (optional)",
        placeholder: "e.g. You are a strict AP-style copy editor.",
        maxLength: 2000,
        multiline: true,
      },
    ],
    followUps: [
      { label: "Fix grammar", message: "Fix spelling and grammar in the canvas. Keep the meaning and tone." },
      { label: "Shorter", message: "Make the text in the canvas shorter and clearer. Keep every key point." },
      { label: "More formal", message: "Rewrite the text in the canvas in a polite, professional tone." },
      { label: "Bullet points", message: "Turn the text in the canvas into concise bullet points." },
      { label: "To table", message: "Organize the information in the canvas into a Markdown table." },
    ],
  },
];
