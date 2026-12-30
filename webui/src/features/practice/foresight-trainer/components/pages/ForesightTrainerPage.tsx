// src/features/practice/foresight-trainer/components/pages/ForesightTrainerPage.tsx
// Adopted design (design-lab, 2026-12-30). Differs on purpose: a scene rail shows progress, "forecast against
// reality" leads each turn, the story sits beside the decision on desktop, fewer nested cards.
/**
 * Foresight Trainer page. Two views: setup (one optional field and a button, plus progress), and play
 * (the scene, your decision, and the coach). Draft a choice and check it as often as you like, then
 * commit to move the story on. Finished scenarios are kept with the session.
 */
"use client";

import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { usePersistedState } from "@/features/learning/explainer/hooks/usePersistedState";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { useSessions } from "@/features/sessions/components/tool-sessions";
import { cn } from "@/lib/utils";
import { decideAction, reportAction, reviewDraftAction, startForesightAction } from "../../actions";
import { unwrapAction } from "@/lib/action-result";
import { recordScenario } from "../../lib/progress";
import { causedByScene, effectsOf, markSeen, tallyOf } from "../../lib/forecast";
import { CUSTOM_OPTION_ID, decisionMessage, isReadyToCommit, sceneMessage, transcriptMarkdown } from "../../lib/session";
import {
  CUSTOM_INSTRUCTIONS_MAX,
  RANDOM_CHOICE,
  ScenarioFormSchema,
  type DecisionRequest,
  type DecisionResponse,
  type ForesightHistoryEntry,
  type ForesightSession,
  type ReportResponse,
  type ReviewRating,
  type ReviewResponse,
  type ScenarioFormValues,
  type StartResponse,
} from "../../types";
import { ForesightBoard, type PendingAction } from "../results/ForesightBoard";
import { ForesightProgress } from "../ForesightProgress";
import { SetupForm } from "../SetupForm";

// v3: custom instructions, and the coach review is separate from the commit. Older saves are ignored.
const STORAGE_KEY = "practice.foresight-trainer.form.v3";
const SESSION_KEY = "practice.foresight-trainer.session.v3";
// Finished scenarios. Kept apart from the session, so they survive "New scenario".
const HISTORY_KEY = "practice.foresight-trainer.history.v1";

const DEFAULTS: ScenarioFormValues = {
  user_context: "",
  custom_instructions: "",
  role: RANDOM_CHOICE,
  theme: RANDOM_CHOICE,
  setting: RANDOM_CHOICE,
  difficulty: RANDOM_CHOICE,
  stakes: RANDOM_CHOICE,
  max_scenes: RANDOM_CHOICE,
};

const EMPTY_DRAFT: ForesightSession["draft"] = { optionId: null, customChoice: "", reasoning: "", forecast: "" };

function hasWork(session: ForesightSession | null): boolean {
  if (!session) return false;
  return (
    session.history.length > 0 ||
    session.log.some((message) => message.role === "user") ||
    session.draft.reasoning.trim() !== "" ||
    (session.draft.forecast ?? "").trim() !== "" ||
    session.draft.customChoice.trim() !== ""
  );
}

/**
 * Brings a section into view once a request finishes. Smooth, unless the user asked for less motion.
 * The short delay lets React paint the new content before the browser scrolls to it.
 */
function scrollToSection(id: string) {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.setTimeout(() => {
    document.getElementById(id)?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }, 0);
}

/** The request the server needs for the current scene and draft. */
function requestFor(session: ForesightSession): DecisionRequest {
  const custom = session.draft.optionId === CUSTOM_OPTION_ID;
  return {
    blueprint: session.scenario.blueprint,
    theme: session.scenario.theme,
    custom_instructions: session.scenario.custom_instructions,
    scene_number: session.sceneNumber,
    max_scenes: session.scenario.max_scenes,
    scene_narrative: session.scene.scene_narrative,
    decision_point: session.scene.decision_point,
    options: session.options,
    option_id: custom ? null : session.draft.optionId,
    custom_choice: custom ? session.draft.customChoice.trim() : "",
    reasoning: session.draft.reasoning.trim(),
    history: session.history,
    forecast: (session.draft.forecast ?? "").trim(),
  };
}

