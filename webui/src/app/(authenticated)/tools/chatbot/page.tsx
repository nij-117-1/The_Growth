// src/app/(authenticated)/tools/chatbot/page.tsx
/** The chatbot is now Chat. Old links keep working. */
import { redirect } from "next/navigation";
import { CHAT_HREF } from "@/features/chat/lib/chat-modes";

export default function ChatbotRedirect() {
  redirect(CHAT_HREF);
}
