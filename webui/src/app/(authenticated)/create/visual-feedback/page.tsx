import { Metadata } from "next";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { VisualFeedbackPage } from "@/features/practice/visual-feedback/components/VisualFeedbackPage";
import { readEntries } from "@/features/practice/visual-feedback/lib/store";

export const metadata: Metadata = {
  title: "Visual Feedback | Practice",
  description: "Photograph your practice, get the next thing to fix and a drill, then retake it to check.",
};

export default async function VisualFeedbackRoutePage() {
  const identity = await validateIdentity();
  const scope = await getMasterSubjectScope(identity.username);
  const entries = await readEntries(identity.username, scope);
  return (
    <>
      <SetPageTitle title="Visual Feedback" />
      <VisualFeedbackPage
        initial={{
          entries,
          subjectName: scope.subject?.name ?? null,
          kind: scope.subject?.kind ?? "knowledge",
          defaultLevel: scope.subject?.profile.level ?? "beginner",
        }}
      />
    </>
  );
}
