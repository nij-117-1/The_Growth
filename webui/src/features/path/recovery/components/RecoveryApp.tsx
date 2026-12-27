"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import type { ActionResult, DayLog } from "../../types";
import { deleteAllDayLogsAction, deleteDayLogAction, saveDayLogAction } from "../actions";
import { advice, longDayName } from "../lib/recovery";
import { History } from "./History";
import { LogForm } from "./LogForm";
import { ADVICE, TodayAdvice, WeeklyLoad, WeekGlance } from "./Overview";

type Message = { ok: boolean; text: string; near: "form" | "history" };

export function RecoveryApp({ today, initial }: { today: string; initial: DayLog[] }) {
  const [logs, setLogs] = useState(initial);
  const [date, setDate] = useState(today);
  // Bumped to reload the form from the saved entry (after a delete or "Edit").
  const [version, setVersion] = useState(0);
  const [message, setMessage] = useState<Message | null>(null);
  const [pending, startTransition] = useTransition();
  const formRef = useRef<HTMLDivElement>(null);

  function run(action: () => Promise<ActionResult<DayLog[]>>, near: Message["near"], done: (next: DayLog[]) => string, reload: boolean) {
    setMessage(null);
    startTransition(async () => {
      try {
        const result = await action();
        if (!result.ok) return setMessage({ ok: false, text: result.error, near });
        setLogs(result.data);
        if (reload) setVersion((value) => value + 1);
        setMessage({ ok: true, text: done(result.data), near });
      } catch {
        setMessage({ ok: false, text: "Could not reach the server. Your answers are still here, so try again.", near });
      }
    });
  }

  function save(log: DayLog) {
    run(
      () => saveDayLogAction(log),
      "form",
      () => (log.date === today && advice(log) !== "unknown" ? `Saved. ${ADVICE[advice(log)].title}.` : `Saved ${longDayName(log.date)}.`),
      false,
    );
  }

  function edit(day: string) {
    setDate(day);
    setVersion((value) => value + 1);
    setMessage(null);
    formRef.current?.scrollIntoView({ block: "start" });
    formRef.current?.focus({ preventScroll: true });
  }

  const status = (near: Message["near"]) =>
    message?.near === near && (
      <p
        role={message.ok ? "status" : "alert"}
        className={message.ok ? "rounded-lg border bg-muted/50 p-3 text-sm font-medium" : "rounded-lg border border-destructive/40 p-3 text-sm text-destructive"}
      >
        {message.text}
      </p>
    );

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">Body and recovery</h1>
        <p className="text-sm text-muted-foreground">Note how you slept and feel, and see how hard to make today.</p>
        <Link href="/wellbeing/body" className="inline-flex min-h-11 items-center text-sm underline underline-offset-4">Sleep times, timers and water are on the Body page</Link>
      </header>

      <TodayAdvice logs={logs} today={today} />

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
              setMessage(null);
            }}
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
