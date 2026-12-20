// src/features/practice/negotiation/components/pages/NegotiationPage.tsx
/**
 * Negotiation Practice page: set up a negotiation (every setting defaults to Random), trade messages
 * with the opponent, ask the coach to review drafts beside the chat, then get a session report.
 * Finished negotiations are kept in a progress list on this device.
 */
"use client";

import { Handshake } from "lucide-react";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import { InputField, SelectField } from "@/features/learning/explainer/components/fields";
import { CustomSelectField } from "@/features/practice/components/fields/CustomSelectField";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { usePersistedState } from "@/features/learning/explainer/hooks/usePersistedState";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import {
  evaluateSessionAction,
  generateScenarioAction,
  opponentTurnAction,
  reviewDraftAction,
} from "../../actions";
import { recordSession } from "../../lib/progress";
import {
  RANDOM_CHOICE,
  ScenarioFormSchema,
  type ChatMessage,
  type DraftReview,
  type EvaluateSessionResponse,
  type NegotiationHistoryEntry,
  type NegotiationScenarioRecord,
  type NegotiationSession,
  type ScenarioFormValues,
  type ScenarioResponse,
  type TurnResponse,
} from "../../types";
import { difficultyOptions, domainOptions, opponentStyleOptions, stakesOptions } from "../../lib/options";
import { NegotiationBoard } from "../results/NegotiationBoard";
import { NegotiationProgress } from "../NegotiationProgress";

// v2: the form defaults are now Random, and the session holds coach reviews. Older saves are ignored.
const STORAGE_KEY = "practice.negotiation.form.v2";
const SESSION_KEY = "practice.negotiation.session.v2";
// Progress across negotiations. Kept apart from the session, so it survives "New negotiation".
const HISTORY_KEY = "practice.negotiation.history.v1";

const DEFAULTS: ScenarioFormValues = {
  difficulty: RANDOM_CHOICE,
  stakes: RANDOM_CHOICE,
  domain: RANDOM_CHOICE,
  opponent_style: RANDOM_CHOICE,
  user_context: "",
};

function openingSession(scenario: NegotiationScenarioRecord, opening: string): NegotiationSession {
  const history: ChatMessage[] = [{ role: "opponent", message: opening }];
  return {
    scenario,
    history,
    log: [{ role: "assistant", content: opening }],
    reviews: [],
    draft: "",
    finalOutcome: "",
    complete: false,
    report: null,
  };
}

function hasWork(session: NegotiationSession | null): boolean {
  if (!session) return false;
  return session.history.some((item) => item.role === "user") || session.reviews.length > 0 || session.draft.trim() !== "";
}

