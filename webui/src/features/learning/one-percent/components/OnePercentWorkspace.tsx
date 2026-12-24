// src/features/learning/one-percent/components/OnePercentWorkspace.tsx
/**
 * One path open: the coach chat and the plan box. On wide screens they sit side by side. On
 * phones a two-button switch moves between them, so the chat keeps the whole screen.
 *
 * Every server call goes through run(). A newer call makes an older one's result ignored, and
 * "Stop waiting" does the same: the server may still finish, and the saved path shows it on reload.
 */
"use client";

import { startTransition, useEffect, useRef, useState } from "react";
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
  updateOnePercentFormAction,
} from "../actions/one-percent";
import type { CoachForm, OnePercentSessionView, PlanBody, PlanSource } from "../types";
import { CoachChat } from "./CoachChat";
import { PlanPanel, type PlanBusy, type PlanProposal } from "./PlanPanel";
import { StartForm } from "./StartForm";

interface OnePercentWorkspaceProps {
  sessionId: string;
  onBackToList: () => void;
}

const STOP_NOTICE = "Stopped waiting. The server may still finish. Reload this path to see what was saved.";
const FALLBACK_ERROR = "Something went wrong. Nothing was changed.";

function messageOf(err: unknown): string {
  return err instanceof Error ? err.message : FALLBACK_ERROR;
}

export function OnePercentWorkspace({ sessionId, onBackToList }: OnePercentWorkspaceProps) {
  const [session, setSession] = useState<OnePercentSessionView | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [coachBusy, setCoachBusy] = useState(false);
  const [pendingText, setPendingText] = useState<string | null>(null);
  const [planBusy, setPlanBusy] = useState<PlanBusy>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [view, setView] = useState<"chat" | "plan">("chat");
  const [editingForm, setEditingForm] = useState(false);
  const [proposal, setProposal] = useState<PlanProposal | null>(null);
  const runRef = useRef(0);
  const proposalKeyRef = useRef(0);

  useEffect(() => {
    let alive = true;
    getOnePercentSessionAction(sessionId)
      .then((found) => {
        if (!alive) return;
        startTransition(() => {
          if (found) setSession(found);
          else setLoadError("This path was not found. It may have been deleted, or it belongs to another subject.");
        });
      })
      .catch((err: unknown) => {
        if (alive) startTransition(() => setLoadError(messageOf(err)));
      });
    return () => {
      alive = false;
    };
  }, [sessionId]);

  /** Runs one server call. Returns the error message, or null on success. */
  async function run<T>(task: () => Promise<T>, apply: (value: T) => void, onStart: () => void): Promise<string | null> {
    const token = ++runRef.current;
    onStart();
    setError(null);
    setNotice(null);
    try {
      const value = await task();
      if (runRef.current !== token) return null;
      apply(value);
      return null;
    } catch (err) {
      const message = messageOf(err);
      if (runRef.current === token) setError(message);
      return message;
    } finally {
      if (runRef.current === token) {
        setCoachBusy(false);
        setPendingText(null);
        setPlanBusy(null);
      }
    }
  }

  function stopWaiting() {
    runRef.current++;
    setCoachBusy(false);
    setPendingText(null);
    setPlanBusy(null);
    setNotice(STOP_NOTICE);
  }

  async function sendMessage(text: string): Promise<boolean> {
    const failure = await run(
      () => sendOnePercentMessageAction(sessionId, { text }),
      setSession,
      () => {
        setCoachBusy(true);
        setPendingText(text);
      },
    );
    return failure === null;
  }

  async function updateForm(form: CoachForm) {
    const failure = await run(
      () => updateOnePercentFormAction(sessionId, form),
      (next) => {
        setSession(next);
        setEditingForm(false);
      },
      () => setCoachBusy(false),
    );
    if (failure) throw new Error(failure);
  }

  function buildPlan() {
    setView("plan");
    void run(
      () => buildOnePercentPlanAction(sessionId),
      setSession,
      () => setPlanBusy("plan"),
    );
  }

  async function propose(request: string): Promise<boolean> {
    const failure = await run(
      () => proposeOnePercentRevisionAction(sessionId, { request }),
      (result) => {
        proposalKeyRef.current++;
        setProposal({ ...result, key: proposalKeyRef.current });
      },
      () => setPlanBusy("revise"),
    );
    return failure === null;
  }

  async function savePlan(changes: Partial<PlanBody>, source: Extract<PlanSource, "edited" | "revised">): Promise<boolean> {
    const failure = await run(
      () => saveOnePercentPlanAction(sessionId, changes, source),
      (next) => {
        setSession(next);
        setProposal(null);
      },
      () => setPlanBusy("save"),
    );
    return failure === null;
  }

  async function restore(versionId: string) {
    await run(
      () => restoreOnePercentVersionAction(sessionId, versionId),
      setSession,
      () => setPlanBusy("restore"),
    );
  }

  if (loadError) {
    return (
      <Card>
        <CardContent className="space-y-3 pt-6">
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

  const hasPlan = session.versions.length > 0;

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <Button variant="ghost" size="sm" onClick={onBackToList} className="-ml-2 min-h-11">
            <ArrowLeft aria-hidden />
            All paths
          </Button>
          <h1 className="truncate text-xl font-bold tracking-tight sm:text-2xl">{session.title}</h1>
          <p className="text-xs text-muted-foreground">
            {session.form.current_level} · {session.form.hours_per_week} hours a week
          </p>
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

      {editingForm && (
        <Card>
          <CardContent className="pt-6">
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

      {error && (
        <p role="alert" className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="rounded-md bg-muted p-3 text-sm text-muted-foreground">
          {notice}
        </p>
      )}

      <div className="grid grid-cols-2 gap-2 lg:hidden" role="group" aria-label="Choose what to show">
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
            suggestsPlan={session.coachSuggestsPlan}
            hasPlan={hasPlan}
            planBusy={planBusy === "plan"}
            onSend={sendMessage}
            onBuildPlan={buildPlan}
            onViewPlan={() => setView("plan")}
            onStop={stopWaiting}
          />
        </div>
        <div className={cn("min-w-0", view === "plan" ? "block" : "hidden", "lg:block")}>
          <PlanPanel
            versions={session.versions}
            busy={planBusy}
            proposal={proposal}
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
