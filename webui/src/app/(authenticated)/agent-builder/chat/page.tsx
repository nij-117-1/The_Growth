// src/app/(authenticated)/agent-builder/chat/page.tsx
/**
 * The chat has one home at /chat, which every user reaches from the dashboard and
 * the Agents area. This route stays so old links keep working: it forwards to /chat
 * and keeps the query string (agent and thread).
 */
import { redirect } from "next/navigation";

export default async function AgentChatRedirect({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(await searchParams)) {
    if (Array.isArray(value)) value.forEach((item) => params.append(key, item));
    else if (value !== undefined) params.set(key, value);
  }
  const query = params.toString();
  redirect(query ? `/chat?${query}` : "/chat");
}