export function NegotiationPage() {
  const persisted = usePersistedForm<ScenarioFormValues, ScenarioResponse>({
    schema: ScenarioFormSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });
  const session = usePersistedState<NegotiationSession | null>({
    key: SESSION_KEY,
    initialValue: null,
  });
  const progress = usePersistedState<NegotiationHistoryEntry[]>({
    key: HISTORY_KEY,
    initialValue: [],
  });

  const generate = useToolRequest<ScenarioFormValues, ScenarioResponse>({
    run: generateScenarioAction,
    onSuccess: (result) => {
      resetRequests();
      session.setValue(openingSession(result.scenario, result.opening_message));
    },
  });

  // Each reply is tagged with the scenario it was asked for, so a late reply for an old negotiation is dropped.
  const turn = useToolRequest<
    { session: NegotiationSession; message: string },
    { scenarioId: string; message: string; response: TurnResponse }
  >({
    run: async ({ session: current, message }) => ({
      scenarioId: current.scenario.id,
      message,
      response: await opponentTurnAction({
        scenario: current.scenario,
        conversation_history: current.history,
        user_last_message: message,
      }),
    }),
    onSuccess: ({ scenarioId, message, response }) => {
      session.setValue((current) => {
        if (!current || current.scenario.id !== scenarioId || current.complete) return current;
        return {
          ...current,
          // The message is now in the chat, so clear the box. If the user typed more meanwhile, keep it.
          draft: current.draft.trim() === message ? "" : current.draft,
          history: [
            ...current.history,
            { role: "user", message },
            { role: "opponent", message: response.opponent_reply },
          ],
          log: [
            ...current.log,
            { role: "user", content: message },
            { role: "assistant", content: response.opponent_reply },
          ],
        };
      });
    },
  });

  // The coach reads a draft that was not sent. Its result goes to the coach panel, never into the chat.
  const coach = useToolRequest<
    { session: NegotiationSession; draft: string },
    { scenarioId: string; draft: string; review: DraftReview }
  >({
    run: async ({ session: current, draft }) => ({
      scenarioId: current.scenario.id,
      draft,
      review: await reviewDraftAction({
        scenario: current.scenario,
        conversation_history: current.history,
        draft,
      }),
    }),
    onSuccess: ({ scenarioId, draft, review }) => {
      session.setValue((current) => {
        if (!current || current.scenario.id !== scenarioId) return current;
        const saved = { id: crypto.randomUUID(), draft, createdAt: new Date().toISOString(), review };
        return { ...current, reviews: [saved, ...current.reviews] };
      });
    },
  });

  const evaluate = useToolRequest<
    { session: NegotiationSession; outcome: string },
    {
      scenarioId: string;
      scenario: NegotiationScenarioRecord;
      outcome: string;
      reviewCount: number;
      response: EvaluateSessionResponse;
    }
  >({
    run: async ({ session: current, outcome }) => ({
      scenarioId: current.scenario.id,
      scenario: current.scenario,
      outcome,
      reviewCount: current.reviews.length,
      response: await evaluateSessionAction({
        scenario: current.scenario,
        conversation_history: current.history,
        final_outcome: outcome,
      }),
    }),
    onSuccess: ({ scenarioId, scenario, outcome, reviewCount, response }) => {
      session.setValue((current) =>
        current && current.scenario.id === scenarioId
          ? { ...current, complete: true, finalOutcome: outcome, report: response }
          : current,
      );
      progress.setValue((previous) =>
        recordSession(previous, {
          scenarioId,
          title: scenario.title,
          domain: scenario.domain,
          difficulty: scenario.difficulty,
          score: response.overall_score,
          outcome,
          reviewCount,
          endedAt: new Date().toISOString(),
        }),
      );
    },
  });

  const errors = persisted.form.formState.errors;
  const hasFieldErrors = Object.keys(errors).length > 0;
  const current = session.value;
  const busy = generate.isPending || turn.isPending || coach.isPending || evaluate.isPending;

  function resetRequests() {
    turn.reset();
    coach.reset();
    evaluate.reset();
  }

  /** Stops waiting for every reply in flight. Late replies are dropped, so nothing reappears in the new session. */
  const abandonRequests = () => {
    turn.cancel();
    coach.cancel();
    evaluate.cancel();
  };

  /** Asks before anything that would discard messages, reviews or text the user wrote. */
  const confirmDiscard = (): boolean => {
    if (!hasWork(current)) return true;
    return window.confirm(
      "Discard this negotiation, its messages and its coach reviews? This cannot be undone. Your progress list is kept.",
    );
  };

  const discardSession = () => {
    abandonRequests();
    resetRequests();
    session.setValue(null);
    persisted.resetDraft();
  };

  const handleGenerate = (values: ScenarioFormValues) => {
    if (!confirmDiscard()) return;
    abandonRequests();
    generate.execute(values);
  };

  const handleDraftChange = (draft: string) => {
    session.setValue((previous) => (previous ? { ...previous, draft } : previous));
  };

  const handleSubmitToNpc = (message: string) => {
    if (current && !current.complete) turn.execute({ session: current, message });
  };

  const handleReview = (draft: string) => {
    if (current && !current.complete) coach.execute({ session: current, draft });
  };

  const handleEvaluate = (outcome: string) => {
    if (current && !current.complete) evaluate.execute({ session: current, outcome });
  };

  const handleClearProgress = () => {
    const count = progress.value.length;
    if (
      !window.confirm(
        `Clear your progress list? This removes ${count} finished negotiation${count === 1 ? "" : "s"} and their scores. Your current negotiation is not affected.`,
      )
    ) {
      return;
    }
    progress.setValue([]);
  };

  /** The draft menu's "Clear saved draft" also ends this negotiation, so it asks first, like Discard. */
  const clearSession = () => {
    if (confirmDiscard()) discardSession();
  };

  return (
    <ExplainerPageShell
      title="Negotiation Practice"
      description="Trade offers with an AI opponent. Submit a message to the opponent, or ask the coach to review a draft first. The coach never shows up in the opponent's view."
      hasResult={Boolean(current)}
      busy={generate.isPending}
      busyLabel="Setting the scene…"
      onStop={generate.cancel}
      headerAction={
        <DraftStatus
          status={persisted.status}
          onReset={persisted.resetDraft}
          onClear={clearSession}
          confirmReset
          disabled={busy}
        />
      }
      form={
        <>
          <form onSubmit={persisted.form.handleSubmit(handleGenerate)} className="space-y-4">
            <details className="group rounded-lg border border-border" open={hasFieldErrors || undefined}>
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 rounded-lg px-3 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
                Customize the negotiation
                <span className="text-xs font-normal text-muted-foreground group-open:hidden">Random unless you change it</span>
              </summary>
              <div className="space-y-4 border-t border-border p-3">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <SelectField
                    label="Difficulty"
                    name="difficulty"
                    htmlFor="negotiation_difficulty"
                    control={persisted.form.control}
                    options={difficultyOptions}
                    disabled={generate.isPending}
                    error={errors.difficulty?.message}
                  />
                  <SelectField
                    label="Stakes"
                    name="stakes"
                    htmlFor="negotiation_stakes"
                    control={persisted.form.control}
                    options={stakesOptions}
                    disabled={generate.isPending}
                    error={errors.stakes?.message}
                  />
                </div>
                <CustomSelectField
                  label="Domain"
                  name="domain"
                  htmlFor="negotiation_domain"
                  control={persisted.form.control}
                  options={domainOptions}
                  disabled={generate.isPending}
                  customPlaceholder="e.g. Office lease renewal, Acquisition terms"
                  error={errors.domain?.message}
                />
                <CustomSelectField
                  label="Opponent style"
                  name="opponent_style"
                  htmlFor="negotiation_opponent_style"
                  control={persisted.form.control}
                  options={opponentStyleOptions}
                  disabled={generate.isPending}
                  customPlaceholder="e.g. Passive-aggressive, Deadline-driven"
                  error={errors.opponent_style?.message}
                />
                <InputField
                  label="Your context (optional)"
                  htmlFor="negotiation_context"
                  placeholder="e.g. Product manager at a startup"
                  disabled={generate.isPending}
                  hint="Your role or background helps the scenario feel real."
                  {...persisted.form.register("user_context")}
                  error={errors.user_context?.message}
                />
              </div>
            </details>
            <p className="text-xs text-muted-foreground">
              Anything you leave on Random is chosen for you. Start to get a new negotiation with the defaults.
            </p>
            <FormActions
              isPending={generate.isPending}
              error={generate.error}
              submitLabel={current ? "Start a new negotiation" : "Start negotiation"}
              submitPendingLabel="Setting the scene…"
              note="Your settings and context are sent to your AI model to write the scenario."
            />
          </form>
          <div className="mt-4">
            <NegotiationProgress history={progress.value} onClear={handleClearProgress} />
          </div>
        </>
      }
      result={
        current ? (
          <NegotiationBoard
            key={current.scenario.id}
            session={current}
            turnPending={turn.isPending}
            reviewPending={coach.isPending}
            evaluatePending={evaluate.isPending}
            turnError={turn.error}
            reviewError={coach.error}
            evaluateError={evaluate.error}
            onDraftChange={handleDraftChange}
            onSubmitToNpc={handleSubmitToNpc}
            onReview={handleReview}
            onEvaluate={handleEvaluate}
            onStopWaiting={abandonRequests}
          />
        ) : (
          <EmptyResult
            icon={Handshake}
            title="No negotiation yet"
            description="Start with the random defaults, or customize the setup for a specific case, such as a salary talk with a tough opponent or a lease renewal."
          />
        )
      }
    />
  );
}
