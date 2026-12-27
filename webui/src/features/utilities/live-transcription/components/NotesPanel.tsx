"use client";

// src/features/utilities/live-transcription/components/NotesPanel.tsx
/** Generates structured notes from the session's transcript on request, and shows the saved notes. */
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Loader2, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { generateNotesAction } from "../actions/sessions";
import type { SessionNotes, TranscriptSession } from "../types";
import { useIsClient } from "../lib/use-is-client";

interface Props {
  session: TranscriptSession;
  disabled: boolean;
  onGenerated: (notes: SessionNotes) => void;
}

function Section({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <section className="space-y-1.5">
      <h3 className="text-sm font-semibold">{title}</h3>
      <ul className="list-disc space-y-1 pl-5 text-sm">
        {items.map((item, i) => (
          <li key={i}>
            <MarkdownContent content={item} enableMath={false} listen={false} />
          </li>
        ))}
      </ul>
    </section>
  );
}

export function NotesPanel({ session, disabled, onGenerated }: Props) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const mounted = useIsClient();
  const hasSpeech = session.segments.length > 0;
  const notes = session.notes;
  const lastSpeech = session.segments.reduce((latest, s) => (s.createdAt > latest ? s.createdAt : latest), "");
  const outdated = Boolean(notes) && lastSpeech > (notes?.generatedAt ?? "");

  function generate() {
    if (notes && !window.confirm(`Replace the saved notes for "${session.title}" with new ones?`)) return;
    setError(null);
    startTransition(async () => {
      const result = await generateNotesAction(session.id).catch(() => ({
        ok: false as const,
        error: "Could not reach the app server.",
      }));
      if (!result.ok) {
        setError(result.error);
        toast.error(result.error);
        return;
      }
      onGenerated(result.data);
      toast.success("Notes ready.");
    });
  }

  return (
    <Card>
      <CardHeader className="flex flex-col items-stretch gap-3 space-y-0 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <CardTitle className="flex items-center gap-2 text-base">
          <h2>Notes</h2>
          <Badge variant="secondary" className="gap-1 font-normal">
            <Sparkles className="size-3" aria-hidden /> AI-generated
          </Badge>
        </CardTitle>
        <Button
          onClick={generate}
          disabled={disabled || pending || !hasSpeech}
          variant={notes ? "outline" : "default"}
          className="h-11 sm:h-11 lg:h-8"
        >
          {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Sparkles className="size-4" aria-hidden />}
          {notes ? "Regenerate notes" : "Generate notes"}
        </Button>
      </CardHeader>
      <CardContent className="space-y-5">
        {!notes && (
          <p className="text-sm text-muted-foreground">
            {disabled
              ? "Stop recording and wait for the last words to generate notes."
              : hasSpeech
                ? "Generate notes when you are done. They cover the summary, key points, action items and open questions."
                : "Notes are generated from the transcript. Record some speech first."}
          </p>
        )}
        {error && (
          <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
            Notes could not be generated: {error} Your transcript and any saved notes are unchanged. You can try again.
          </p>
        )}
        <p className="text-xs text-muted-foreground">
          Generating notes sends this session&apos;s transcript text to your AI model. Check the notes against the
          transcript before you rely on them.
        </p>
        {pending && (
          <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" aria-hidden /> Writing notes from the transcript. This can take a minute.
          </p>
        )}
        {notes && (
          <>
            {outdated && (
              <p role="status" className="rounded-md border border-border bg-muted p-3 text-sm">
                These notes do not include the latest speech. Regenerate to add it.
              </p>
            )}
            <p className="text-xs text-muted-foreground">
            Generated{" "}
            <time dateTime={notes.generatedAt}>{mounted ? new Date(notes.generatedAt).toLocaleString("en-GB") : ""}</time>
          </p>
            <MarkdownContent content={notes.summary} enableMath={false} listen={false} />
            <Section title="Key points" items={notes.keyPoints} />
            <Section title="Action items" items={notes.actionItems} />
            <Section title="Open questions" items={notes.openQuestions} />
          </>
        )}
      </CardContent>
    </Card>
  );
}
