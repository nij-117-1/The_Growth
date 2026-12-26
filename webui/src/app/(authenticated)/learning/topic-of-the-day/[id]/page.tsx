import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { loadTopicLibraryForCurrentUser } from "@/features/learning/topic-of-the-day/lib/store";
import { BroadTopicView } from "@/features/learning/topic-of-the-day/components/BroadTopicView";
import { dailyDate } from "@/features/learning/topic-of-the-day/lib/daily";

export const dynamic = "force-dynamic";
export const revalidate = 0;

interface BroadTopicPageProps {
  params: Promise<{ id: string }>;
}

export default async function BroadTopicPage({ params }: BroadTopicPageProps) {
  const { id } = await params;
  const library = await loadTopicLibraryForCurrentUser();
  const broad = library.broadTopics.find((item) => item.id === id);
  const today = dailyDate(new Date());

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6">
      <SetPageTitle title={broad?.name ?? "Topic of the Day"} />
      <BroadTopicView initialLibrary={library} broadId={id} today={today} />
    </div>
  );
}
