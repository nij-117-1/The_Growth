// src/app/(authenticated)/learning/tutor-chat/page.tsx
/** Tutor Chat is now a mode of Chat. Old links keep working, with their query string. */
import { redirect } from "next/navigation";
import { chatModePath, type SearchParams } from "@/features/chat/lib/chat-modes";

export default async function TutorChatRedirect({ searchParams }: { searchParams: Promise<SearchParams> }) {
  redirect(chatModePath("tutor", await searchParams));
}
