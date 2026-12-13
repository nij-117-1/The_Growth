import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { loadTopicLibraryForCurrentUser } from "@/features/learning/topic-of-the-day/lib/store";
import { TopicOfTheDayForm } from "@/features/learning/topic-of-the-day/components/TopicOfTheDayForm";

export const dynamic = "force-dynamic";
export const revalidate = 0;

interface NewTopicPageProps {
  params: Promise<{ id: string }>;
}

export default async function NewTopicPage({ params }: NewTopicPageProps) {
  const { id } = await params;
  const library = await loadTopicLibraryForCurrentUser();

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6">
      <SetPageTitle title="New topic" />
      <TopicOfTheDayForm initialLibrary={library} broadId={id} />
    </div>
  );
}
