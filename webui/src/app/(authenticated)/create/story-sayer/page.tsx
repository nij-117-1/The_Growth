import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { loadThreadsAction } from "@/features/learning/story-sayer/actions/threads";
import { StartStoryForm } from "@/features/learning/story-sayer/components/StartStoryForm";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Story Sayer | Learning",
  description: "Remember topics as one connected story, with the facts and links kept exact.",
};

export default async function StorySayerPage() {
  const { threads, hasSubject, asOf } = await loadThreadsAction();
  const ordered = [...threads].sort((a, b) => Number(Date.parse(b.dueAt) <= asOf) - Number(Date.parse(a.dueAt) <= asOf));

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6">
      <SetPageTitle title="Story Sayer" />
      <header className="space-y-1">
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Story Sayer</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Learn a topic as a story, then keep adding topics to it. The facts and how they connect are kept beside the
          story, so you can check and recall them.
        </p>
      </header>
      {hasSubject ? (
        <StartStoryForm />
      ) : (
        <p className="rounded-lg border border-border p-4 text-sm">
          <Link href="/learning" className="font-medium text-primary underline">Choose a master subject</Link> to start a story.
        </p>
      )}
      <section className="space-y-3" aria-labelledby="your-stories">
        <h2 id="your-stories" className="font-semibold">Your stories</h2>
        {ordered.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border px-4 py-8 text-center">
            <BookOpen className="size-8 text-muted-foreground/50" aria-hidden />
            <p className="text-sm font-medium">No stories yet</p>
            <p className="max-w-sm text-sm text-muted-foreground">
              Start with FastAPI, then add Dependency Injection, Pydantic validation and async database sessions.
            </p>
          </div>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {ordered.map((thread) => (
              <li key={thread.id}>
                <Link href={`/learning/story-sayer/${thread.id}`} className="block h-full space-y-1 rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <span className="flex items-start justify-between gap-2">
                    <span className="min-w-0 break-words font-medium">{thread.title}</span>
                    {Date.parse(thread.dueAt) <= asOf && <Badge>Review due</Badge>}
                  </span>
                  <span className="block text-xs text-muted-foreground">{thread.chapters.map((c) => c.topic).join(" → ")}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
