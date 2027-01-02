/**
 * Prebuilt agents that were merged into another one. Their definitions stay in the registry so
 * old chats still open (read-only), but they are not listed or offered anywhere. Client-safe and pure.
 */
export const REPLACED_AGENTS: Readonly<Record<string, { id: string; name: string }>> = {
  "builtin-explain": { id: "builtin-explainer", name: "Tutor" },
  "builtin-feynman": { id: "builtin-explainer", name: "Tutor" },
  "builtin-writing-assistant": { id: "builtin-writer", name: "Writer" },
  "builtin-socratic": { id: "builtin-explainer", name: "Tutor" },
  "builtin-bridge": { id: "builtin-explainer", name: "Tutor" },
  "builtin-reading-companion": { id: "builtin-explainer", name: "Tutor" },
  "builtin-social-posts": { id: "builtin-writer", name: "Writer" },
  "builtin-creative-assets": { id: "builtin-writer", name: "Writer" },
  "builtin-story-time": { id: "builtin-language-tutor", name: "Language Tutor" },
};

export const isReplaced = (agentId: string): boolean => Object.hasOwn(REPLACED_AGENTS, agentId);