export function ForesightTrainerPage() {
  const persisted = usePersistedForm<ScenarioFormValues, StartResponse>({
    schema: ScenarioFormSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });
  const session = usePersistedState<ForesightSession | null>({
    key: SESSION_KEY,
    initialValue: null,
  });
  const progress = usePersistedState<ForesightHistoryEntry[]>({
    key: HISTORY_KEY,
    initialValue: [],
  });
  const current = session.value;
  const sessions = useSessions();

  // Coach feedback on a draft. Nothing is recorded and the story does not move. The reply is tagged
  // with its scene, so a late review for an old scene is dropped.
  const review = useToolRequest<
    { scenarioId: string; sceneNumber: number; request: DecisionRequest },
    { scenarioId: string; sceneNumber: number; response: ReviewResponse }
  >({
    run: async ({ scenarioId, sceneNumber, request }) => ({
      scenarioId,
      sceneNumber,
      response: unwrapAction(await reviewDraftAction(request)),
    }),
    onSuccess: ({ scenarioId, sceneNumber, response }) => {
      session.setValue((cur) => {
        if (!cur || cur.scenario.id !== scenarioId || cur.sceneNumber !== sceneNumber || cur.complete) return cur;
        // The review replaces the last one. What the last commit caused stays on screen.
        return { ...cur, review: response.review, reviewRating: null };
      });
      scrollToSection("foresight-feedback");
    },
  });

  // The progress report, after the final commit. It is its own request, so if it fails the feedback
  // stays and the user can retry. The session is passed in, so this never reads stale state.
  const report = useToolRequest<
    { session: ForesightSession },
    { session: ForesightSession; response: ReportResponse }
  >({
    run: async ({ session: snapshot }) => ({
      session: snapshot,
      response: unwrapAction(await reportAction({
        theme: snapshot.scenario.theme,
        custom_instructions: snapshot.scenario.custom_instructions,
        history: snapshot.history,
      })),
    }),
    onSuccess: ({ session: snapshot, response }) => {
      const finished: ForesightSession = { ...snapshot, report: response.report };
      session.setValue(finished);

      const average = snapshot.history.reduce((sum, record) => sum + record.overall_score, 0) / snapshot.history.length;
      progress.setValue((previous) =>
        recordScenario(previous, {
          scenarioId: snapshot.scenario.id,
          title: `${snapshot.scenario.theme} · ${snapshot.scenario.role}`,
          archetype: response.report.archetype,
          skill_assessment: response.report.skill_assessment,
          average: Math.round(average * 10) / 10,
          decisions: snapshot.history.length,
          endedAt: new Date().toISOString(),
          transcript: transcriptMarkdown(finished),
          foresaw: tallyOf(finished.seen) ?? undefined,
          focus: response.report.recommended_focus,
        }),
      );
      scrollToSection("foresight-turn");
    },
  });

  // Commit: the choice is locked in, the chat gets the decision, and the story moves on. The session is
  // passed in as it was at commit time. Nothing else can change it while a request is in flight.
  const decide = useToolRequest<
    { session: ForesightSession; request: DecisionRequest },
    { session: ForesightSession; request: DecisionRequest; response: DecisionResponse }
  >({
    run: async ({ session: snapshot, request }) => ({
      session: snapshot,
      request,
      response: unwrapAction(await decideAction(request)),
    }),
    onSuccess: ({ session: snapshot, request, response }) => {
      const { immediate_effects, delayed_effects, hidden_reveal, new_complication, ...coach } = response.feedback;
      const forecast = request.forecast ?? "";
      const decisionLine = {
        role: "user" as const,
        content: decisionMessage(coach.choice, forecast ? `${coach.reasoning}\n\n**I expected:** ${forecast}` : coach.reasoning),
      };
      const consequences = { immediate_effects, delayed_effects, hidden_reveal, new_complication };

      if (response.complete || !response.scene) {
        const finished: ForesightSession = {
          ...snapshot,
          complete: true,
          history: response.history,
          review: coach,
          reviewRating: null,
          consequences,
          report: null,
          lastForecast: forecast,
          draft: EMPTY_DRAFT,
          log: [...snapshot.log, decisionLine],
        };
        session.setValue(finished);
        // The feedback is saved first. The report follows, and a failure there leaves the feedback in place.
        report.execute({ session: finished });
        scrollToSection("foresight-turn");
        return;
      }

      const nextNumber = snapshot.sceneNumber + 1;
      session.setValue({
        ...snapshot,
        sceneNumber: nextNumber,
        scene: response.scene,
        options: response.options ?? snapshot.options,
        customOptionPrompt: response.custom_option_prompt ?? snapshot.customOptionPrompt,
        history: response.history,
        review: coach,
        reviewRating: null,
        consequences,
        lastForecast: forecast,
        draft: EMPTY_DRAFT,
        log: [
          ...snapshot.log,
          decisionLine,
          { role: "assistant" as const, content: sceneMessage(nextNumber, response.scene) },
        ],
      });
      scrollToSection("foresight-turn");
    },
  });

  const start = useToolRequest<ScenarioFormValues, StartResponse>({
    run: (input) => startForesightAction(input).then(unwrapAction),
    onSuccess: (result) => {
      review.reset();
      decide.reset();
      report.reset();
      session.setValue({
        scenario: result.scenario,
        sceneNumber: 1,
        scene: result.scene,
        options: result.options,
        customOptionPrompt: result.custom_option_prompt,
        history: [],
        review: null,
        consequences: null,
        report: null,
        reviewRating: null,
        complete: false,
        draft: EMPTY_DRAFT,
        log: [{ role: "assistant", content: sceneMessage(1, result.scene) }],
      });
      scrollToSection("foresight-turn");
    },
  });

  const pending: PendingAction = decide.isPending
    ? "commit"
    : review.isPending
      ? "review"
      : report.isPending
        ? "report"
        : null;
  const busy = start.isPending || pending !== null;
  // A failed review or commit clears on the next attempt, so the message stays until then.
  const activeError = decide.error ?? review.error;

  const closeScenario = () => {
    review.reset();
    decide.reset();
    report.reset();
    start.reset();
    session.setValue(null);
  };

  const handleNewScenario = () => {
    if (
      current &&
      !current.complete &&
      hasWork(current) &&
      !window.confirm(`Leave the "${current.scenario.theme}" scenario? Its story and your draft are discarded.`)
    ) {
      return;
    }
    closeScenario();
  };

  /** Sets up the next scenario around the weak spot, keeping the user's other settings. */
  const handlePractiseFocus = (focus: string) => {
    closeScenario();
    persisted.form.setValue("custom_instructions", `Train this weak spot: ${focus}`.slice(0, CUSTOM_INSTRUCTIONS_MAX), {
      shouldDirty: true,
    });
    start.execute(persisted.form.getValues());
  };

  const handleDraftChange = (patch: Partial<ForesightSession["draft"]>) => {
    session.setValue((cur) => (cur ? { ...cur, draft: { ...cur.draft, ...patch } } : cur));
  };

  const handleReview = () => {
    if (!current || busy || current.complete || !isReadyToCommit(current.draft)) return;
    decide.reset();
    review.execute({
      scenarioId: current.scenario.id,
      sceneNumber: current.sceneNumber,
      request: requestFor(current),
    });
  };

  // The board asks for a second tap before this runs.
  const handleCommit = () => {
    if (!current || busy || current.complete || !isReadyToCommit(current.draft)) return;
    review.reset();
    decide.execute({ session: current, request: requestFor(current) });
  };

  const handleRetryReport = () => {
    if (!current || busy || !current.complete || current.report) return;
    report.execute({ session: current });
  };

  const handleRate = (rating: ReviewRating) => {
    session.setValue((cur) => (cur ? { ...cur, reviewRating: rating } : cur));
  };

  // The user's own tick of what they saw coming. A finished scenario's history entry follows it.
  const handleMarkSeen = (index: number | null) => {
    if (!current?.consequences) return;
    const total = effectsOf(current.consequences).length;
    const scene = causedByScene(current);
    const seen = markSeen(current.seen, scene, index, total);
    session.setValue((cur) => (cur ? { ...cur, seen } : cur));
    progress.setValue((previous) =>
      previous.map((entry) =>
        entry.scenarioId === current.scenario.id ? { ...entry, foresaw: tallyOf(seen) ?? undefined } : entry,
      ),
    );
  };

  const handleClearProgress = () => {
    const count = progress.value.length;
    const noun = count === 1 ? "finished scenario" : "finished scenarios";
    if (!window.confirm(`Clear all ${count} ${noun} and their scores on this device? This cannot be undone.`)) return;
    progress.setValue([]);
  };

  return (
    <div className={cn("mx-auto w-full space-y-4", current || progress.value.length > 0 ? "max-w-6xl" : "max-w-2xl")}>
      <header className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <div className="min-w-0 flex-1 basis-64 space-y-1">
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Foresight Trainer</h1>
          <p className="text-sm text-muted-foreground">
            {current ? (
              <span>
                <span className="font-medium capitalize text-foreground">{current.scenario.theme}</span>
                {" · "}
                {current.scenario.role} · {current.scenario.setting} · {current.scenario.difficulty},{" "}
                {current.scenario.stakes} stakes
              </span>
            ) : (
              "Practise seeing consequences before they happen: decide, say what you expect, then check it against what follows."
            )}
          </p>
        </div>
        {current && (
          <Button
            type="button"
            variant="outline"
            onClick={handleNewScenario}
            disabled={busy}
            className="h-11 gap-1.5 sm:h-11 lg:h-9"
          >
            <Plus className="h-4 w-4" />
            New scenario
          </Button>
        )}
      </header>

      {/* The header controls live in the navbar. "Clear" asks twice before it discards anything. */}
      <DraftStatus
        status={persisted.status}
        onReset={persisted.resetDraft}
        onClear={() => {
          closeScenario();
          persisted.resetDraft();
        }}
        confirmReset
        disabled={busy}
      />

      {sessions?.offline && (
        <p role="status" className="rounded-md border border-warning/40 bg-warning/10 px-3 py-2 text-xs sm:text-sm">
          Can&apos;t reach the server, so this work is saved on this device only.
        </p>
      )}

      {current ? (
        <ForesightBoard
          session={current}
          pending={pending}
          error={activeError}
          reportError={report.error}
          onDraftChange={handleDraftChange}
          onReview={handleReview}
          onStopReview={review.cancel}
          onCommit={handleCommit}
          onRate={handleRate}
          onMarkSeen={handleMarkSeen}
          onRetryReport={handleRetryReport}
          onPractiseFocus={handlePractiseFocus}
        />
      ) : (
        <div className={cn("grid items-start gap-4", progress.value.length > 0 && "lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]")}>
          <div className="min-w-0 space-y-4">
            <ol aria-label="How a scene works" className="grid gap-2 text-sm sm:grid-cols-3">
              {["Read a tense situation", "Decide, and forecast what follows", "Tick what you saw coming"].map((step, index) => (
                <li key={step} className="flex items-center gap-2 rounded-lg bg-muted/50 px-3 py-2">
                  <span aria-hidden className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-bold">
                    {index + 1}
                  </span>
                  {step}
                </li>
              ))}
            </ol>
            <Card>
              <CardContent className="p-4 sm:p-5">
                <SetupForm form={persisted.form} isPending={start.isPending} error={start.error} onStart={start.execute} />
              </CardContent>
            </Card>
          </div>
          <ForesightProgress
            history={progress.value}
            onClear={handleClearProgress}
            onPractiseFocus={handlePractiseFocus}
          />
        </div>
      )}
    </div>
  );
}
