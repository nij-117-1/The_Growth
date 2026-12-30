import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, Brain, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/features/common/components/page-header";
import { EmptyState } from "@/features/common/components/states";
import { loadThreadsAction } from "@/features/learning/story-sayer/actions/threads";
import { StartStoryForm } from "@/features/learning/story-sayer/components/StartStoryForm";
import { dueThreads } from "@/features/learning/story-sayer/lib/threads";
import { formatInterval } from "@/features/learning/memory-revision/lib/scheduler";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Story Sayer | Learning",
  description: "Remember topics as one connected story, with the facts and links kept exact.",
};

const DAY_MS = 86_400_000;

// Adopted design (design-lab, 2026-12-30). Differs on purpose: the page opens on what is due and on the
// user's own stories, and the start form folds away once there are stories. Each story card shows its
// review state, so the next step is one tap away on a phone too.
export default async function StorySayerPage() {
  const { threads, hasSubject, asOf } = await loadThreadsAction();
  const due = dueThreads(threads, asOf);
  const ordered = [...threads].sort((a, b) => Date.parse(a.dueAt) - Date.parse(b.dueAt));
  const hasStories = threads.length > 0;

  const start = hasSubject ? (
    <StartStoryForm />
  ) : (
    <p className="rounded-lg border border-border p-4 text-sm">
      <Link href="/learn" className="font-medium text-primary underline">Choose a master subject</Link> to start a story.
    </p>
  );

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6">
      <SetPageTitle title="Story Sayer" />
      <PageHeader
        icon={BookOpen}
        title="Story Sayer"
        description="Learn a topic as a story, then keep adding topics to it. The facts and how they connect sit beside the story, so you can check and recall them."
      />

      {!hasStories && start}

      {due.length > 0 && (
        <section aria-labelledby="due-now" className="space-y-3 rounded-xl border border-primary/30 bg-primary/5 p-4">
          <h2 id="due-now" className="font-semibold">Due for review</h2>
          <ul className="space-y-2">
            {due.slice(0, 3).map((thread) => (
              <li key={thread.id} className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <span className="min-w-0 break-words text-sm font-medium">{thread.title}</span>
                <Button asChild className="h-11 w-full sm:w-auto sm:h-9 gap-2">
                  <Link href={`/create/story-sayer/${thread.id}?tab=recall`}>
                    <Brain className="size-4" aria-hidden /> Recall now
                  </Link>
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="space-y-3" aria-labelledby="your-stories">
        <h2 id="your-stories" className="font-semibold">Your stories</h2>
        {!hasStories ? (
          <EmptyState icon={BookOpen} title="No stories yet">
            Start with FastAPI, then add Dependency Injection, Pydantic validation and async database sessions.
          </EmptyState>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {ordered.map((thread) => {
              const isDue = Date.parse(thread.dueAt) <= asOf;
              return (
                <li key={thread.id}>
                  <Link href={`/create/story-sayer/${thread.id}`} className="block h-full min-h-11 space-y-1 rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                    <span className="flex items-start justify-between gap-2">
                      <span className="min-w-0 break-words font-medium">{thread.title}</span>
                      {isDue && <Badge>Review due</Badge>}
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      {thread.chapters.length} {thread.chapters.length === 1 ? "chapter" : "chapters"}
                      {" · "}
                      {isDue ? "Recall it today" : `Next review in ${formatInterval((Date.parse(thread.dueAt) - asOf) / DAY_MS)}`}
                    </span>
                    <span className="block break-words text-xs text-muted-foreground">{thread.chapters.map((c) => c.topic).join(" → ")}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {hasStories && (
        <details className="group">
          <summary className="flex min-h-11 cursor-pointer items-center gap-2 py-2 font-semibold">
            <Plus className="size-4 text-primary" aria-hidden /> Start a new story
          </summary>
          <div className="pt-3">{start}</div>
        </details>
      )}
    </div>
  );
}
