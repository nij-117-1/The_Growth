import { Suspense } from "react";
import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { getCurrentIdentity } from "@/features/ai/lib/llm";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import { listRoadmaps } from "@/features/learning/roadmap/lib/db";
import { summarizeLearned } from "@/features/learning/subtopic-lister/lib/learned";
import { loadTopicsForCurrentUser } from "@/features/learning/topic-suggestions/lib/store";
import { TopicsHubPage } from "@/features/learning/topic-suggestions/components/TopicsHubPage";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Next Topics | Learning",
  description: "Decide what to study next: saved topic suggestions, and subtopics from what you have learned.",
};

export default async function TopicSuggestionsPage() {
  const identity = await getCurrentIdentity();
  const scope = await getMasterSubjectScope(identity.username);
  const [topics, roadmaps] = await Promise.all([loadTopicsForCurrentUser(), listRoadmaps(identity.username, scope)]);

  return (
    <>
      <SetPageTitle title="Next Topics" />
      <Suspense fallback={null}>
        <TopicsHubPage topics={topics} learned={summarizeLearned(roadmaps)} />
      </Suspense>
    </>
  );
}
