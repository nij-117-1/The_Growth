// src/features/learning/one-percent/components/OnePercentWorkspace.tsx
/**
 * One path open: the coach chat and the plan box. On wide screens they sit side by side. On
 * phones a two-button switch moves between them, so the chat keeps the whole screen.
 *
 * Every server call goes through run(). A newer call makes an older one's result ignored, and
 * "Stop waiting" does the same: the server may still finish, and the saved path shows it on reload.
 */
"use client";

import { startTransition, useEffect, useRef, useState, type RefObject } from "react";
import { ArrowLeft, Loader2, MessageSquare, Pencil, ClipboardList } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  buildOnePercentPlanAction,
  getOnePercentSessionAction,
  proposeOnePercentRevisionAction,
  restoreOnePercentVersionAction,
  saveOnePercentPlanAction,
  sendOnePercentMessageAction,
  setOnePercentPracticeAction,
  updateOnePercentFormAction,
} from "../actions/one-percent";
import { hoursLabel, type ActionResult, type CoachForm, type OnePercentSessionView, type PlanBody, type PlanSource } from "../types";
import { localDay } from "../lib/practice";
import { journeyFor } from "../lib/journey";
import { MapThisButton } from "@/features/learning/knowledge-map/components/MapThisButton";
import { currentPlan } from "../lib/versions";
import { CoachChat } from "./CoachChat";
import { JourneySteps } from "./JourneySteps";
import { PlanPanel, type PlanBusy, type PlanProposal } from "./PlanPanel";
import { TodayCard } from "./TodayCard";
import { StartForm } from "./StartForm";

interface OnePercentWorkspaceProps {
  sessionId: string;
  onBackToList: () => void;
}

const STOP_NOTICE = "Stopped waiting. The server may still finish. Reload this path to see what was saved.";

