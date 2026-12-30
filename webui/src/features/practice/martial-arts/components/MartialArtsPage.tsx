// Adopted design (design-lab, 2026-12-30). Differs on purpose: a "Your next step" card (passes, progress bar, next technique and its self-check) sits above the work; the technique path folds into stages with counts, and only the stage with the next technique opens; the page header uses the shared PageHeader; the session form is unchanged so saved data and AI behaviour stay the same.
/**
 * Boxing Coach screen: a next-step summary on top, today's solo session in the main column, and the
 * technique path beside it (below it on phones). The server sends the first data set; every action returns a fresh one.
 */
"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { Dumbbell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/features/common/components/page-header";
import { LoadingState } from "@/features/common/components/states";
import { MASTER_SUBJECT_CHANGED_EVENT } from "@/features/master-subject/types";
import { localDay } from "../../practice-log/lib/dates";
import { loadMartialArtsAction } from "../actions";
import type { MartialArtsData } from "../types";
import { CompleteSession } from "./CompleteSession";
import { NextStep } from "./NextStep";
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

  const { plan } = data;

  const showCheckIn = !plan || remaking;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4 p-4 max-sm:p-0 sm:p-6">
      <PageHeader icon={Dumbbell} title="Boxing Coach" description="This path teaches basic boxing movement that you train alone." />

      <SafetyNote />

      {loadError ? (
        <div role="alert" className={`flex flex-wrap items-center justify-between gap-2 ${errorClass}`}>
          <span>{loadError}</span>
          <Button type="button" variant="outline" className="h-11 sm:h-8" onClick={reload}>
            Try again
          </Button>
        </div>
      ) : null}
      {reloading ? <LoadingState label="Loading your coach…" /> : null}

      <NextStep techniques={data.techniques} plan={plan} />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]" aria-busy={reloading}>
        <section id="todays-session" aria-label="Today's session" className="min-w-0 scroll-mt-4 space-y-4">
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
            <Link href="/organise/practice-log" className={linkButtonClass}>
              Round timer and practice log
            </Link>
            <Link href="/create/visual-feedback" className={linkButtonClass}>
              Check your stance with a photo
            </Link>
          </p>
        </section>

        <TechniquePath stages={data.curriculum.stages} techniques={data.techniques} title={data.curriculum.title} onData={setData} />
      </div>
    </div>
  );
}
