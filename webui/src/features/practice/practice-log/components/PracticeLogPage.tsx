// src/features/practice/practice-log/components/PracticeLogPage.tsx
/**
 * Practice Log & Timer page. Three tabs (all stay mounted): Log (form plus saved sessions), Timer, Insights.
 * The server sends the first data set; every action returns a fresh one.
 */
"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { ArrowDown, BarChart3, ClipboardList, Timer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MASTER_SUBJECT_CHANGED_EVENT } from "@/features/master-subject/types";
import { localDay } from "../lib/dates";
import { carryOver } from "../lib/sessions";
import { savedNoteText, weekDays } from "../lib/week";
import { loadPracticeLogAction } from "../actions";
import type { PracticeLogData, PracticeSession } from "../types";
import { InsightsPanel } from "./InsightsPanel";
import { SessionForm, type FormPrefill } from "./SessionForm";
import { SessionList } from "./SessionList";
import { TimerPanel } from "./TimerPanel";
import { WeekStrip } from "./WeekStrip";

type TabId = "log" | "timer" | "insights";

// Adopted design (design-lab, 2026-12-30). Differs on purpose: a seven-day "This week" strip sits above the tabs so progress is visible on every tab, and a save confirmation states this week's total. The log form keeps its field order.
export function PracticeLogPage({ initial }: { initial: PracticeLogData }) {
  const [data, setData] = useState(initial);
  const [tab, setTab] = useState<TabId>("log");
  const [prefill, setPrefill] = useState<FormPrefill | null>(null);
  const [formKey, setFormKey] = useState(0);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const draft = useRef<FormPrefill | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const tabsRef = useRef<HTMLDivElement>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloading, startReload] = useTransition();

  const reload = useCallback(() => {
    startReload(async () => {
      const r = await loadPracticeLogAction(localDay(new Date()));
      if (r.ok) {
        setData(r.data);
        setLoadError(null);
        setPrefill(null);
        setSavedMsg(null);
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
    setSavedMsg(null);
    setPrefill({ ...session, banner: undefined });
    setFormKey((k) => k + 1);
  }

  function fromTimer(minutes: number, note: string) {
    // Keep what was already typed, unless that was an edit of an older session.
    const typed = draft.current && !draft.current.id ? draft.current : {};
    const notes = [typed.notes, note].filter((part, i) => part && (i === 0 || !typed.notes?.includes(note))).join("\n");
    setSavedMsg(null);
    setPrefill({ ...typed, minutes, notes, banner: "Minutes filled in from the timer. Add how it went, then save." });
    setFormKey((k) => k + 1);
    setTab("log");
  }

  if (!data.subject) {
    return (
      <div className="mx-auto max-w-2xl p-6 max-sm:p-0">
        <div className="rounded-xl border border-dashed border-border p-8 text-center">
          <h1 className="text-xl font-semibold">Practice Log & Timer</h1>
          <p className="mt-2 text-sm text-muted-foreground">Choose a master subject first. Your sessions are saved per subject, for example “Thai boxing” or “Drawing”.</p>
          <Link href="/learn" className="mt-4 inline-flex h-11 items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none sm:h-9">
            Go to the Learn page
          </Link>
        </div>
      </div>
    );
  }

  const subject = data.subject;
  const latest = data.sessions[0];
  const skills = [...new Set([subject.name, ...data.sessions.map((s) => s.subject)].filter(Boolean))].slice(0, 30);
  const { insights } = data;
  return (
    <div className="mx-auto w-full max-w-6xl space-y-4 p-4 max-sm:p-0 sm:p-6">
      <header>
        <h1 className="text-2xl font-semibold max-sm:text-xl">Practice Log & Timer</h1>
        {/* Phones: the introduction is for first-time use; later the log starts higher. */}
        <p className={`text-sm text-muted-foreground${insights.totalSessions > 0 ? " max-sm:hidden" : ""}`}>
          Make each <span className="font-medium text-foreground">{subject.name}</span> session build on the last: log it in under a minute and leave yourself one thing to work on next.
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

      <WeekStrip days={weekDays(data.sessions, data.today)} insights={insights} />

      <Tabs
        ref={tabsRef}
        className="scroll-mt-[calc(var(--sticky-top,var(--navbar-height,4rem))+0.5rem)]"
        value={tab}
        onValueChange={(v) => {
          setTab(v as TabId);
          // Landscape phones: the page header would leave the timer's Start button below the fold.
          if (v === "timer" && window.matchMedia("(max-width: 1023.98px) and (max-height: 500px)").matches) {
            window.requestAnimationFrame(() => tabsRef.current?.scrollIntoView({ block: "start" }));
          }
        }}
      >
        <TabsList className="h-11 w-full max-sm:group-data-horizontal/tabs:h-[50px] sm:h-9 sm:w-fit">
          <TabsTrigger value="log" className="min-h-9 max-sm:min-h-11 sm:min-w-28">
            <ClipboardList /> Log
          </TabsTrigger>
          <TabsTrigger value="timer" className="min-h-9 max-sm:min-h-11 sm:min-w-28">
            <Timer /> Timer
          </TabsTrigger>
          <TabsTrigger value="insights" className="min-h-9 max-sm:min-h-11 sm:min-w-28">
            <BarChart3 /> Insights
          </TabsTrigger>
        </TabsList>

        <TabsContent value="log" forceMount className="mt-4 data-[state=inactive]:hidden">
          {data.sessions.length > 0 ? (
            <Button type="button" variant="outline" className="mb-3 h-11 w-full lg:hidden" onClick={() => listRef.current?.scrollIntoView({ block: "start" })}>
              <ArrowDown /> Saved sessions ({data.sessions.length})
            </Button>
          ) : null}
          <div className="grid gap-6 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
            <div className="rounded-2xl border border-border bg-card p-4 text-card-foreground sm:p-5 lg:self-start">
              <SessionForm
                key={formKey}
                today={data.today}
                defaultSubject={latest?.subject || subject.name}
                defaultType={latest?.type ?? "drill"}
                skills={skills}
                carry={carryOver(data.sessions)}
                draftRef={draft}
                savedNote={savedMsg}
                prefill={prefill}
                onSaved={(next, savedId) => {
                  const saved = next.sessions.find((s) => s.id === savedId);
                  const thisWeek = next.insights.weeks[next.insights.weeks.length - 1].minutes;
                  setSavedMsg(saved ? savedNoteText(saved.minutes, thisWeek, next.insights.weeklyTargetMinutes) : "Session saved.");
                  draft.current = null;
                  setData(next);
                  setPrefill(null);
                  setFormKey((k) => k + 1);
                }}
                onCancel={() => {
                  draft.current = null;
                  setPrefill(null);
                  setFormKey((k) => k + 1);
                }}
              />
            </div>
            <div ref={listRef} className="grid min-w-0 scroll-mt-[calc(var(--sticky-top,var(--navbar-height,4rem))+0.5rem)]">
              <SessionList sessions={data.sessions} editingId={prefill?.id ?? null} onEdit={startEdit} onData={setData} />
            </div>
          </div>
        </TabsContent>

        <TabsContent value="timer" forceMount className="mt-4 data-[state=inactive]:hidden">
          <TimerPanel onSave={fromTimer} />
        </TabsContent>

        <TabsContent value="insights" forceMount className="mt-4 data-[state=inactive]:hidden">
          <InsightsPanel insights={data.insights} subjectName={subject.name} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
