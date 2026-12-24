import { Suspense } from "react";
import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { listSessionsAction } from "@/features/learning/tutor-chat/actions/sessions";
import { TutorChatPage } from "@/features/learning/tutor-chat/components/pages/TutorChatPage";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Tutor Chat | Learning",
  description: "Learn one topic over many turns, with the key concepts listed under each reply.",
};

export default async function TutorChatRoutePage() {
  const sessions = await listSessionsAction();
  // A server component renders once per request, so reading the clock here is stable.
  // eslint-disable-next-line react-hooks/purity
  const asOf = Date.now();
  return (
    <>
      <SetPageTitle title="Tutor Chat" />
      <Suspense fallback={null}>
        <TutorChatPage initialSessions={sessions} asOf={asOf} />
      </Suspense>
    </>
  );
}
