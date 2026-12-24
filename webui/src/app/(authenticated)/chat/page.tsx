// src/app/(authenticated)/chat/page.tsx
/**
 * Plain /chat picks a mode: the one a deep link belongs to, else the last one used.
 */
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { CHAT_MODE_COOKIE, chatModePath, isChatMode, type ChatMode, type SearchParams } from "@/features/chat/lib/chat-modes";

export default async function ChatPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const last = (await cookies()).get(CHAT_MODE_COOKIE)?.value;
  let mode: ChatMode = isChatMode(last) ? last : "agents";
  if (params.agent !== undefined || params.thread !== undefined) mode = "agents";
  else if (params.session !== undefined) mode = "tutor";
  redirect(chatModePath(mode, params));
}
