// src/features/learning/course-builder/components/CourseResult.tsx
/**
 * Renders the chapter-by-chapter Course Builder: the editable outline with progress,
 * the chapters read so far (skipped ones marked), the Markdown export, and the box to
 * ask for the next chapter.
 */
"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  BookOpenText,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Download,
  Lightbulb,
  ListOrdered,
  Loader2,
  Pencil,
  SkipForward,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { Textarea } from "@/components/ui/textarea";
import { ResultCallout } from "@/features/learning/explainer/components/ResultCallout";
import { cn } from "@/lib/utils";
import type { TutorialChapter } from "@/features/learning/explainer/types";
import {
  LEARNER_REQUEST_MAX,
  OUTLINE_MAX,
  TITLE_MAX,
  firstPendingIndex,
  getEntries,
  lastReadIndex,
  type CourseState,
} from "../lib/course-state";
import { buildCourseMarkdown, courseMarkdownFileName } from "../lib/course-markdown";

interface CourseResultProps {
  state: CourseState;
  busy: "plan" | "chapter" | null;
  error: string | null;
  nextRequest: string;
  onNextRequestChange: (value: string) => void;
  onNext: () => void;
  /** Skips the next chapter (the first unread one). */
  onSkip: (index: number) => void;
  onReadNow: (index: number) => void;
  onRename: (index: number, title: string) => void;
  onMove: (index: number, direction: -1 | 1) => void;
  onRemove: (index: number) => void;
  onAdd: (title: string) => void;
}

