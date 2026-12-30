"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import type { ActionResult, DayLog } from "../../types";
import { deleteAllDayLogsAction, deleteDayLogAction, saveDayLogAction } from "../actions";
import { advice, DayLogSchema, longDayName, sameAnswers } from "../lib/recovery";
import { History } from "./History";
import { LogForm } from "./LogForm";
import { ADVICE, TodayAdvice, WeeklyLoad, WeekGlance } from "./Overview";

type Message = { ok: boolean; text: string; near: "form" | "history"; link?: { href: string; label: string } };

// Adopted design (design-lab, 2026-12-30). Differs on purpose: the quick check comes first and the optional part is collapsed;
// today's answer previews as the person types (labelled "not saved yet"); the save result names the next step ("Open Today");
// empty states show a worked example that is never saved. Accessibility, the saved data format and the AI-free rule are unchanged.
export function RecoveryApp({ today, initial }: { today: string; initial: DayLog[] }) {
  const [logs, setLogs] = useState(initial);
  const [date, setDate] = useState(today);
  // Bumped to reload the form from the saved entry (after a delete or "Edit").
  const [version, setVersion] = useState(0);
  // What is typed in the form right now. Cleared whenever the form reloads from saved data.
  const [draft, setDraft] = useState<DayLog | null>(null);
  const [message, setMessage] = useState<Message | null>(null);
  const [pending, startTransition] = useTransition();
  const formRef = useRef<HTMLDivElement>(null);

  // Today's advice uses the typed answers while they are valid and differ from what is saved.
  const todaySaved = logs.find((log) => log.date === today);
  const parsed = draft && draft.date === today ? DayLogSchema.safeParse(draft) : null;
  const preview = parsed?.success && !sameAnswers(parsed.data, todaySaved) ? parsed.data : null;
  const viewLogs = preview ? [preview, ...logs.filter((log) => log.date !== today)] : logs;

  function run(action: () => Promise<ActionResult<DayLog[]>>, near: Message["near"], done: (next: DayLog[]) => string, reload: boolean, link?: Message["link"]) {
    setMessage(null);
    startTransition(async () => {
      try {
        const result = await action();
        if (!result.ok) return setMessage({ ok: false, text: result.error, near });
        setLogs(result.data);
        if (reload) {
          setVersion((value) => value + 1);
          setDraft(null);
        }
        setMessage({ ok: true, text: done(result.data), near, link });
      } catch {
        setMessage({ ok: false, text: "Could not reach the server. Your answers are still here, so try again.", near });
      }
    });
  }

  function save(log: DayLog) {
    const level = log.date === today ? advice(log) : "unknown";
    run(
      () => saveDayLogAction(log),
      "form",
      () => {
        if (log.date !== today) return `Saved ${longDayName(log.date)}.`;
        return level === "unknown" ? "Saved." : `Saved. ${ADVICE[level].title}. ${ADVICE[level].text}`;
      },
      false,
      log.date === today ? { href: "/path", label: "Open Today" } : undefined,
    );
  }

  function edit(day: string) {
    setDate(day);
    setDraft(null);
    setVersion((value) => value + 1);
    setMessage(null);
    formRef.current?.scrollIntoView({ block: "start" });
    formRef.current?.focus({ preventScroll: true });
  }

  const status = (near: Message["near"]) =>
    message?.near === near && (
      <div
        role={message.ok ? "status" : "alert"}
        className={message.ok ? "space-y-2 rounded-lg border bg-muted/50 p-3 text-sm" : "space-y-2 rounded-lg border border-destructive/40 p-3 text-sm text-destructive"}
      >
        <p className={message.ok ? "font-medium" : undefined}>{message.text}</p>
        {message.link && (
          <Link href={message.link.href} className="inline-flex min-h-11 items-center text-sm font-medium underline underline-offset-4">
            {message.link.label}
          </Link>
        )}
      </div>
    );

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">Body and recovery</h1>
        <p className="text-sm text-muted-foreground">Note how you slept and feel, and see how hard to make today.</p>
        <Link href="/personal/body" className="inline-flex min-h-11 items-center text-sm underline underline-offset-4">Sleep times, timers and water are on the Body page</Link>
      </header>

      <TodayAdvice logs={viewLogs} today={today} preview={preview !== null} />

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div ref={formRef} tabIndex={-1} className="min-w-0 scroll-mt-24 space-y-3 outline-none">
          <LogForm
            key={`${date}:${version}`}
            today={today}
            date={date}
            saved={logs.find((log) => log.date === date)}
            pending={pending}
            onDateChange={(next) => {
              setDate(next);
              setDraft(null);
              setMessage(null);
            }}
            onDraftChange={setDraft}
            onSave={save}
          />
          {status("form")}
        </div>
        <div className="min-w-0 space-y-4">
          <WeekGlance logs={logs} today={today} />
          <WeeklyLoad logs={logs} today={today} />
        </div>
      </div>

      {status("history")}
      <History
        logs={logs}
        today={today}
        pending={pending}
        onEdit={edit}
        onDelete={(day) => run(() => deleteDayLogAction(day), "history", () => `Deleted the entry for ${longDayName(day)}.`, day === date)}
        onDeleteAll={() => run(deleteAllDayLogsAction, "history", () => "All body log entries were deleted.", true)}
      />
    </div>
  );
}
