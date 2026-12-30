/** One story: chapter list and "add topic" on the side, the story and its views in the middle. */
"use client";

import { useRef, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Brain, CornerDownRight, Loader2, Plus, RotateCcw, Trash2, Undo2 } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import type { ActionResult } from "@/features/learning/memory-helper/lib/action-result";
import { formatInterval, type Grade } from "@/features/learning/memory-revision/lib/scheduler";
import { addChapterAction, deleteThreadAction, gradeThreadAction, removeLastChapterAction, rewriteLastChapterAction } from "../actions/threads";
import { threadMarkdown } from "../lib/ledger";
import type { ThreadTab } from "../lib/threads";
import { MAX_CHAPTERS, MAX_NOTES, MAX_TOPIC, type StoryThread } from "../types";
import { AiNote } from "./AiNote";
import { CruxPanel, DotsPanel, RecallPanel } from "./Panels";

const NEW_TOPIC = "new";
const DAY_MS = 86_400_000;

// Adopted design (design-lab, 2026-12-30). Differs on purpose: the review state and a "Recall now" action sit in
// the header, and a link can open the Recall tab directly. The add-topic form stays in the side column on desktop.
export function ThreadView({ initial, asOf: loadedAt, initialTab = "story" }: { initial: StoryThread; asOf: number; initialTab?: ThreadTab }) {
  const router = useRouter();
  const [thread, setThread] = useState(initial);
  const [asOf, setAsOf] = useState(loadedAt);
  const [tab, setTab] = useState<string>(initialTab);
  const [topic, setTopic] = useState("");
  const [notes, setNotes] = useState("");
  const [parent, setParent] = useState(NEW_TOPIC);
  const [correction, setCorrection] = useState("");
  const [working, setWorking] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [pending, startTransition] = useTransition();
  const topicRef = useRef<HTMLInputElement>(null);

  const last = thread.chapters[thread.chapters.length - 1];
  const full = thread.chapters.length >= MAX_CHAPTERS;

  function run<T>(label: string, action: () => Promise<ActionResult<T>>, done: (data: T) => void) {
    setError(null);
    setNotice("");
    setWorking(label);
    startTransition(async () => {
      try {
        const result = await action();
        if (result.ok) done(result.data);
        else setError(result.error);
      } catch {
        setError("Could not reach the server. Your input is kept, so try again.");
      }
      setWorking(null);
    });
  }

  function showChapter(next: StoryThread, message: string) {
    setThread(next);
    setTab("story");
    setNotice(message);
    const id = next.chapters[next.chapters.length - 1].id;
    window.setTimeout(() => document.getElementById(`chapter-${id}`)?.scrollIntoView({ block: "start" }), 50);
  }

  function add(event: FormEvent) {
    event.preventDefault();
    run(`Weaving “${topic}” into the story…`, () => addChapterAction(thread.id, { topic, notes, parentId: parent === NEW_TOPIC ? null : parent }), (next) => {
      setTopic("");
      setNotes("");
      setParent(NEW_TOPIC);
      showChapter(next, "New chapter added.");
    });
  }

  function suggest(suggestion: string, parentId: string) {
    setTopic(suggestion);
    setParent(parentId);
    topicRef.current?.focus();
  }

  function grade(value: Grade) {
    run("Saving your review…", () => gradeThreadAction(thread.id, value), ({ thread: next, early }) => {
      setThread(next);
      setAsOf(Date.parse(next.lastReviewedAt!));
      setNotice(early ? "Practice recorded. The review date did not change." : "Review saved.");
    });
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="break-words text-xl font-bold tracking-tight sm:text-2xl">{thread.title}</h1>
          <p className="text-sm text-muted-foreground">{thread.style} · {thread.chapters.length} of {MAX_CHAPTERS} chapters</p>
          <p className="text-xs text-muted-foreground">AI-generated story. Check facts against a trusted source.</p>
          <div className="flex flex-wrap items-center gap-2 pt-2">
            {Date.parse(thread.dueAt) <= asOf ? (
              <>
                <Badge>Review due</Badge>
                <Button type="button" variant="outline" className="h-11 gap-2 sm:h-9" onClick={() => setTab("recall")}>
                  <Brain className="size-4" aria-hidden /> Recall now
                </Button>
              </>
            ) : (
              <span className="text-xs text-muted-foreground">
                Next review in {formatInterval((Date.parse(thread.dueAt) - asOf) / DAY_MS)}
              </span>
            )}
          </div>
        </div>
        <ResultActions getText={() => threadMarkdown(thread)} filename={thread.title} />
      </header>

      {working && (
        <p role="status" className="flex items-center gap-2 rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm font-medium">
          <Loader2 className="size-4 shrink-0 text-primary motion-safe:animate-spin" aria-hidden /> {working}
        </p>
      )}
      {error && <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{error}</p>}
      <p role="status" className="text-sm text-muted-foreground empty:sr-only">{notice}</p>

      <div className="grid gap-6 max-md:grid-cols-[minmax(0,1fr)] max-md:gap-4 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <Tabs value={tab} onValueChange={setTab} className="min-w-0 max-md:order-2 lg:order-2">
          <TabsList className="w-full group-data-horizontal/tabs:h-11 sm:w-fit max-md:sticky max-md:top-(--navbar-height) max-md:z-20 max-md:w-full max-md:group-data-horizontal/tabs:h-[3.25rem]">
            <TabsTrigger value="story" className="max-md:min-w-0 max-md:px-1 max-md:text-xs">Story</TabsTrigger>
            <TabsTrigger value="crux" className="max-md:min-w-0 max-md:px-1 max-md:text-xs">Crux sheet</TabsTrigger>
            <TabsTrigger value="dots" className="max-md:min-w-0 max-md:px-1 max-md:text-xs">Connections</TabsTrigger>
            <TabsTrigger value="recall" className="max-md:min-w-0 max-md:px-1 max-md:text-xs">Recall</TabsTrigger>
          </TabsList>

          <TabsContent value="story" className="space-y-6 pt-2">
            {thread.chapters.map((chapter, index) => (
              <article key={chapter.id} id={`chapter-${chapter.id}`} className="scroll-mt-24 space-y-3 rounded-xl border border-border bg-card p-4 sm:p-6">
                <p className="text-xs font-medium text-muted-foreground">Chapter {index + 1} · {chapter.topic}</p>
                <h2 className="text-lg font-semibold">{chapter.title}</h2>
                <p className="border-l-2 border-primary pl-3 text-sm">{chapter.bridge}</p>
                <MarkdownContent content={chapter.narrative} layout="prose" />
                <details className="rounded-lg bg-muted/50 px-3">
                  <summary className="min-h-11 cursor-pointer py-3 text-sm font-medium">The crux ({chapter.facts.length} facts)</summary>
                  <ul className="list-disc space-y-1 pb-3 pl-5 text-sm">
                    {chapter.facts.map((fact, i) => <li key={i}>{fact.fact}</li>)}
                  </ul>
                </details>
                {chapter.nextTopics.length > 0 && !full && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs text-muted-foreground">Go deeper:</span>
                    {chapter.nextTopics.map((next) => (
                      <Button key={next} type="button" variant="outline" size="sm" className="h-auto min-h-11 whitespace-normal md:min-h-8 max-md:min-h-11 max-md:max-w-full" onClick={() => suggest(next, chapter.id)} disabled={pending}>
                        <Plus className="size-3.5" aria-hidden /> {next}
                      </Button>
                    ))}
                  </div>
                )}
              </article>
            ))}

            <div className="space-y-2 rounded-xl border border-dashed border-border p-4">
              <Label htmlFor="correction">Is the latest chapter wrong or unclear?</Label>
              <Input id="correction" className="h-11" maxLength={600} placeholder="Say what to fix (optional)" value={correction} onChange={(e) => setCorrection(e.target.value)} disabled={pending} />
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" className="h-11 sm:h-11 md:h-9 max-md:h-11" disabled={pending} onClick={() => run("Rewriting the latest chapter…", () => rewriteLastChapterAction(thread.id, correction), (next) => { setCorrection(""); showChapter(next, "Latest chapter rewritten."); })}>
                  <RotateCcw className="size-4" aria-hidden /> Rewrite it
                </Button>
                {thread.chapters.length > 1 && (
                  <Confirm title={`Remove chapter “${last.title}”?`} description="Its facts and connections are removed too. Earlier chapters stay as they are." action="Remove" onConfirm={() => run("Removing the chapter…", () => removeLastChapterAction(thread.id, last.id), (next) => { setThread(next); setParent(NEW_TOPIC); setNotice("Chapter removed."); })}>
                    <Button type="button" variant="ghost" className="h-11 sm:h-11 md:h-9 max-md:h-11" disabled={pending}>
                      <Undo2 className="size-4" aria-hidden /> Remove it
                    </Button>
                  </Confirm>
                )}
              </div>
              <AiNote />
            </div>
          </TabsContent>
          <TabsContent value="crux" className="pt-2"><CruxPanel thread={thread} /></TabsContent>
          <TabsContent value="dots" className="pt-2"><DotsPanel thread={thread} /></TabsContent>
          <TabsContent value="recall" className="pt-2"><RecallPanel thread={thread} asOf={asOf} busy={pending} onGrade={grade} /></TabsContent>
        </Tabs>

        <aside className="space-y-4 max-md:contents lg:order-1 lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7rem)] lg:self-start lg:overflow-y-auto">
          <form id="add-topic" onSubmit={add} className="space-y-3 rounded-xl border border-border bg-card p-4 max-md:order-3 max-md:scroll-mt-24">
            <h2 className="font-semibold">Add to this story</h2>
            {full ? (
              <p className="text-sm text-muted-foreground">This story is full. Start a new one for more topics.</p>
            ) : (
              <>
                <div className="space-y-1.5">
                  <Label htmlFor="next-topic">Topic or subtopic</Label>
                  <Input ref={topicRef} id="next-topic" className="h-11" required minLength={2} maxLength={MAX_TOPIC} placeholder="e.g. Dependency Injection" value={topic} onChange={(e) => setTopic(e.target.value)} disabled={pending} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="attach">Attach as</Label>
                  <Select value={parent} onValueChange={setParent} disabled={pending}>
                    <SelectTrigger id="attach" className="w-full min-w-0 data-[size=default]:h-11"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NEW_TOPIC}>Next topic</SelectItem>
                      {thread.chapters.map((c, i) => <SelectItem key={c.id} value={c.id}>Subtopic of {i + 1}. {c.topic}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <details>
                  <summary className="min-h-11 cursor-pointer py-3 text-sm font-medium">Add notes (optional)</summary>
                  <Label htmlFor="next-notes" className="sr-only">Notes for this chapter</Label>
                  <Textarea id="next-notes" rows={4} maxLength={MAX_NOTES} value={notes} onChange={(e) => setNotes(e.target.value)} disabled={pending} />
                </details>
                <Button type="submit" className="h-11 w-full" disabled={pending}>Continue the story</Button>
              </>
            )}
            <AiNote />
          </form>

          <nav aria-label="Chapters" className="space-y-1 max-md:order-1 max-md:-mx-4 max-md:flex max-md:gap-2 max-md:space-y-0 max-md:overflow-x-auto max-md:px-4 max-md:py-1">
            {thread.chapters.map((c, i) => (
              <Button key={c.id} type="button" variant="ghost" className="h-auto min-h-11 w-full justify-start whitespace-normal text-left max-md:w-auto max-md:max-w-64 max-md:shrink-0 max-md:border-border" onClick={() => { setTab("story"); window.setTimeout(() => document.getElementById(`chapter-${c.id}`)?.scrollIntoView({ block: "start" }), 50); }}>
                {c.parentId && <CornerDownRight className="size-4 text-muted-foreground" aria-label="Subtopic" />}
                {i + 1}. {c.topic}
              </Button>
            ))}
          </nav>

          <Confirm title={`Delete the story “${thread.title}”?`} description="All its chapters and review history are deleted. This cannot be undone." action="Delete story" onConfirm={() => run("Deleting…", () => deleteThreadAction(thread.id), () => router.push("/create/story-sayer"))}>
            <Button type="button" variant="ghost" className="h-11 sm:h-11 text-destructive md:h-9 max-md:order-4 max-md:h-11 max-md:justify-self-start" disabled={pending}>
              <Trash2 className="size-4" aria-hidden /> Delete story
            </Button>
          </Confirm>
        </aside>
      </div>

      {!full && tab === "story" && (
        <div className="sticky bottom-0 z-10 -mx-4 bg-background/95 px-4 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur md:hidden">
          <Button type="button" className="h-12 sm:h-12 w-full" disabled={pending} onClick={() => { document.getElementById("add-topic")?.scrollIntoView({ block: "start" }); topicRef.current?.focus({ preventScroll: true }); }}>
            <Plus className="size-4" aria-hidden /> Add a topic
          </Button>
        </div>
      )}
    </div>
  );
}

function Confirm({ title, description, action, onConfirm, children }: { title: string; description: string; action: string; onConfirm: () => void; children: React.ReactNode }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>{children}</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm} className="bg-destructive text-white hover:bg-destructive/90">{action}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
