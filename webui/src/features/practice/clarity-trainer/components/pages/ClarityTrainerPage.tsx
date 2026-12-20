// src/features/practice/clarity-trainer/components/pages/ClarityTrainerPage.tsx
/**
 * Say It Straight page (the Clarity Trainer): generate a communication scenario, respond to it, and
 * get a coach report. Resubmit to re-evaluate, see what changed, and track progress in this session.
 * The tightened version and the gold-standard example are written only when the user asks.
 */
"use client";

import { MessageSquareText } from "lucide-react";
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
  evaluateResponseAction,
  generateScenarioAction,
  goldStandardAction,
  rewriteResponseAction,
} from "../../actions";
import {
  ScenarioFormSchema,
  type BetterVersion,
  type ClarityAttempt,
  type ClarityHistoryEntry,
  type ClarityRound,
  type CommunicationScenario,
  type EvaluateRequest,
  type EvaluateResponse,
  type GoldStandard,
  type RewriteRequest,
  type ScenarioFormValues,
  type ScenarioResponse,
} from "../../types";
import {
  audienceOptions,
  categoryOptions,
  channelOptions,
  difficultyOptions,
  stakesOptions,
  timeLimitOptions,
  toneOptions,
} from "../../lib/options";
import { recordAttempt } from "../../lib/progress";
import { ClarityTrainerResult } from "../results/ClarityTrainerResult";
import { ClarityProgress } from "../ClarityProgress";
import { ClaritySample } from "../ClaritySample";

// v2: rounds now hold several attempts and a scenario id, so older saved rounds are ignored.
const STORAGE_KEY = "practice.clarity-trainer.form.v2";
const ROUND_KEY = "practice.clarity-trainer.round.v2";
// Progress across scenarios. Kept apart from the round, so it survives "New scenario".
const HISTORY_KEY = "practice.clarity-trainer.history.v1";

const DEFAULTS: ScenarioFormValues = {
  difficulty: "random",
  category: "random",
  audience: "random",
  channel: "random",
  tone: "random",
  stakes: "random",
  time_limit: "random",
  user_context: "",
};

/** A request tagged with the round it belongs to, so a late reply for an old round is dropped. */
type RoundScoped<T> = T & { roundId: string };

function hasWork(round: ClarityRound | null): boolean {
  return Boolean(round && (round.attempts.length > 0 || round.draft.trim()));
}

