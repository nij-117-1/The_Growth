import { Suspense } from "react";
import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { getCurrentIdentity } from "@/features/ai/lib/llm";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import { listRoadmaps } from "@/features/learning/roadmap/lib/db";
import { summarizeLearned } from "@/features/learning/subtopic-lister/lib/learned";
import { loadTopicsForCurrentUser } from "@/features/learning/topic-suggestions/lib/store";
import { TopicsHubPage } from "@/features/learning/topic-suggestions/components/TopicsHubPage";
import { WhatToLearnNextFrame } from "@/features/learn/what-to-learn-next/components/WhatToLearnNextFrame";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const DESCRIPTION =
  "Keep a short list of topics to study, or break a topic you have learned into ordered pieces to study next.";

export const metadata: Metadata = {
  title: "Next Topics | What to learn next",
  description: DESCRIPTION,
};

export default async function TopicSuggestionsPage() {
  const identity = await getCurrentIdentity();
  const scope = await getMasterSubjectScope(identity.username);
  const [topics, roadmaps] = await Promise.all([loadTopicsForCurrentUser(), listRoadmaps(identity.username, scope)]);

  return (
    <>
      <SetPageTitle title="What to learn next" />
      <WhatToLearnNextFrame mode="next" description={DESCRIPTION}>
        <Suspense fallback={null}>
          <TopicsHubPage topics={topics} learned={summarizeLearned(roadmaps)} />
        </Suspense>
      </WhatToLearnNextFrame>
    </>
  );
}
