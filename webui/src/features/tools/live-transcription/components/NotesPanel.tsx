"use client";

// src/features/tools/live-transcription/components/NotesPanel.tsx
/** Generates structured notes from the session's transcript on request, and shows the saved notes. */
import { useTransition } from "react";
import { toast } from "sonner";
import { Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { generateNotesAction } from "../actions/sessions";
import type { SessionNotes, TranscriptSession } from "../types";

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
          <li key={i}>{item}</li>
        ))}
      </ul>
    </section>
  );
}

export function NotesPanel({ session, disabled, onGenerated }: Props) {
  const [pending, startTransition] = useTransition();
  const hasSpeech = session.segments.length > 0;
  const notes = session.notes;

  function generate() {
    startTransition(async () => {
      const result = await generateNotesAction(session.id);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      onGenerated(result.data);
      toast.success("Notes ready.");
    });
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
        <CardTitle className="text-base">Notes</CardTitle>
        <Button onClick={generate} disabled={disabled || pending || !hasSpeech} variant={notes ? "outline" : "default"}>
          {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Sparkles className="size-4" aria-hidden />}
          {notes ? "Regenerate notes" : "Generate notes"}
        </Button>
      </CardHeader>
      <CardContent className="space-y-5">
        {!notes && (
          <p className="text-sm text-muted-foreground">
            {hasSpeech
              ? "Generate notes when you are done. They cover the summary, key points, action items and open questions."
              : "Notes are generated from the transcript. Record some speech first."}
          </p>
        )}
        {notes && (
          <>
            <p className="text-xs text-muted-foreground">Generated {new Date(notes.generatedAt).toLocaleString("en-GB")}</p>
            <p className="text-sm leading-relaxed">{notes.summary}</p>
            <Section title="Key points" items={notes.keyPoints} />
            <Section title="Action items" items={notes.actionItems} />
            <Section title="Open questions" items={notes.openQuestions} />
          </>
        )}
      </CardContent>
    </Card>
  );
}
