// src/features/chat/lib/chat-modes.ts
/**
 * The modes of the one Chat app, and the URLs that used to hold them. Client-safe.
 */
export const CHAT_MODES = [
  { id: "agents", label: "Agents", href: "/chat/agents" },
  { id: "personas", label: "Personas", href: "/chat/personas" },
] as const;

export type ChatMode = (typeof CHAT_MODES)[number]["id"];

/** The Tutor agent, which replaced Tutor Chat. */
export const TUTOR_HREF = "/chat/agents?agent=builtin-explainer";

/** Remembers the last mode, so plain /chat reopens it. */
export const CHAT_MODE_COOKIE = "chat_mode";

export function isChatMode(value: string | undefined): value is ChatMode {
  return CHAT_MODES.some((mode) => mode.id === value);
}

/** Old chat pages. They redirect, so directory lists must not offer them as separate tools. */
export const LEGACY_CHAT_HREFS: ReadonlySet<string> = new Set(["/tools/chatbot", "/learning/tutor-chat"]);

export type SearchParams = Record<string, string | string[] | undefined>;

/** The mode's URL with the incoming query string kept. */
export function chatModePath(mode: ChatMode, searchParams: SearchParams): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(searchParams)) {
    if (Array.isArray(value)) value.forEach((item) => params.append(key, item));
    else if (value !== undefined) params.set(key, value);
  }
  const query = params.toString();
  return query ? `/chat/${mode}?${query}` : `/chat/${mode}`;
}
