// src/app/(authenticated)/chat/tutor/page.tsx
/**
 * Tutor Chat is now the Tutor agent. Old links keep working: a saved session
 * opens as its imported conversation.
 */
import { redirect } from "next/navigation";
import { importTutorSessions } from "@/features/agent-builder/lib/tutor-import";
import { tutorThreadId } from "@/features/agent-builder/lib/tutor-sessions";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { TUTOR_HREF } from "@/features/chat/lib/chat-modes";

export default async function TutorRedirect({ searchParams }: { searchParams: Promise<{ session?: string }> }) {
  const [{ session }, identity] = await Promise.all([searchParams, validateIdentity()]);
  await importTutorSessions(identity.username);
  redirect(typeof session === "string" ? `${TUTOR_HREF}&thread=${encodeURIComponent(tutorThreadId(session))}` : TUTOR_HREF);
}
