/**
 * Task of the Day: today's task, three choices and the form in the main column, the last 5 tasks
 * beside them (below on phones). Every action returns fresh data.
 */
"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { RiskSafetyCard } from "@/features/master-subject/components/safety-card";
import { skillRisk } from "@/features/master-subject/lib/risk";
import { MASTER_SUBJECT_CHANGED_EVENT } from "@/features/master-subject/types";
import { localDay } from "../../practice-log/lib/dates";
import { chooseTaskAction, finishTaskAction, loadTaskAction, makeChoicesAction, repeatTaskAction } from "../actions";
import type { Direction, Pain, TaskData, TaskForm, TaskResult } from "../types";
import { CurrentTask } from "./CurrentTask";
import { TaskDetails } from "./TaskDetails";
import { TaskFormCard } from "./TaskFormCard";
import { TaskHistory } from "./TaskHistory";
import { buttonClass, cardClass, errorClass, OPTION_LABEL } from "./shared";

const NO_PAIN: Pain = { level: "none", where: "" };

export function DailyTaskPage({ initial }: { initial: TaskData }) {
  const [data, setData] = useState(initial);
  const [form, setForm] = useState<TaskForm>(initial.form);
  const [pain, setPain] = useState<Pain>(NO_PAIN);
  const [error, setError] = useState<string | null>(null);
  const [busy, startTransition] = useTransition();

  const run = useCallback((call: (day: string) => Promise<TaskResult>, resetForm = false) => {
    startTransition(async () => {
      setError(null);
      const day = localDay(new Date());
      try {
        let r = await call(day);
        if (!r.ok) {
          setError(r.error);
          // The server may have changed something before refusing (sharp pain removes the task).
          r = await loadTaskAction(day);
          if (!r.ok) return;
        }
        setData(r.data);
        if (resetForm) setForm(r.data.form);
      } catch {
        setError("Could not reach the server. Check your connection and try again.");
      }
    });
  }, []);

  useEffect(() => {
    const onChange = () => {
      setPain(NO_PAIN);
      run(loadTaskAction, true);
    };
    window.addEventListener(MASTER_SUBJECT_CHANGED_EVENT, onChange);
    return () => window.removeEventListener(MASTER_SUBJECT_CHANGED_EVENT, onChange);
  }, [run]);

  // "Today" means the learner's day, which can differ from the server's.
  useEffect(() => {
    if (localDay(new Date()) !== initial.today) run(loadTaskAction, true);
  }, [initial.today, run]);

  const { subject, today, history, offer } = data;

  if (!subject) {
    return (
      <div className="mx-auto max-w-2xl p-6 max-sm:p-0">
        <div className="rounded-xl border border-dashed border-border p-8 text-center">
          <h1 className="text-xl font-semibold">Task of the Day</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Choose a master subject first, such as “Karate” or “Guitar”, on the Learning page. Tasks are saved per subject.
          </p>
          {error ? <p role="alert" className={`mt-3 ${errorClass}`}>{error}</p> : null}
          <Button asChild className="mt-4 h-11 sm:h-9">
            <Link href="/learning">Go to the Learning page</Link>
          </Button>
        </div>
      </div>
    );
  }

  const current = history.find((t) => t.date === today && t.status === "open");
  const finished = history.find((t) => t.date === today && t.status !== "open");
  const askPain = subject.kind !== "knowledge";
  const risk = skillRisk(subject.name);
  const sharp = askPain && pain.level === "sharp";

  const makeChoices = (adjust: { taskId: string; direction: Direction } | null) =>
    run((day) => makeChoicesAction(form, pain, adjust, day));

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4 p-4 max-sm:p-0 sm:p-6">
      <header>
        <h1 className="text-2xl font-semibold max-sm:text-xl">Task of the Day</h1>
        <p className="text-sm break-words text-muted-foreground">
          One small task for <span className="font-medium text-foreground">{subject.name}</span>.
          {askPain ? " Stop if something hurts. This app cannot see you practise." : null}
        </p>
        {/box/i.test(subject.name) ? (
          <Link href="/wellbeing/martial-arts" className="inline-flex min-h-11 items-center text-sm font-medium underline underline-offset-4 sm:min-h-0">
            For a full boxing session, open Boxing Coach
          </Link>
        ) : null}
      </header>

      {risk ? <RiskSafetyCard risk={risk} /> : null}

      {error ? <p role="alert" className={errorClass}>{error}</p> : null}
      <p role="status" className="sr-only">{busy ? "Working on your task…" : ""}</p>
      {busy ? <p aria-hidden="true" className="text-sm text-muted-foreground">Working on your task…</p> : null}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]" aria-busy={busy}>
        <div className="min-w-0 space-y-4">
          {current ? (
            <CurrentTask
              key={current.id}
              task={current}
              busy={busy}
              onFinish={(status, feel, note) => run((day) => finishTaskAction({ taskId: current.id, status, feel, note }, day))}
            />
          ) : finished && !offer ? (
            <p className={`${cardClass} text-sm`}>
              Today&apos;s task is {finished.status === "done" ? "done" : "skipped"}. You can stop here, or ask for new choices below.
            </p>
          ) : null}

          {offer && !sharp ? (
            <section aria-labelledby="choices-title" className="space-y-3">
              <h2 id="choices-title" className="font-semibold">
                Pick one{offer.source === "ai" ? " (written by AI)" : offer.source === "basic" ? " (basic choices: the AI was not available)" : offer.source === "fixed" ? " (fixed dry-land choices, not written by AI)" : ""}
              </h2>
              {offer.options.map((option) => (
                <article key={option.id} className={`${cardClass} space-y-2`}>
                  <p className="text-sm text-muted-foreground">
                    {OPTION_LABEL[option.kind]} · about {option.minutes} min
                  </p>
                  <h3 className="font-semibold break-words">{option.title}</h3>
                  {option.why ? <p className="text-sm text-muted-foreground">{option.why}</p> : null}
                  <details>
                    <summary className="min-h-11 cursor-pointer content-center text-sm font-medium sm:min-h-8">Show the steps</summary>
                    <div className="space-y-2 pt-1">
                      <TaskDetails task={option} />
                    </div>
                  </details>
                  <Button type="button" className={buttonClass} disabled={busy} onClick={() => run((day) => chooseTaskAction(option.id, pain, day))}>
                    Choose this
                  </Button>
                </article>
              ))}
            </section>
          ) : null}

          <TaskFormCard form={form} pain={pain} askPain={askPain} busy={busy} onForm={setForm} onPain={setPain} onSubmit={() => makeChoices(null)} />
        </div>

        <TaskHistory
          history={history}
          today={today}
          busy={busy}
          onRepeat={(task) => run((day) => repeatTaskAction(task.id, pain, day))}
          onAdjust={(task, direction) => makeChoices({ taskId: task.id, direction })}
        />
      </div>
    </div>
  );
}
