import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { loadThreadAction } from "@/features/learning/story-sayer/actions/threads";
import { ThreadView } from "@/features/learning/story-sayer/components/ThreadView";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Story Sayer | Learning" };

export default async function StoryThreadPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { thread, asOf } = await loadThreadAction(id);
  if (!thread) notFound();
  return (
    <>
      <SetPageTitle title={thread.title} />
      <ThreadView key={thread.id} initial={thread} asOf={asOf} />
    </>
  );
}
