// src/app/(authenticated)/learning/tutor-chat/page.tsx
/** Tutor Chat is now the Tutor agent. Old links keep working, with their query string. */
import { redirect } from "next/navigation";
import type { SearchParams } from "@/features/chat/lib/chat-modes";

export default async function TutorChatRedirect({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const { session } = await searchParams;
  redirect(typeof session === "string" ? `/chat/tutor?session=${encodeURIComponent(session)}` : "/chat/tutor");
}
