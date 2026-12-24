// src/app/(authenticated)/agent-builder/chat/page.tsx
/** Agent chat is a mode of Chat. Old links keep working, with their query string. */
import { redirect } from "next/navigation";
import { chatModePath, type SearchParams } from "@/features/chat/lib/chat-modes";

export default async function AgentChatRedirect({ searchParams }: { searchParams: Promise<SearchParams> }) {
  redirect(chatModePath("agents", await searchParams));
}
