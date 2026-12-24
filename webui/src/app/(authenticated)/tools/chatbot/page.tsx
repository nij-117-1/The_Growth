// src/app/(authenticated)/tools/chatbot/page.tsx
/** The persona Chatbot is now a mode of Chat. Old links keep working, with their query string. */
import { redirect } from "next/navigation";
import { chatModePath, type SearchParams } from "@/features/chat/lib/chat-modes";

export default async function ChatbotRedirect({ searchParams }: { searchParams: Promise<SearchParams> }) {
  redirect(chatModePath("personas", await searchParams));
}
