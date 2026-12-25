// src/features/chat/lib/chat-modes.ts
/**
 * The one Chat app, and the URLs that used to hold other chats. Client-safe.
 * Tutor Chat and persona chat are now agents in it.
 */
export const CHAT_HREF = "/chat/agents";

/** The Tutor agent, which replaced Tutor Chat. */
export const TUTOR_HREF = `${CHAT_HREF}?agent=builtin-explainer`;

/** Old chat pages. They redirect, so directory lists must not offer them as separate tools. */
export const LEGACY_CHAT_HREFS: ReadonlySet<string> = new Set(["/tools/chatbot", "/learning/tutor-chat"]);

export type SearchParams = Record<string, string | string[] | undefined>;

/** The chat URL with the incoming query string kept. */
export function chatPath(searchParams: SearchParams): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(searchParams)) {
    if (Array.isArray(value)) value.forEach((item) => params.append(key, item));
    else if (value !== undefined) params.set(key, value);
  }
  const query = params.toString();
  return query ? `${CHAT_HREF}?${query}` : CHAT_HREF;
}