export function OnePercentWorkspace({ sessionId, onBackToList }: OnePercentWorkspaceProps) {
  const [session, setSession] = useState<OnePercentSessionView | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [today, setToday] = useState("");
  const [coachBusy, setCoachBusy] = useState(false);
  const [pendingText, setPendingText] = useState<string | null>(null);
  const [coachError, setCoachError] = useState<string | null>(null);
  const [planBusy, setPlanBusy] = useState<PlanBusy>(null);
  const [planError, setPlanError] = useState<string | null>(null);
  const [practiceSaving, setPracticeSaving] = useState(false);
  const [practiceError, setPracticeError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ text: string; rebuild?: boolean } | null>(null);
  const [view, setView] = useState<"chat" | "plan">("chat");
  const [editingForm, setEditingForm] = useState(false);
  const [proposal, setProposal] = useState<PlanProposal | null>(null);
  // The chat and the plan each have their own token, so work on one never discards the other's result.
  const coachRef = useRef(0);
  const planRef = useRef(0);
  const proposalKeyRef = useRef(0);

  useEffect(() => {
    let alive = true;
    getOnePercentSessionAction(sessionId)
      .then((found) => {
        if (!alive) return;
        startTransition(() => {
          setToday(localDay(new Date()));
          if (!found) {
            setLoadError("This path was not found. It may have been deleted, or it belongs to another account.");
            return;
          }
          setSession(found);
          if (found.versions.length > 0) setView("plan");
        });
      })
      .catch(() => {
        if (alive) startTransition(() => setLoadError("This path could not be loaded. Reload the page to try again."));
      });
    return () => {
      alive = false;
    };
  }, [sessionId]);

  /** Applies a saved path, unless an older response arrives after a newer one. */
  function keepLatest(next: OnePercentSessionView) {
    setSession((current) => (current && current.updatedAt > next.updatedAt ? current : next));
  }

  /** Runs one server call. A newer call on the same side, or "Stop waiting", ignores its result. */
  async function run<T>(
    ref: RefObject<number>,
    task: () => Promise<ActionResult<T>>,
    apply: (value: T) => void,
    setFailure: (message: string | null) => void,
    settle: () => void,
  ): Promise<boolean> {
    const token = ++ref.current;
    setFailure(null);
    setNotice(null);
    let result: ActionResult<T>;
    try {
      result = await task();
    } catch {
      result = { ok: false, error: "Could not reach the server. Check your connection and try again." };
    }
    if (ref.current !== token) return false;
    settle();
    if (result.ok) apply(result.data);
    else setFailure(result.error);
    return result.ok;
  }

  function settleCoach() {
    setCoachBusy(false);
    setPendingText(null);
  }

  function settlePlan() {
    setPlanBusy(null);
  }

  function stopCoach() {
    coachRef.current++;
    settleCoach();
    setNotice({ text: STOP_NOTICE });
  }

  function stopPlan() {
    planRef.current++;
    settlePlan();
    setNotice({ text: STOP_NOTICE });
  }

  function sendMessage(text: string): Promise<boolean> {
    setCoachBusy(true);
    setPendingText(text);
    return run(coachRef, () => sendOnePercentMessageAction(sessionId, { text }), keepLatest, setCoachError, settleCoach);
  }

  async function updateForm(form: CoachForm): Promise<string | null> {
    const result = await updateOnePercentFormAction(sessionId, form);
    if (!result.ok) return result.error;
    keepLatest(result.data);
    setEditingForm(false);
    setNotice(
      result.data.versions.length > 0
        ? { text: "Answers saved. Your plan has not changed yet.", rebuild: true }
        : { text: "Answers saved." },
    );
    return null;
  }

  function buildPlan() {
    setView("plan");
    setProposal(null);
    setPlanBusy("plan");
    void run(planRef, () => buildOnePercentPlanAction(sessionId), keepLatest, setPlanError, settlePlan);
  }

  function propose(request: string): Promise<boolean> {
    setPlanBusy("revise");
    return run(
      planRef,
      () => proposeOnePercentRevisionAction(sessionId, { request }),
      (value) => {
        proposalKeyRef.current++;
        setProposal({ ...value, key: proposalKeyRef.current });
      },
      setPlanError,
      settlePlan,
    );
  }

  function savePlan(changes: Partial<PlanBody>, source: Extract<PlanSource, "edited" | "revised">): Promise<boolean> {
    setPlanBusy("save");
    return run(
      planRef,
      () => saveOnePercentPlanAction(sessionId, changes, source),
      (next) => {
        keepLatest(next);
        if (source === "revised") setProposal(null);
      },
      setPlanError,
      settlePlan,
    );
  }

  function restore(versionId: string) {
    setPlanBusy("restore");
    void run(planRef, () => restoreOnePercentVersionAction(sessionId, versionId), keepLatest, setPlanError, settlePlan);
  }

  async function togglePractice(done: boolean) {
    setPracticeSaving(true);
    setPracticeError(null);
    try {
      const day = localDay(new Date());
      // The page was left open past midnight: the tap means "I did it today", not an undo of yesterday.
      const value = day === today ? done : true;
      setToday(day);
      const result = await setOnePercentPracticeAction(sessionId, day, value);
      if (result.ok) keepLatest(result.data);
      else setPracticeError(result.error);
    } catch {
      setPracticeError("Could not reach the server. Nothing was saved.");
    } finally {
      setPracticeSaving(false);
    }
  }

  if (loadError) {
    return (
      <Card>
        <CardContent className="space-y-3 pt-0">
          <p role="alert" className="text-sm text-destructive">
            {loadError}
          </p>
          <Button variant="outline" onClick={onBackToList} className="min-h-11">
            <ArrowLeft aria-hidden />
            Back to paths
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!session) {
    return (
      <div role="status" className="flex items-center justify-center gap-2 py-24 text-sm text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
        Loading your path…
      </div>
    );
  }

  const plan = currentPlan(session.versions);
  const hasPlan = plan !== null;

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <h1 className="truncate text-xl font-bold tracking-tight sm:text-2xl">{session.title}</h1>
          <p className="text-xs text-muted-foreground">
            {session.form.current_level} · {hoursLabel(session.form.hours_per_week)} a week
          </p>
          <Button variant="ghost" size="sm" onClick={onBackToList} className="-ml-2 min-h-11">
            <ArrowLeft aria-hidden />
            All paths
          </Button>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setEditingForm((open) => !open)}
          aria-expanded={editingForm}
          className="min-h-11"
        >
          <Pencil aria-hidden />
          Edit answers
        </Button>
      </header>

      <JourneySteps
        journey={journeyFor({
          learnerMessages: session.messages.filter((message) => message.role === "user").length,
          hasPlan,
          practiceDays: session.practiceDays.length,
        })}
      />

      {editingForm && (
        <Card className="max-md:overflow-visible">
          <CardContent className="pt-0">
            <StartForm
              initial={session.form}
              submitLabel="Save answers"
              busyLabel="Saving answers"
              onSubmit={updateForm}
              onCancel={() => setEditingForm(false)}
            />
          </CardContent>
        </Card>
      )}

      {notice && (
        <div role="status" className="flex flex-wrap items-center gap-2 rounded-md bg-muted p-3 text-sm text-muted-foreground">
          {notice.text}
          {notice.rebuild && (
            <Button variant="outline" size="sm" onClick={buildPlan} disabled={planBusy !== null} className="min-h-11">
              Rewrite plan for new answers
            </Button>
          )}
        </div>
      )}

      {plan && today && (
        <TodayCard
          action={plan.daily_action}
          days={session.practiceDays}
          today={today}
          saving={practiceSaving}
          error={practiceError}
          onToggle={(done) => void togglePractice(done)}
        />
      )}

      <div className="grid grid-cols-2 gap-2 lg:hidden max-md:sticky max-md:top-(--navbar-height) max-md:z-20 max-md:-mx-4 max-md:border-b max-md:border-border max-md:bg-background max-md:px-4 max-md:py-2" role="group" aria-label="Choose what to show">
        <Button
          variant={view === "chat" ? "default" : "outline"}
          aria-pressed={view === "chat"}
          onClick={() => setView("chat")}
          className="min-h-11"
        >
          <MessageSquare aria-hidden />
          Coach
        </Button>
        <Button
          variant={view === "plan" ? "default" : "outline"}
          aria-pressed={view === "plan"}
          onClick={() => setView("plan")}
          className="min-h-11"
        >
          <ClipboardList aria-hidden />
          Plan{hasPlan ? "" : " (not yet)"}
        </Button>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className={cn("min-w-0", view === "chat" ? "block" : "hidden", "lg:block")}>
          <CoachChat
            messages={session.messages}
            pendingText={pendingText}
            coachBusy={coachBusy}
            error={coachError}
            suggestsPlan={session.coachSuggestsPlan}
            hasPlan={hasPlan}
            planBusy={planBusy === "plan"}
            onSend={sendMessage}
            onBuildPlan={buildPlan}
            onStop={stopCoach}
          />
        </div>
        <div className={cn("min-w-0", view === "plan" ? "block" : "hidden", "lg:block")}>
          {currentPlan(session.versions) && (
            <div className="mb-3 flex justify-end">
              <MapThisButton source={{ module: "one-percent", id: sessionId }} />
            </div>
          )}
          <PlanPanel
            versions={session.versions}
            busy={planBusy}
            error={planError}
            fileName={`top-1-percent-${session.title}`}
            proposal={proposal}
            onStop={stopPlan}
            onBuild={buildPlan}
            onSave={savePlan}
            onPropose={propose}
            onDiscardProposal={() => setProposal(null)}
            onRestore={restore}
          />
        </div>
      </div>
    </div>
  );
}
