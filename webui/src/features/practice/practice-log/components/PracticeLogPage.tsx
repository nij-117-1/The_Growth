// src/features/practice/practice-log/components/PracticeLogPage.tsx
/**
 * Practice Log & Timer page. Three tabs: Log (form plus saved sessions), Timer, Insights.
 * The server sends the first data set; every action returns a fresh one.
 */
"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { BarChart3, ClipboardList, Timer } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MASTER_SUBJECT_CHANGED_EVENT } from "@/features/master-subject/types";
import { localDay } from "../lib/dates";
import { loadPracticeLogAction } from "../actions";
import type { PracticeLogData, PracticeSession } from "../types";
import { InsightsPanel } from "./InsightsPanel";
import { SessionForm, type FormPrefill } from "./SessionForm";
import { SessionList } from "./SessionList";
import { TimerPanel } from "./TimerPanel";

type TabId = "log" | "timer" | "insights";

export function PracticeLogPage({ initial }: { initial: PracticeLogData }) {
  const [data, setData] = useState(initial);
  const [tab, setTab] = useState<TabId>("log");
  const [prefill, setPrefill] = useState<FormPrefill | null>(null);
  const [formKey, setFormKey] = useState(0);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloading, startReload] = useTransition();

  const reload = useCallback(() => {
    startReload(async () => {
      const r = await loadPracticeLogAction(localDay(new Date()));
      if (r.ok) {
        setData(r.data);
        setLoadError(null);
        setPrefill(null);
        setFormKey((k) => k + 1);
      } else {
        setLoadError(r.error);
      }
    });
  }, []);

  // The navbar can switch the master subject; reload so this page shows that subject's sessions.
  useEffect(() => {
    window.addEventListener(MASTER_SUBJECT_CHANGED_EVENT, reload);
    return () => window.removeEventListener(MASTER_SUBJECT_CHANGED_EVENT, reload);
  }, [reload]);

  function startEdit(session: PracticeSession) {
    setTab("log");
    setPrefill({ ...session, banner: undefined });
    setFormKey((k) => k + 1);
  }

  function fromTimer(minutes: number, note: string) {
    setPrefill({ minutes, notes: note, banner: "Prefilled from the timer. Check the minutes, then add the focus, effort and feel." });
    setFormKey((k) => k + 1);
    setTab("log");
  }

  if (!data.subject) {
    return (
      <div className="mx-auto max-w-2xl p-6">
        <div className="rounded-xl border border-dashed border-border p-8 text-center">
          <h1 className="text-xl font-semibold">Practice Log & Timer</h1>
          <p className="mt-2 text-sm text-muted-foreground">Choose a master subject first. Your sessions are saved per subject, for example “Thai boxing” or “Drawing”.</p>
          <Link href="/learning" className="mt-4 inline-flex h-11 items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none sm:h-9">
            Go to the Learning page
          </Link>
        </div>
      </div>
    );
  }

  const subject = data.subject;
  return (
    <div className="mx-auto w-full max-w-6xl space-y-4 p-4 sm:p-6">
      <header>
        <h1 className="text-2xl font-semibold">Practice Log & Timer</h1>
        <p className="text-sm text-muted-foreground">
          Sessions for <span className="font-medium text-foreground">{subject.name}</span>. Log what you did, time your rounds, and watch the weeks add up.
        </p>
      </header>

      {loadError ? (
        <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {loadError}
        </p>
      ) : null}
      {reloading ? (
        <p role="status" className="text-sm text-muted-foreground">
          Loading your sessions…
        </p>
      ) : null}

      <Tabs value={tab} onValueChange={(v) => setTab(v as TabId)}>
        <TabsList className="h-11 w-full sm:h-9 sm:w-fit">
          <TabsTrigger value="log" className="min-h-9 sm:min-w-28">
            <ClipboardList /> Log
          </TabsTrigger>
          <TabsTrigger value="timer" className="min-h-9 sm:min-w-28">
            <Timer /> Timer
          </TabsTrigger>
          <TabsTrigger value="insights" className="min-h-9 sm:min-w-28">
            <BarChart3 /> Insights
          </TabsTrigger>
        </TabsList>

        <TabsContent value="log" className="mt-4">
          <div className="grid gap-6 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
            <div className="rounded-2xl border border-border bg-card p-4 text-card-foreground sm:p-5 lg:self-start">
              <SessionForm
                key={formKey}
                today={data.today}
                defaultSubject={subject.name}
                prefill={prefill}
                onSaved={(next) => {
                  setData(next);
                  setPrefill(null);
                  setFormKey((k) => k + 1);
                }}
                onCancel={() => {
                  setPrefill(null);
                  setFormKey((k) => k + 1);
                }}
              />
            </div>
            <SessionList sessions={data.sessions} editingId={prefill?.id ?? null} onEdit={startEdit} onData={setData} />
          </div>
        </TabsContent>

        <TabsContent value="timer" className="mt-4">
          <TimerPanel onSave={fromTimer} />
        </TabsContent>

        <TabsContent value="insights" className="mt-4">
          <InsightsPanel insights={data.insights} subjectName={subject.name} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
