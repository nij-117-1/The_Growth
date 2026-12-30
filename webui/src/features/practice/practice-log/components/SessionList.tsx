// src/features/practice/practice-log/components/SessionList.tsx
/** Saved sessions, newest first, with edit, delete (two taps) and an optional AI debrief. */
"use client";

import { useState, useTransition } from "react";
import { Loader2, Pencil, Sparkles, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { localDay } from "../lib/dates";
import { isUnrated } from "../lib/insights";
import { debriefPracticeSessionAction, deletePracticeSessionAction } from "../actions";
import { PRACTICE_TYPE_LABEL, type PracticeLogData, type PracticeSession } from "../types";
import { useTwoTap } from "./useTwoTap";

const PAGE = 15;

interface Props {
  sessions: PracticeSession[];
  editingId: string | null;
  onEdit: (session: PracticeSession) => void;
  onData: (data: PracticeLogData) => void;
}

export function SessionList({ sessions, editingId, onEdit, onData }: Props) {
  const [shown, setShown] = useState(PAGE);

  if (sessions.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border p-6">
        <p className="text-center font-medium">No sessions yet</p>
        <p className="mt-1 text-center text-sm text-muted-foreground">Save your first session, or run the timer and save its minutes. Saved sessions appear here, newest first.</p>
        <div className="mx-auto mt-4 max-w-sm rounded-lg border border-border bg-card p-3 text-sm text-card-foreground">
          <p className="text-xs font-medium text-muted-foreground">Example, not saved</p>
          <p className="mt-1 font-medium">45 min · Thai boxing: clinch</p>
          <p className="text-muted-foreground">Focus: teep and roundhouse combos · effort 7/10 · feel 4/5</p>
          <p className="mt-1">
            <span className="font-medium">Next time:</span> keep my hands up
          </p>
        </div>
      </div>
    );
  }

  return (
    <section aria-label="Saved sessions" className="space-y-3">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-base font-semibold">Saved sessions</h2>
        <span className="text-sm tabular-nums text-muted-foreground">{sessions.length} total</span>
      </div>
      <p className="text-xs text-muted-foreground">
        The AI debrief button sends that one session, your last four weekly totals, and your subject’s goal, level, equipment and limits to the AI model.
      </p>
      <ul className="space-y-3">
        {sessions.slice(0, shown).map((s) => (
          <SessionItem key={s.id} session={s} editing={editingId === s.id} onEdit={onEdit} onData={onData} />
        ))}
      </ul>
      {sessions.length > shown ? (
        <Button type="button" variant="outline" className="h-11 w-full sm:w-auto lg:h-8" onClick={() => setShown((n) => n + PAGE)}>
          Show more ({sessions.length - shown} older)
        </Button>
      ) : null}
    </section>
  );
}

function SessionItem({ session: s, editing, onEdit, onData }: { session: PracticeSession; editing: boolean; onEdit: (s: PracticeSession) => void; onData: (d: PracticeLogData) => void }) {
  const [pending, startTransition] = useTransition();
  const [debriefing, startDebrief] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const del = useTwoTap();

  function remove() {
    if (!del.armed) {
      del.arm();
      return;
    }
    del.disarm();
    setError(null);
    startTransition(async () => {
      const r = await deletePracticeSessionAction(s.id, localDay(new Date()));
      if (r.ok) onData(r.data);
      else setError(r.error);
    });
  }

  function debrief() {
    setError(null);
    startDebrief(async () => {
      const r = await debriefPracticeSessionAction(s.id, localDay(new Date()));
      if (r.ok) onData(r.data);
      else setError(r.error);
    });
  }

  const busy = pending || debriefing;
  const label = `${s.subject}, ${s.date}`;

  return (
    <li className="rounded-xl border border-border bg-card p-4 text-card-foreground data-[editing=true]:ring-2 data-[editing=true]:ring-ring" data-editing={editing}>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="font-medium">{s.subject}</span>
        <Badge variant="secondary">{PRACTICE_TYPE_LABEL[s.type]}</Badge>
        <span className="text-sm text-muted-foreground">{s.date}</span>
      </div>
      <p className="mt-1 text-sm">
        <span className="font-medium">{s.minutes} min</span>
        <span className="text-muted-foreground"> · {isUnrated(s) ? "not rated" : `effort ${s.effort}/10 · feel ${s.feel}/5`}</span>
      </p>
      {s.focus ? <p className="mt-1 text-sm">{s.focus}</p> : null}
      {s.notes ? <p className="mt-1 whitespace-pre-wrap break-words text-sm text-muted-foreground">{s.notes}</p> : null}

      {s.next ? (
        <p className="mt-2 break-words text-sm">
          <span className="font-medium">Next time:</span> {s.next}
        </p>
      ) : null}

      {s.debrief ? (
        <div className="mt-3 space-y-2 rounded-lg border border-border bg-muted/40 p-3 text-sm">
          <div className="flex items-center gap-2">
            <Sparkles className="size-4 text-primary" aria-hidden />
            <span className="font-medium">Debrief</span>
            <Badge variant="outline">AI-generated</Badge>
          </div>
          {s.debrief.reflection ? <MarkdownContent content={s.debrief.reflection} listen={false} layout="prose" className="text-sm" /> : null}
          {s.debrief.keep ? (
            <div>
              <p className="font-medium">Keep</p>
              <MarkdownContent content={s.debrief.keep} listen={false} layout="prose" className="text-sm" />
            </div>
          ) : null}
          {s.debrief.adjust ? (
            <div>
              <p className="font-medium">Adjust next time</p>
              <MarkdownContent content={s.debrief.adjust} listen={false} layout="prose" className="text-sm" />
            </div>
          ) : null}
          <p className="text-xs text-muted-foreground">Not professional or medical advice. To check your form, film yourself and compare it with an instructional video.</p>
        </div>
      ) : null}

      {error ? (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {error}
        </p>
      ) : null}
      {debriefing ? (
        <p role="status" className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden /> Writing the debrief…
        </p>
      ) : null}

      <div className="mt-3 flex flex-wrap gap-2">
        <Button type="button" variant="outline" className="h-11 lg:h-8" onClick={() => onEdit(s)} disabled={busy} aria-label={`Edit session ${label}`}>
          <Pencil /> Edit
        </Button>
        <Button type="button" variant="outline" className="h-11 lg:h-8" onClick={debrief} disabled={busy} aria-label={`${s.debrief ? "Redo" : "Get"} AI debrief for ${label}`}>
          <Sparkles /> {s.debrief ? "Redo debrief" : "AI debrief"}
        </Button>
        <Button
          type="button"
          variant={del.armed ? "destructive" : "ghost"}
          className="h-11 max-sm:ml-auto lg:h-8"
          onClick={remove}
          onBlur={del.disarm}
          disabled={busy}
          aria-label={del.armed ? `Confirm delete of session ${label}` : `Delete session ${label}`}
        >
          <Trash2 /> {del.armed ? "Tap again to delete" : "Delete"}
        </Button>
      </div>
    </li>
  );
}