export function CourseResult({
  state,
  busy,
  error,
  nextRequest,
  onNextRequestChange,
  onNext,
  onSkip,
  onReadNow,
  onRename,
  onMove,
  onRemove,
  onAdd,
}: CourseResultProps) {
  const entries = getEntries(state);
  const total = entries.length;
  const readCount = entries.filter((entry) => entry.status === "read").length;
  const skippedCount = entries.filter((entry) => entry.status === "skipped").length;
  const nextIndex = firstPendingIndex(entries);
  const hasNext = nextIndex >= 0;
  const lastRead = lastReadIndex(entries);
  const writingNext = busy === "chapter";
  const busyNow = busy !== null;

  const [editing, setEditing] = useState<{ index: number; value: string } | null>(null);
  const [newChapter, setNewChapter] = useState("");
  const duplicate = entries.some((entry) => entry.title.toLowerCase() === newChapter.trim().toLowerCase());
  const [copyStatus, setCopyStatus] = useState<"copied" | "failed" | null>(null);
  // Rename closes its input on save or cancel, which unmounts the focused field. Focus returns to that row's rename button.
  const restoreFocusTo = useRef<number | null>(null);

  // Phones: the outline starts closed once there is a chapter to read, and its row tools show only while editing.
  const [outlineToggle, setOutlineToggle] = useState<boolean | null>(null);
  const outlineOpen = outlineToggle ?? readCount === 0;
  const [outlineTools, setOutlineTools] = useState(false);

  // Phones: the write button is fixed to the bottom, so a failed write may report off screen.
  const errorRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!error || !window.matchMedia("(max-width: 767px)").matches) return;
    errorRef.current?.scrollIntoView({ block: "center" });
  }, [error]);

  useEffect(() => {
    if (!copyStatus) return;
    const timer = setTimeout(() => setCopyStatus(null), 2000);
    return () => clearTimeout(timer);
  }, [copyStatus]);

  useEffect(() => {
    if (editing !== null || restoreFocusTo.current === null) return;
    document.getElementById(`course-rename-${restoreFocusTo.current}`)?.focus();
    restoreFocusTo.current = null;
  }, [editing]);

  // When a chapter finishes, move focus to its heading so the new text is read and seen (it appears below the fold).
  // Runs only when the read count grows, so restoring a saved course does not steal focus.
  const readRef = useRef(readCount);
  useEffect(() => {
    if (readCount > readRef.current && lastRead >= 0) {
      const heading = document.getElementById(`course-chapter-${lastRead + 1}`);
      heading?.scrollIntoView({ behavior: "smooth", block: "start" });
      heading?.focus({ preventScroll: true });
    }
    readRef.current = readCount;
  }, [readCount, lastRead]);

  async function copyMarkdown() {
    try {
      await navigator.clipboard.writeText(buildCourseMarkdown(state));
      setCopyStatus("copied");
    } catch {
      setCopyStatus("failed");
    }
  }

  function downloadMarkdown() {
    const blob = new Blob([buildCourseMarkdown(state)], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = courseMarkdownFileName(state);
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }

  function startEdit(index: number) {
    setEditing({ index, value: entries[index].title });
  }

  function saveEdit() {
    if (!editing) return;
    const title = editing.value.trim();
    if (title) onRename(editing.index, title);
    restoreFocusTo.current = editing.index;
    setEditing(null);
  }

  function cancelEdit() {
    restoreFocusTo.current = editing?.index ?? null;
    setEditing(null);
  }

  function onEditKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      cancelEdit();
    }
  }

  function confirmRemove(index: number) {
    const entry = entries[index];
    const confirmed = window.confirm(
      `Remove chapter ${index + 1}, "${entry.title}", from the outline? It has not been written, so no chapter text is lost.`
    );
    if (!confirmed) return;
    setEditing(null);
    onRemove(index);
  }

  // A failed chapter is reported next to the write button (on phones that bar is at the bottom of the screen).
  const errorBlock = error ? (
    <div ref={errorRef} role="alert" className="mt-2 flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <span>{error}</span>
    </div>
  ) : null;

  // The next step lives at the top of the result. On desktop it stays in view while the chapters scroll;
  // on phones it sits in a bar at the bottom of the screen (see `max-lg:` classes).
  const nextBlock = hasNext ? (
    <section
      aria-labelledby="course-next-heading"
      className="rounded-xl border bg-card p-4 shadow-sm max-lg:order-last max-lg:sticky max-lg:bottom-0 max-lg:z-10 max-lg:rounded-none max-lg:border-x-0 max-lg:border-b-0 max-lg:bg-background/95 max-lg:p-0 max-lg:pt-3 max-lg:pb-[max(0.5rem,env(safe-area-inset-bottom))] max-lg:shadow-none max-lg:backdrop-blur lg:sticky lg:top-3 lg:z-10"
    >
      <p className="break-words">
        <span id="course-next-heading" className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Up next · chapter {nextIndex + 1} of {total}
        </span>
        <span className="block font-semibold">{entries[nextIndex].title}</span>
      </p>

      <details className="group mt-1" open={nextRequest.length > 0}>
        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1.5 rounded-md text-sm text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden lg:min-h-8">
          <ChevronDown className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180" aria-hidden />
          {nextRequest.trim() ? "Your note for this chapter" : "Add a note for this chapter (optional)"}
        </summary>
        <div className="pt-1">
          <label htmlFor="next-chapter-request" className="text-sm font-medium">
            What do you expect in the next chapter? <span className="font-normal text-muted-foreground">(optional)</span>
          </label>
          <Textarea
            id="next-chapter-request"
            rows={2}
            maxLength={LEARNER_REQUEST_MAX}
            value={nextRequest}
            onChange={(event) => onNextRequestChange(event.target.value)}
            disabled={writingNext}
            aria-describedby="next-chapter-request-count"
            placeholder="e.g. Show a small code example and compare it with the previous chapter"
            className="mt-1.5 scroll-mb-28 text-base md:text-sm"
          />
          <p id="next-chapter-request-count" className="mt-1 text-right text-xs text-muted-foreground">
            {nextRequest.length}/{LEARNER_REQUEST_MAX}
          </p>
        </div>
      </details>

      <div className="mt-2 flex gap-2">
        <Button onClick={onNext} disabled={busyNow} className="h-11 min-w-0 flex-1 gap-2 md:h-8 md:flex-none">
          {writingNext ? <Loader2 className="h-4 w-4 shrink-0 motion-safe:animate-spin" aria-hidden /> : <ArrowRight className="h-4 w-4 shrink-0" aria-hidden />}
          <span className="truncate">{writingNext ? "Writing chapter…" : `Write chapter ${nextIndex + 1}`}</span>
        </Button>
        <Button variant="outline" onClick={() => onSkip(nextIndex)} disabled={busyNow} className="h-11 gap-2 md:h-8">
          <SkipForward className="h-4 w-4" aria-hidden />
          Skip<span className="max-md:sr-only"> this chapter</span>
        </Button>
      </div>
      <p role={writingNext ? "status" : undefined} className="mt-1.5 text-xs text-muted-foreground">
        {writingNext
          ? `Writing chapter ${nextIndex + 1}. Your note and the outline are sent to an AI model.`
          : "Sent to an AI model: topic, level, style, the outline and your note."}
      </p>
      {errorBlock}
    </section>
  ) : (
    <div className="space-y-2">
      <p className="text-center text-sm text-muted-foreground">
        {skippedCount > 0
          ? "Every chapter is read or skipped. Read a skipped chapter from the outline whenever you like."
          : "You have reached the last chapter of this outline."}
      </p>
      {errorBlock}
    </div>
  );

  return (
    <div className="flex flex-col gap-4">
      {nextBlock}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ListOrdered className="h-4 w-4 text-primary" />
            Outline
            <span className="ml-auto text-xs font-normal text-muted-foreground">
              {readCount} of {total} chapters read
              {skippedCount > 0 ? `, ${skippedCount} skipped` : ""}
            </span>
          </CardTitle>
          <Button
            type="button"
            variant="outline"
            className="mt-2 h-11 sm:h-11 w-full gap-2 md:hidden"
            aria-expanded={outlineOpen}
            aria-controls="course-outline-body"
            onClick={() => setOutlineToggle(!outlineOpen)}
          >
            <ChevronDown className={cn("h-4 w-4", outlineOpen && "rotate-180")} aria-hidden />
            {outlineOpen ? "Hide outline" : "Show outline and export"}
          </Button>
        </CardHeader>
        <CardContent id="course-outline-body" className={cn("space-y-4", !outlineOpen && "max-md:hidden")}>
          <p className="text-xs text-muted-foreground">AI-written, so check anything important.</p>
          {entries.some((entry) => entry.status !== "read") && (
            <Button
              type="button"
              variant="secondary"
              className="h-11 gap-2 md:hidden"
              aria-pressed={outlineTools}
              onClick={() => setOutlineTools((on) => !on)}
            >
              <Pencil className="h-4 w-4" aria-hidden />
              {outlineTools ? "Done editing" : "Edit chapters"}
            </Button>
          )}
          <ol className="space-y-1 text-sm">
            {entries.map((entry, index) => {
              const number = index + 1;
              const locked = entry.status === "read";
              const isNext = index === nextIndex;
              const isEditing = editing?.index === index;
              return (
                <li key={`${index}-${entry.title}`} className="flex flex-wrap items-center gap-2 rounded-md px-1 py-1 hover:bg-muted/30 max-md:py-1.5">
                  {entry.status === "read" && <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" aria-hidden />}
                  {entry.status === "skipped" && <SkipForward className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />}
                  {entry.status === "pending" && (
                    <span className="size-4 shrink-0 rounded-full border border-dashed" aria-hidden />
                  )}

                  {isEditing ? (
                    <form
                      className="flex min-w-0 flex-1 flex-wrap items-center gap-2"
                      onSubmit={(event) => {
                        event.preventDefault();
                        saveEdit();
                      }}
                    >
                      <Input
                        autoFocus
                        aria-label={`Title for chapter ${number}`}
                        value={editing.value}
                        maxLength={TITLE_MAX}
                        onChange={(event) => setEditing({ index, value: event.target.value })}
                        onKeyDown={onEditKeyDown}
                        className="h-11 sm:h-11 min-w-0 flex-1 md:h-8"
                      />
                      <Button type="submit" size="sm" disabled={editing.value.trim() === ""} className="h-11 sm:h-11 gap-1 md:h-7">
                        <Check className="h-3.5 w-3.5" aria-hidden />
                        Save
                      </Button>
                      <Button type="button" size="sm" variant="ghost" onClick={cancelEdit} className="h-11 sm:h-11 md:h-7">
                        Cancel
                      </Button>
                    </form>
                  ) : (
                    <span
                      className={`min-w-0 flex-1 ${
                        entry.status === "read" ? "font-medium" : isNext ? "text-foreground" : "text-muted-foreground"
                      }`}
                    >
                      {number}. {entry.title}
                      {isNext && <span className="ml-2 text-xs text-primary">next</span>}
                      {entry.status === "skipped" && <span className="ml-2 text-xs text-muted-foreground">skipped</span>}
                    </span>
                  )}

                  {!isEditing && !locked && (
                    <div className={cn("flex items-center gap-2 max-md:w-full max-md:justify-end md:gap-0.5", !outlineTools && "max-md:hidden")}>
                      <IconButton
                        id={`course-rename-${index}`}
                        label={`Rename chapter ${number}`}
                        disabled={busyNow}
                        onClick={() => startEdit(index)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </IconButton>
                      <IconButton
                        label={`Move chapter ${number} up`}
                        disabled={busyNow || index === 0 || entries[index - 1].status === "read"}
                        onClick={() => onMove(index, -1)}
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </IconButton>
                      <IconButton
                        label={`Move chapter ${number} down`}
                        disabled={busyNow || index === total - 1 || entries[index + 1]?.status === "read"}
                        onClick={() => onMove(index, 1)}
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </IconButton>
                      <IconButton
                        label={`Remove chapter ${number}`}
                        className="ml-2 md:ml-1.5"
                        disabled={busyNow || total <= 1}
                        onClick={() => confirmRemove(index)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </IconButton>
                    </div>
                  )}

                  {entry.status === "skipped" && !isEditing && (
                    <Button size="sm" variant="outline" disabled={busyNow} onClick={() => onReadNow(index)} className="h-11 sm:h-11 md:h-7">
                      Read now
                    </Button>
                  )}
                </li>
              );
            })}
          </ol>

          {total < OUTLINE_MAX && (
            <form
              className="space-y-1"
              onSubmit={(event) => {
                event.preventDefault();
                if (!newChapter.trim() || duplicate || busyNow) return;
                onAdd(newChapter);
                setNewChapter("");
              }}
            >
              <div className="flex gap-2">
                <Input
                  aria-label="Title of a chapter to add"
                  placeholder="Add your own chapter"
                  value={newChapter}
                  maxLength={TITLE_MAX}
                  onChange={(event) => setNewChapter(event.target.value)}
                  className="h-11 sm:h-11 md:h-8"
                />
                <Button type="submit" variant="outline" disabled={busyNow || !newChapter.trim() || duplicate} className="h-11 sm:h-11 md:h-8">
                  Add
                </Button>
              </div>
              {duplicate && <p role="alert" className="text-xs text-destructive">That chapter is already in the outline.</p>}
            </form>
          )}

          {state.prerequisites.length > 0 && (
            <div className="rounded-md bg-muted/50 p-3 text-sm">
              <p className="mb-1 font-medium">Before you start</p>
              <ul className="list-disc space-y-0.5 pl-5 text-muted-foreground">
                {state.prerequisites.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 border-t pt-3">
            <span className="mr-auto text-xs text-muted-foreground">Export the outline and the chapters read so far</span>
            <Button size="sm" variant="outline" onClick={copyMarkdown} className="h-11 sm:h-11 gap-1.5 md:h-7">
              {copyStatus === "copied" ? <Check className="h-3.5 w-3.5" aria-hidden /> : <Copy className="h-3.5 w-3.5" aria-hidden />}
              {copyStatus === "copied" ? "Copied" : "Copy Markdown"}
            </Button>
            <Button size="sm" variant="outline" onClick={downloadMarkdown} className="h-11 sm:h-11 gap-1.5 md:h-7">
              <Download className="h-3.5 w-3.5" aria-hidden />
              Download .md
            </Button>
            <span role="status" className="sr-only">
              {copyStatus === "copied" ? "Markdown copied to the clipboard" : ""}
            </span>
            {copyStatus === "failed" && (
              <p role="status" className="basis-full text-xs text-destructive">
                Could not copy. Use Download .md instead.
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      {entries.map((entry, index) => {
        if (entry.status === "read" && entry.chapter) {
          return (
            <ChapterCard
              key={`${index}-${entry.title}`}
              chapter={entry.chapter}
              title={entry.title}
              number={index + 1}
              defaultOpen={index === lastRead}
            />
          );
        }
        if (entry.status === "skipped") {
          return (
            <Card key={`${index}-${entry.title}`}>
              <CardContent className="flex items-center gap-2 py-4 text-sm text-muted-foreground">
                <SkipForward className="h-4 w-4 shrink-0" aria-hidden />
                <span>
                  Chapter {index + 1}: {entry.title} (skipped). Read it from the outline whenever you want.
                </span>
              </CardContent>
            </Card>
          );
        }
        return null;
      })}

    </div>
  );
}

function IconButton({
  id,
  label,
  className,
  disabled,
  onClick,
  children,
}: {
  id?: string;
  label: string;
  className?: string;
  disabled: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <Button
      id={id}
      type="button"
      variant="ghost"
      size="icon"
      className={cn("size-11 md:size-7", className)}
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </Button>
  );
}

function ChapterCard({
  chapter,
  title,
  number,
  defaultOpen,
}: {
  chapter: TutorialChapter;
  title: string;
  number: number;
  defaultOpen: boolean;
}) {
  // Only the newest chapter starts open, so a long course stays easy to scan.
  const [open, setOpen] = useState(defaultOpen);
  return (
    <Card>
      <details className="group" open={open} onToggle={(event) => setOpen(event.currentTarget.open)}>
        <summary
          id={`course-chapter-${number}`}
          className="flex min-h-11 cursor-pointer list-none scroll-mt-20 items-center gap-2 rounded-md px-4 font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden"
        >
          <BookOpenText className="h-4 w-4 shrink-0 text-primary" aria-hidden />
          <span className="min-w-0 flex-1 break-words max-md:py-2">
            Chapter {number}: {title}
          </span>
          <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground group-open:rotate-180" aria-hidden />
        </summary>
        <CardContent className="space-y-4 pt-3 max-md:px-3">
          {chapter.learner_request && (
            <p className="text-xs text-muted-foreground">You asked for: {chapter.learner_request}</p>
          )}
          <MarkdownContent content={chapter.technical_explanation} />
          {chapter.key_terms.length > 0 && (
            <div>
              <p className="mb-1.5 text-sm font-medium">Key terms</p>
              <ul className="flex flex-wrap gap-1.5">
                {chapter.key_terms.map((term) => (
                  <li key={term} className="rounded-md border bg-muted/50 px-2 py-0.5 text-xs">
                    {term}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <ResultCallout icon={Lightbulb} title="Analogy" tone="info">
            <MarkdownContent content={chapter.mental_model_analogy} />
          </ResultCallout>
        </CardContent>
      </details>
    </Card>
  );
}
