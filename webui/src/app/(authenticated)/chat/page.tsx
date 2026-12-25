// src/app/(authenticated)/chat/page.tsx
import { redirect } from "next/navigation";
import { chatPath, type SearchParams } from "@/features/chat/lib/chat-modes";

export default async function ChatPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  // A link to an old tutor session.
  if (typeof params.session === "string") redirect(`/chat/tutor?session=${encodeURIComponent(params.session)}`);
  redirect(chatPath(params));
}
