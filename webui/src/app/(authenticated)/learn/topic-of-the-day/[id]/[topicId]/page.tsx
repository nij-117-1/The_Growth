import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { loadTopicLibraryForCurrentUser } from "@/features/learning/topic-of-the-day/lib/store";
import { TopicDetail } from "@/features/learning/topic-of-the-day/components/TopicDetail";
import { dailyDate } from "@/features/learning/topic-of-the-day/lib/daily";

export const dynamic = "force-dynamic";
export const revalidate = 0;

interface TopicDetailPageProps {
  params: Promise<{ id: string; topicId: string }>;
}

export default async function TopicDetailPage({ params }: TopicDetailPageProps) {
  const { id, topicId } = await params;
  const library = await loadTopicLibraryForCurrentUser();
  const topic = library.topics.find((item) => item.id === topicId && item.broadId === id);

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6">
      <SetPageTitle title={topic?.title || "Topic"} />
      <TopicDetail initialLibrary={library} broadId={id} topicId={topicId} today={dailyDate(new Date())} />
    </div>
  );
}
