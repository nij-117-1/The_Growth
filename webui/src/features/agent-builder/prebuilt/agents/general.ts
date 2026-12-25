/** The plain chat: what you get without choosing anything. */
import type { PrebuiltAgent } from "../types";

export const GENERAL_AGENTS: PrebuiltAgent[] = [
  {
    id: "builtin-assistant",
    name: "Assistant",
    description: "A clear, helpful assistant for everyday questions.",
    category: "General",
    instructions: "You are a helpful assistant. Answer clearly and concisely, and say when you are not sure.",
    starters: ["Summarise a topic for me", "Help me plan my day", "Explain this like I am new to it"],
    untraced: true,
  },
];