export function ClarityTrainerPage() {
  const persisted = usePersistedForm<ScenarioFormValues, ScenarioResponse>({
    schema: ScenarioFormSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });
  const round = usePersistedState<ClarityRound | null>({
    key: ROUND_KEY,
    initialValue: null,
  });
  const progress = usePersistedState<ClarityHistoryEntry[]>({
    key: HISTORY_KEY,
    initialValue: [],
  });

  const generate = useToolRequest<ScenarioFormValues, ScenarioResponse>({
    run: generateScenarioAction,
    onSuccess: (result: ScenarioResponse) => {
      resetRequests();
      round.setValue({
        id: result.scenario.id,
        createdAt: new Date().toISOString(),
        scenario: result.scenario,
        draft: "",
        attempts: [],
      });
    },
  });

  const evaluate = useToolRequest<
    RoundScoped<EvaluateRequest & { startedAt: string }>,
    { roundId: string; startedAt: string; evaluation: EvaluateResponse }
  >({
    run: async ({ roundId, startedAt, ...request }) => ({
      roundId,
      startedAt,
      evaluation: await evaluateResponseAction(request),
    }),
    onSuccess: ({ roundId, startedAt, evaluation }) => {
      round.setValue((current) => {
        if (!current || current.id !== roundId) return current;
        const attempt: ClarityAttempt = { response: evaluation.user_response, evaluation };
        return { ...current, attempts: [...current.attempts, attempt] };
      });
      progress.setValue((prev) =>
        recordAttempt(prev, {
          roundId,
          title: evaluation.scenario.title,
          startedAt,
          score: evaluation.feedback.score,
          fillers: evaluation.analysis.filler_words,
        }),
      );
    },
  });

  const rewrite = useToolRequest<
    RoundScoped<RewriteRequest & { attemptIndex: number }>,
    { roundId: string; attemptIndex: number; better_version: BetterVersion }
  >({
    run: async ({ roundId, attemptIndex, ...request }) => {
      const result = await rewriteResponseAction(request);
      return { roundId, attemptIndex, better_version: result.better_version };
    },
    onSuccess: ({ roundId, attemptIndex, better_version }) => {
      round.setValue((current) => {
        if (!current || current.id !== roundId) return current;
        const attempts = current.attempts.map((attempt, index) =>
          index === attemptIndex ? { ...attempt, rewrite: better_version } : attempt,
        );
        return { ...current, attempts };
      });
    },
  });

  const goldRequest = useToolRequest<
    { roundId: string; scenario: CommunicationScenario },
    { roundId: string; gold: GoldStandard }
  >({
    run: async ({ roundId, scenario }) => {
      const result = await goldStandardAction({ scenario });
      return { roundId, gold: result.gold_standard };
    },
    onSuccess: ({ roundId, gold }) => {
      round.setValue((current) => (current && current.id === roundId ? { ...current, gold } : current));
    },
  });

  const errors = persisted.form.formState.errors;
  const hasFieldErrors = Object.keys(errors).length > 0;
  const current = round.value;
  const busy = generate.isPending || evaluate.isPending || rewrite.isPending || goldRequest.isPending;

  const resetRequests = () => {
    evaluate.reset();
    rewrite.reset();
    goldRequest.reset();
  };

  /** Asks before anything that would discard attempts or text the user wrote. */
  const confirmDiscard = (): boolean => {
    if (!hasWork(current)) return true;
    const count = current?.attempts.length ?? 0;
    const message =
      count > 0
        ? `Discard this scenario and your ${count} attempt${count === 1 ? "" : "s"}? This cannot be undone.`
        : "Discard this scenario and the text you wrote? This cannot be undone.";
    return window.confirm(message);
  };

  const discardRound = () => {
    resetRequests();
    round.setValue(null);
    persisted.resetDraft();
  };

  const handleGenerate = (values: ScenarioFormValues) => {
    if (!confirmDiscard()) return;
    generate.execute(values);
  };

  const handleNewScenario = () => {
    if (!confirmDiscard()) return;
    discardRound();
  };

  const handleEvaluate = (response: string) => {
    if (!current) return;
    const trimmed = response.trim();
    if (!trimmed) return;
    // Keep the submitted text in the box, so the user can change a word and resubmit.
    round.setValue({ ...current, draft: trimmed });
    evaluate.execute({
      roundId: current.id,
      startedAt: current.createdAt,
      scenario: current.scenario,
      user_response: trimmed,
    });
  };

  const handleRequestRewrite = () => {
    if (!current || current.attempts.length === 0) return;
    const attemptIndex = current.attempts.length - 1;
    const attempt = current.attempts[attemptIndex];
    rewrite.execute({
      roundId: current.id,
      attemptIndex,
      scenario: current.scenario,
      user_response: attempt.response,
      core_message: attempt.evaluation.analysis.core_message,
    });
  };

  const handleRequestGold = () => {
    if (!current || current.gold) return;
    goldRequest.execute({ roundId: current.id, scenario: current.scenario });
  };

  const handleDraftChange = (draft: string) => {
    if (current) round.setValue({ ...current, draft });
  };

  const handleClearProgress = () => {
    if (!window.confirm("Clear your progress for this session? Scores and filler-word counts will be removed. Your scenarios are not affected.")) {
      return;
    }
    progress.setValue([]);
  };

  return (
    <ExplainerPageShell
      title="Say It Straight"
      description="Practice crisp, direct communication on a realistic scenario. Resubmit a revised response to see how it improves, and ask for a tightened version when you want one."
      hasResult={Boolean(current)}
      headerAction={
        <DraftStatus
          status={persisted.status}
          onReset={discardRound}
          onClear={discardRound}
          confirmReset
          disabled={busy}
        />
      }
      form={
        <>
          <form onSubmit={persisted.form.handleSubmit(handleGenerate)} className="space-y-4">
            <details className="group rounded-lg border border-border" open={hasFieldErrors || undefined}>
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-3 text-sm font-medium">
                Customize the scenario
                <span className="text-xs font-normal text-muted-foreground group-open:hidden">Random unless you change it</span>
              </summary>
              <div className="space-y-4 border-t border-border p-3">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <SelectField
                    label="Difficulty"
                    name="difficulty"
                    htmlFor="clarity_difficulty"
                    control={persisted.form.control}
                    options={difficultyOptions}
                    disabled={generate.isPending}
                    error={errors.difficulty?.message}
                  />
                  <SelectField
                    label="Stakes"
                    name="stakes"
                    htmlFor="clarity_stakes"
                    control={persisted.form.control}
                    options={stakesOptions}
                    disabled={generate.isPending}
                    error={errors.stakes?.message}
                  />
                </div>
                <CustomSelectField
                  label="Scenario Category"
                  name="category"
                  htmlFor="clarity_category"
                  control={persisted.form.control}
                  options={categoryOptions}
                  disabled={generate.isPending}
                  customPlaceholder="e.g. Quarterly business review, Vendor dispute"
                  error={errors.category?.message}
                />
                <CustomSelectField
                  label="Who You Are Speaking To"
                  name="audience"
                  htmlFor="clarity_audience"
                  control={persisted.form.control}
                  options={audienceOptions}
                  disabled={generate.isPending}
                  customPlaceholder="e.g. Head of Legal, Parent, Hiring panel"
                  error={errors.audience?.message}
                />
                <CustomSelectField
                  label="Channel"
                  name="channel"
                  htmlFor="clarity_channel"
                  control={persisted.form.control}
                  options={channelOptions}
                  disabled={generate.isPending}
                  customPlaceholder="e.g. Slack huddle, Voicemail, Town hall"
                  error={errors.channel?.message}
                />
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <SelectField
                    label="Tone"
                    name="tone"
                    htmlFor="clarity_tone"
                    control={persisted.form.control}
                    options={toneOptions}
                    disabled={generate.isPending}
                    error={errors.tone?.message}
                  />
                  <SelectField
                    label="Ideal Length"
                    name="time_limit"
                    htmlFor="clarity_time_limit"
                    control={persisted.form.control}
                    options={timeLimitOptions}
                    disabled={generate.isPending}
                    error={errors.time_limit?.message}
                  />
                </div>
                <InputField
                  label="Your Context (optional)"
                  htmlFor="clarity_context"
                  placeholder="e.g. Software engineer, manager"
                  disabled={generate.isPending}
                  hint="Your role or industry helps the scenario feel real."
                  {...persisted.form.register("user_context")}
                  error={errors.user_context?.message}
                />
              </div>
            </details>
            <p className="text-xs text-muted-foreground">
              Anything you leave on Random is chosen for you. Generate to start with the defaults.
            </p>
            <FormActions
              isPending={generate.isPending}
              error={generate.error}
              submitLabel="Generate scenario"
              submitPendingLabel="Creating scenario…"
            />
          </form>
          <div className="mt-4">
            <ClarityProgress history={progress.value} onClear={handleClearProgress} />
          </div>
        </>
      }
      result={
        current ? (
          <ClarityTrainerResult
            key={current.id}
            round={current}
            isPending={evaluate.isPending}
            error={evaluate.error}
            isRewritePending={rewrite.isPending}
            rewriteError={rewrite.error}
            isGoldPending={goldRequest.isPending}
            goldError={goldRequest.error}
            onDraftChange={handleDraftChange}
            onEvaluate={handleEvaluate}
            onRequestRewrite={handleRequestRewrite}
            onRequestGold={handleRequestGold}
            onNewScenario={handleNewScenario}
          />
        ) : (
          <div className="space-y-4">
            <EmptyResult
              icon={MessageSquareText}
              title="No scenario yet"
              description="Generate a scenario to respond to. Every scenario is new, even with the same settings. Customize it first if you want a specific setting."
            />
            <ClaritySample />
          </div>
        )
      }
    />
  );
}
