"use client";
// src/features/learning/topic-of-the-day/components/TopicDetail.tsx
/** One saved topic on its own page. Today's task leads, then the reading parts. Delete is in the header. */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { ArrowLeft, BookOpen, FlaskConical, Lightbulb, ListChecks, MessageCircleQuestion, Target, Trash2, type LucideIcon, ChevronDown } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { deleteTopicsAction } from "../actions";
import { findBroadTopic } from "../lib/library";
import type { SavedTopic, TopicLibrary } from "../types";
import { useScopedLibrary } from "../hooks/useScopedLibrary";
import { EmptyState } from "./EmptyState";

export function TopicDetail({
  initialLibrary,
  broadId,
  topicId,
}: {
  initialLibrary: TopicLibrary;
  broadId: string;
  topicId: string;
}) {
  const router = useRouter();
  const { library, activeId, loaded } = useScopedLibrary(initialLibrary);
  const broad = findBroadTopic(library, broadId);
  const topic = library.topics.find((item) => item.id === topicId && item.broadId === broadId);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const backHref = `/learning/topic-of-the-day/${broadId}`;

  if (loaded && !activeId) {
    return <EmptyState title="No master subject chosen" hint="Choose a master subject on the Learning page." />;
  }

  if (!topic) {
    return (
      <div className="space-y-4">
        <EmptyState title="Topic not found" hint="It may have been deleted. Go back to the list." />
        <Link href={broad ? backHref : "/learning/topic-of-the-day"} className={cn(buttonVariants({ variant: "outline" }), "h-11")}>
          <ArrowLeft className="size-4" />
          Back
        </Link>
      </div>
    );
  }

  function deleteTopic(target: SavedTopic) {
    startTransition(async () => {
      const result = await deleteTopicsAction([target.id]);
      setConfirmOpen(false);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(`Deleted topic ${target.title || "Untitled topic"}.`);
      router.push(backHref);
    });
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Link href={backHref} className={cn(buttonVariants({ variant: "ghost" }), "h-11 sm:h-8")}>
          <ArrowLeft className="size-4" />
          Back
        </Link>
        <Button
          variant="ghost"
          size="icon"
          className="size-11 sm:size-8"
          aria-label={`Delete topic ${topic.title || "Untitled topic"}`}
          disabled={pending}
          onClick={() => setConfirmOpen(true)}
        >
          <Trash2 className="size-4 text-destructive" />
        </Button>
      </div>

      <h1 className="text-xl font-semibold sm:text-2xl">{topic.title || "Untitled topic"}</h1>

      <Card className="gap-3 p-5">
        {[topic.focus, topic.date].filter(Boolean).length > 0 ? (
          <p className="text-xs text-muted-foreground">{[topic.focus, topic.date].filter(Boolean).join(" · ")}</p>
        ) : null}
        <TopicPart icon={Target} title="Try it today" content={topic.tryToday} />
      </Card>

      <TopicPart icon={Lightbulb} title="Why it matters" content={topic.whyItMatters} />
      <TopicPart icon={ListChecks} title="Key ideas" content={topic.keyIdeas.map((idea) => `- ${idea}`).join("\n")} />
      <TopicPart icon={BookOpen} title="Explained" content={topic.explanation} />
      <TopicPart icon={FlaskConical} title="Worked example" content={topic.workedExample} />
      <TopicPart icon={MessageCircleQuestion} title="Think about" content={topic.starterQuestion} />

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this topic?</AlertDialogTitle>
            <AlertDialogDescription>This topic will be removed. This cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => deleteTopic(topic)} disabled={pending} className="bg-destructive text-white hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function TopicPart({ icon: Icon, title, content }: { icon: LucideIcon; title: string; content: string }) {
  if (content.trim() === "") return null;
  return (
    <details open className="group space-y-2 rounded-lg">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded text-base font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <Icon className="size-4 text-muted-foreground" />
        {title}
        <ChevronDown className="ml-auto size-4 text-muted-foreground transition-transform group-open:rotate-180" />
      </summary>
      <div className="max-w-[75ch]">
        <MarkdownContent content={content} />
      </div>
    </details>
  );
}
