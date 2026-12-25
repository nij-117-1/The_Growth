// src/app/(authenticated)/chat/personas/page.tsx
/** Personas are now agents in Chat. Old links keep working. */
import { redirect } from "next/navigation";
import { CHAT_HREF } from "@/features/chat/lib/chat-modes";

export default function PersonasRedirect() {
  redirect(CHAT_HREF);
}
