import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { getCurrentIdentity } from "@/features/ai/lib/llm";
import { listRoadmaps } from "@/features/learning/roadmap/lib/db";
import { summarizeLearned } from "@/features/learning/subtopic-lister/lib/learned";
import { SubtopicLister } from "@/features/learning/subtopic-lister/components/SubtopicLister";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Subtopic Lister",
  description: "Suggest your next subtopics from what you have learned.",
};

export default async function SubtopicListerPage() {
  const identity = await getCurrentIdentity();
  const scope = await getMasterSubjectScope(identity.username);
  const learned = summarizeLearned(await listRoadmaps(identity.username, scope));

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6">
      <SetPageTitle title="Subtopic Lister" />
      <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Subtopic Lister</h1>
      <SubtopicLister learned={learned} />
    </div>
  );
}
