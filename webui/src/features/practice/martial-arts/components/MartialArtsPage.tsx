/**
 * Boxing Coach screen: today's solo session is the main column, the technique path sits beside it
 * (below it on phones). The server sends the first data set; every action returns a fresh one.
 */
"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { MASTER_SUBJECT_CHANGED_EVENT } from "@/features/master-subject/types";
import { localDay } from "../../practice-log/lib/dates";
import { loadMartialArtsAction } from "../actions";
import type { MartialArtsData } from "../types";
import { CompleteSession } from "./CompleteSession";
import { SafetyNote } from "./SafetyNote";
import { SessionCheckIn } from "./SessionCheckIn";
import { SessionPlanView } from "./SessionPlanView";
import { TechniquePath } from "./TechniquePath";
import { callCoach, errorClass, linkButtonClass } from "./shared";

export function MartialArtsPage({ initial }: { initial: MartialArtsData }) {
  const [data, setData] = useState(initial);
  const [subjectVersion, setSubjectVersion] = useState(0);
  const [remaking, setRemaking] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloading, startReload] = useTransition();

  const reload = useCallback(() => {
    startReload(async () => {
      const r = await callCoach(() => loadMartialArtsAction(localDay(new Date())));
      if (r.ok) {
        setData(r.data);
        setLoadError(null);
      } else {
        setLoadError(r.error);
      }
    });
  }, []);

  // The navbar can switch the master subject: reload and clear what was typed for the old one.
  useEffect(() => {
    const onChange = () => {
      setRemaking(false);
      setSubjectVersion((v) => v + 1);
      reload();
    };
    window.addEventListener(MASTER_SUBJECT_CHANGED_EVENT, onChange);
    return () => window.removeEventListener(MASTER_SUBJECT_CHANGED_EVENT, onChange);
  }, [reload]);

  // The server's date can differ from the learner's; "today's session" means the learner's day.
  useEffect(() => {
    if (localDay(new Date()) !== initial.today) reload();
  }, [initial.today, reload]);

  const { subject, plan } = data;

  if (!subject) {
    return (
      <div className="mx-auto max-w-2xl p-6 max-sm:p-0">
        <div className="rounded-xl border border-dashed border-border p-8 text-center">
          <h1 className="text-xl font-semibold">Boxing Coach</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Choose a master subject first. On the Learning page, create a subject such as “Boxing” with the type Physical. Your progress is saved per subject.
          </p>
          {loadError ? (
            <p role="alert" className={`mt-3 ${errorClass}`}>
              {loadError}
            </p>
          ) : null}
          <Link href="/learning" className="mt-4 inline-flex h-11 items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none sm:h-9">
            Go to the Learning page
          </Link>
        </div>
      </div>
    );
  }

  const showCheckIn = !plan || remaking;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4 p-4 max-sm:p-0 sm:p-6">
      <header>
        <h1 className="text-2xl font-semibold max-sm:text-xl">Boxing Coach</h1>
        <p className="text-sm text-muted-foreground">
          This path teaches basic boxing that you train alone.
          {/box/i.test(subject.name) ? null : (
            <>
              {" "}
              Your subject is <span className="font-medium text-foreground">{subject.name}</span>, and your progress here is saved under it.
            </>
          )}
        </p>
      </header>

      <SafetyNote />

      {loadError ? (
        <div role="alert" className={`flex flex-wrap items-center justify-between gap-2 ${errorClass}`}>
          <span>{loadError}</span>
          <Button type="button" variant="outline" className="h-11 sm:h-8" onClick={reload}>
            Try again
          </Button>
        </div>
      ) : null}
      {reloading ? (
        <p role="status" className="text-sm text-muted-foreground">
          Loading your coach…
        </p>
      ) : null}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]" aria-busy={reloading}>
        <section aria-label="Today's session" className="min-w-0 space-y-4">
          {plan ? (
            <>
              <SessionPlanView key={plan.id} plan={plan} />
              <CompleteSession key={`done-${plan.id}`} plan={plan} onData={setData} onStale={reload} />
            </>
          ) : null}

          {plan && !remaking ? (
            <Button type="button" variant="outline" className="h-11 w-full sm:h-9 sm:w-auto" onClick={() => setRemaking(true)}>
              {plan.completedAt ? "Check in again for a new session" : "Make a different session"}
            </Button>
          ) : null}

          {showCheckIn ? (
            <SessionCheckIn
              key={subjectVersion}
              disabled={reloading}
              replacing={plan !== null}
              unfinished={plan !== null && !plan.completedAt}
              onWithdrawn={() => {
                // Keep this form mounted so the rest message stays on screen.
                setRemaking(true);
                setData((d) => ({ ...d, plan: null }));
                reload();
              }}
              onStale={reload}
              onCancel={plan ? () => setRemaking(false) : undefined}
              onData={(next) => {
                setData(next);
                setRemaking(false);
              }}
            />
          ) : null}

          <p className="flex flex-wrap gap-2">
            <Link href="/practice/practice-log" className={linkButtonClass}>
              Round timer and practice log
            </Link>
            <Link href="/practice/visual-feedback" className={linkButtonClass}>
              Check your stance with a photo
            </Link>
          </p>
        </section>

        <TechniquePath stages={data.curriculum.stages} techniques={data.techniques} title={data.curriculum.title} onData={setData} />
      </div>
    </div>
  );
}
