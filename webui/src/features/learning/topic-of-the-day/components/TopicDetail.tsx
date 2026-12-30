"use client";
// src/features/learning/topic-of-the-day/components/TopicDetail.tsx
/**
 * One saved topic on its own page. Today's task leads, then the reading parts.
 * Header: back, delete. Actions: mark the task done, edit the focus, regenerate as a new topic.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { ArrowLeft, BookOpen, FlaskConical, Lightbulb, ListChecks, MessageCircleQuestion, Pencil, RefreshCw, Target, Trash2, type LucideIcon, ChevronDown } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { VoiceInput } from "@/features/voice";
import { deleteTopicsAction, generateTopicOfTheDayAction, updateTopicFocusAction } from "../actions";
import { MapThisButton } from "@/features/learning/knowledge-map/components/MapThisButton";
import { findBroadTopic } from "../lib/library";
import { TOPIC_OF_THE_DAY_DEFAULTS, TOPIC_OF_THE_DAY_LIMITS } from "../options";
import type { SavedTopic, TopicLibrary } from "../types";
import { useCancellableAction } from "../hooks/useCancellableAction";
import { useScopedLibrary } from "../hooks/useScopedLibrary";
import { DoneCheckbox } from "./DoneCheckbox";
import { StudyLabel } from "./StudyLabel";
import { LoadingState } from "@/features/common/components/states";
import { EmptyState } from "./EmptyState";

const CANCELLED_NOTICE =
  "Stopped waiting. The AI may still finish and save a new topic under this broader topic. Nothing from it is shown here; check the broader topic's list.";

export function TopicDetail({
  initialLibrary,
  broadId,
  topicId,
  today,
}: {
  initialLibrary: TopicLibrary;
  broadId: string;
  topicId: string;
  /** Today's date as YYYY-MM-DD, from the server. */
  today: string;
}) {
  const router = useRouter();
  const { library, setLibrary, activeId, loaded } = useScopedLibrary(initialLibrary);
  const broad = findBroadTopic(library, broadId);
  const topic = library.topics.find((item) => item.id === topicId && item.broadId === broadId);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [focusDraft, setFocusDraft] = useState("");
  const [focusSaving, setFocusSaving] = useState(false);
  const [focusError, setFocusError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const { running: regenerating, run, cancel } = useCancellableAction();
  const backHref = `/learn/topic-of-the-day/${broadId}`;

  if (loaded && !activeId) {
    return <EmptyState title="No master subject chosen" hint="Choose a master subject on the Learn page." />;
  }

  // Until the subject state has loaded, a missing topic may just be an empty first render.
  if (!topic && !loaded) return <LoadingState label="Loading this topic…" />;

  if (!topic) {
    return (
      <div className="space-y-4">
        <EmptyState title="Topic not found" hint="It may have been deleted. Go back to the list." />
        <Link href={broad ? backHref : "/learn/topic-of-the-day"} className={cn(buttonVariants({ variant: "outline" }), "h-11")}>
          <ArrowLeft className="size-4" />
          Back
        </Link>
      </div>
    );
  }

  async function deleteTopic(target: SavedTopic) {
    setDeleting(true);
    const result = await deleteTopicsAction([target.id]);
    setDeleting(false);
    setConfirmOpen(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success(`Deleted topic ${target.title || "Untitled topic"}.`);
    router.push(backHref);
  }

  function openEdit(target: SavedTopic) {
    setFocusDraft(target.focus);
    setFocusError(null);
    setEditOpen(true);
  }

  async function saveFocus(event: FormEvent<HTMLFormElement>, target: SavedTopic) {
    event.preventDefault();
    setFocusSaving(true);
    setFocusError(null);
    const result = await updateTopicFocusAction(target.id, focusDraft);
    setFocusSaving(false);
    if (!result.ok) {
      setFocusError(result.error);
      return;
    }
    setLibrary(result.data);
    setEditOpen(false);
    toast.success("Focus updated.");
  }

  // Regenerate keeps this topic and saves a new one for the same broader topic, with the same focus and level.
  async function regenerate(target: SavedTopic) {
    setNotice(null);
    const outcome = await run(() =>
      generateTopicOfTheDayAction(broadId, {
        focus: target.focus,
        level: target.level ?? TOPIC_OF_THE_DAY_DEFAULTS.level,
        context: "",
        customInstructions: "",
      }),
    ).catch(() => null);
    if (!outcome) {
      toast.error("Could not reach the server. Try again.");
      return;
    }
    if (outcome.status === "cancelled") {
      setNotice(CANCELLED_NOTICE);
      return;
    }
    if (!outcome.value.ok) {
      toast.error(outcome.value.error);
      return;
    }
    toast.success("New topic saved. The earlier topic is kept.");
    router.push(`${backHref}/${outcome.value.data.id}`);
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 max-md:flex max-md:flex-col max-md:gap-4 max-md:space-y-0">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold sm:text-2xl">{topic.title || "Untitled topic"}</h1>
        <p className="text-xs text-muted-foreground">AI-generated. Check important facts in a trusted source before you rely on them.</p>
      </div>

      <div className="flex items-center justify-between gap-3">
        <Link href={backHref} className={cn(buttonVariants({ variant: "ghost" }), "h-11 sm:h-11 md:h-8")}>
          <ArrowLeft className="size-4" />
          Back
        </Link>
        <Button
          variant="ghost"
          size="icon"
          className="size-11 md:size-8"
          aria-label={`Delete topic ${topic.title || "Untitled topic"}`}
          disabled={deleting}
          onClick={() => setConfirmOpen(true)}
        >
          <Trash2 className="size-4 text-destructive" />
        </Button>
      </div>

      {topic.date === today ? (
        <Card className="gap-2 border-primary/30 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <StudyLabel done={topic.doneAt !== undefined} />
            <Link href="/learn/topic-of-the-day" className="text-sm font-medium text-primary underline-offset-4 hover:underline">
              Back to today&apos;s list
            </Link>
          </div>
          <p className="text-sm text-muted-foreground">
            {topic.doneAt !== undefined
              ? "You marked this studied today. It stays on today's list until tomorrow."
              : "This is today's topic. Study it today, then mark it done. It is on today's list."}
          </p>
        </Card>
      ) : null}

      <Card className="gap-3 p-5">
        {[topic.focus, topic.date].filter(Boolean).length > 0 ? (
          <p className="text-xs text-muted-foreground">{[topic.focus, topic.date].filter(Boolean).join(" · ")}</p>
        ) : null}
        <TopicPart icon={Target} title="Try it today" content={topic.tryToday} defaultOpen />
        <DoneCheckbox topic={topic} onChanged={setLibrary} id={`topic-done-${topic.id}`} />
      </Card>

      <div className="flex flex-wrap items-center gap-2 max-md:order-1 max-md:grid max-md:grid-cols-1 max-md:border-t max-md:pt-4">
        <Button variant="outline" className="h-11 sm:h-11 md:h-8" onClick={() => openEdit(topic)} disabled={regenerating}>
          <Pencil className="size-4" />
          Edit focus
        </Button>
        <MapThisButton source={{ module: "topic-of-the-day", id: topic.id }} disabled={regenerating} />
        {regenerating ? (
          <Button variant="outline" className="h-11 sm:h-11 md:h-8" onClick={cancel}>
            Cancel
          </Button>
        ) : (
          <Button variant="outline" className="h-11 sm:h-11 md:h-8" onClick={() => void regenerate(topic)}>
            <RefreshCw className="size-4" />
            Get another topic
          </Button>
        )}
      </div>
      <p role="status" className="text-sm text-muted-foreground max-md:order-1 max-md:empty:sr-only">
        {regenerating ? "Choosing a new topic. This can take a little while." : notice}
      </p>

      <TopicPart icon={Lightbulb} title="Why it matters" content={topic.whyItMatters} />
      <TopicPart icon={ListChecks} title="Key ideas" content={topic.keyIdeas.map((idea) => `- ${idea}`).join("\n")} />
      <TopicPart icon={BookOpen} title="Explained" content={topic.explanation} defaultOpen />
      <TopicPart icon={FlaskConical} title="Worked example" content={topic.workedExample} />
      <TopicPart icon={MessageCircleQuestion} title="Think about" content={topic.starterQuestion} />

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <form onSubmit={(event) => void saveFocus(event, topic)} className="space-y-4">
            <DialogHeader>
              <DialogTitle>Edit focus</DialogTitle>
              <DialogDescription>Only the focus text changes. The topic content stays as it is.</DialogDescription>
            </DialogHeader>
            <div className="space-y-2">
              <Label htmlFor="topic-focus-edit">Focus</Label>
              <VoiceInput
                id="topic-focus-edit"
                className="h-11 sm:h-11 md:h-8"
                value={focusDraft}
                placeholder="e.g. Cell division"
                maxLength={TOPIC_OF_THE_DAY_LIMITS.focus}
                aria-invalid={focusError ? true : undefined}
                aria-describedby={focusError ? "topic-focus-error" : undefined}
                disabled={focusSaving}
                onChange={(event) => {
                  setFocusDraft(event.target.value);
                  setFocusError(null);
                }}
              />
              {focusError ? (
                <p id="topic-focus-error" role="alert" className="text-sm text-destructive">
                  {focusError}
                </p>
              ) : null}
            </div>
            <DialogFooter>
              <Button type="submit" className="h-11 sm:h-11 md:h-8" disabled={focusSaving}>
                {focusSaving ? "Saving…" : "Save focus"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this topic?</AlertDialogTitle>
            <AlertDialogDescription>{`"${topic.title || "Untitled topic"}" will be removed. This cannot be undone.`}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="max-md:h-11">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => void deleteTopic(topic)} disabled={deleting} className="bg-destructive text-destructive-foreground hover:bg-destructive/90 max-md:h-11">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function TopicPart({ icon: Icon, title, content, defaultOpen = false }: { icon: LucideIcon; title: string; content: string; defaultOpen?: boolean }) {
  if (content.trim() === "") return null;
  return (
    <details open={defaultOpen} className="group space-y-2 rounded-lg">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded text-base font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <Icon className="size-4 text-muted-foreground" />
        {title}
        <ChevronDown className="ml-auto size-4 text-muted-foreground transition-transform group-open:rotate-180 motion-reduce:transition-none" />
      </summary>
      <div className="max-w-[75ch]">
        <MarkdownContent content={content} />
      </div>
    </details>
  );
}
