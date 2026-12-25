// src/features/practice/negotiation/components/pages/NegotiationPage.tsx
/**
 * Negotiation Practice page: set up a negotiation (every setting defaults to Random), trade messages
 * with the opponent, ask the coach to review drafts beside the chat, then get a session report.
 * Finished negotiations are kept in a progress list on this device, and on the account if the person turns that on.
 */
"use client";

import Link from "next/link";
import { Handshake } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import { SelectField, TextareaField } from "@/features/learning/explainer/components/fields";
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
import { SaveToggle } from "@/features/people/components/SaveToggle";
import { useAccountHistory } from "@/features/people/components/use-history";
import type { NegotiationItem } from "@/features/people/lib/model";
import { unwrapAction } from "@/lib/action-result";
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

const EXAMPLES = [
  { label: "Chores at home", text: "My flatmate and I disagree about who cleans. I want a fair plan we will both keep." },
  { label: "Screen time", text: "I want to agree screen time rules with my teenager that we can both live with." },
  { label: "Family plans", text: "My family expects me at every weekend visit. I want to agree something less often without hurting anyone." },
  { label: "Ask for a raise", text: "I want to ask my manager for a raise. I have taken on more responsibility this year, but budgets are tight." },
  { label: "Rent increase", text: "My landlord wants to raise my rent at renewal. I like the flat and have always paid on time." },
  { label: "Freelance rate", text: "A client says my freelance rate is too high and asks for a discount on a three-month project." },
  { label: "Push back a deadline", text: "A stakeholder wants a release two weeks early with no extra people. I need to protect scope or the date." },
];

/** What may go to the account: no outcome text, which the person wrote. */
function toItem({ scenarioId, title, domain, difficulty, score, reviewCount, endedAt, categories }: NegotiationHistoryEntry): NegotiationItem {
  return { id: scenarioId, title: title.slice(0, 200), domain: domain.slice(0, 100), difficulty, score, reviewCount, endedAt, categories };
}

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
    position: undefined,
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

  const account = useAccountHistory<NegotiationItem>(
    "negotiation",
    progress.value.map((entry) => toItem(entry)),
  );

  const generate = useToolRequest<ScenarioFormValues, ScenarioResponse>({
    run: (input) => generateScenarioAction(input).then(unwrapAction),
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
      response: unwrapAction(await opponentTurnAction({
        scenario: current.scenario,
        conversation_history: current.history,
        user_last_message: message,
      })),
    }),
    onSuccess: ({ scenarioId, message, response }) => {
      session.setValue((current) => {
        if (!current || current.scenario.id !== scenarioId || current.complete) return current;
        return {
          ...current,
          position: response.internal_position,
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
      review: unwrapAction(await reviewDraftAction({
        scenario: current.scenario,
        conversation_history: current.history,
        draft,
      })),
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
      response: unwrapAction(await evaluateSessionAction({
        scenario: current.scenario,
        conversation_history: current.history,
        final_outcome: outcome,
      })),
    }),
    onSuccess: ({ scenarioId, scenario, outcome, reviewCount, response }) => {
      session.setValue((current) =>
        current && current.scenario.id === scenarioId
          ? { ...current, complete: true, finalOutcome: outcome, report: response }
          : current,
      );
      const entry: NegotiationHistoryEntry = {
        scenarioId,
        title: scenario.title,
        domain: scenario.domain,
        difficulty: scenario.difficulty,
        score: response.overall_score,
        outcome,
        reviewCount,
        endedAt: new Date().toISOString(),
        categories: response.scores_by_category,
      };
      progress.setValue((previous) => recordSession(previous, entry));
      void account.add(toItem(entry));
    },
  });

  const errors = persisted.form.formState.errors;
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

  /** Same brief, fresh talk. A new id keeps the earlier score in the progress list. */
  const handleRetry = () => {
    if (!current) return;
    abandonRequests();
    resetRequests();
    const scenario = { ...current.scenario, id: crypto.randomUUID() };
    session.setValue(openingSession(scenario, scenario.starting_stance_opponent));
  };

  const handleClearProgress = () => {
    const count = account.items.length;
    if (
      !window.confirm(
        `Clear your progress list? This removes ${count} finished negotiation${count === 1 ? "" : "s"} and their scores. Your current negotiation is not affected.`,
      )
    ) {
      return;
    }
    progress.setValue([]);
    if (account.on) void account.clear();
  };

  /** The draft menu's "Clear saved draft" also ends this negotiation, so it asks first, like Discard. */
  const clearSession = () => {
    if (confirmDiscard()) discardSession();
  };

  return (
    <ExplainerPageShell
      title="Negotiation Practice"
      description="Rehearse a talk about pay, price or terms before the real one. The other side has hidden limits, a coach checks your lines, and the debrief shows what you could have got."
      hasResult={Boolean(current)}
      backLabel="Back to setup"
      resultLabel={current?.complete ? "View debrief" : "Back to negotiation"}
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
          <form
            onSubmit={persisted.form.handleSubmit(handleGenerate)}
            className="space-y-4 max-lg:[&_[data-slot=select-trigger]]:h-11!"
          >
            <div className="space-y-2">
              <TextareaField
                label="What do you want to practise? (optional)"
                htmlFor="negotiation_context"
                rows={3}
                placeholder="e.g. I'm asking for a raise from $90k to $105k. My manager says budgets are tight."
                disabled={generate.isPending}
                hint="Describe your real situation, or leave it empty for a surprise."
                {...persisted.form.register("user_context")}
                error={errors.user_context?.message}
              />
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Examples">
                {EXAMPLES.map((example) => (
                  <Button
                    key={example.label}
                    type="button"
                    variant="outline"
                    className="h-11 max-lg:h-11! rounded-full text-xs lg:h-7"
                    disabled={generate.isPending}
                    onClick={() => persisted.form.setValue("user_context", example.text, { shouldDirty: true })}
                  >
                    {example.label}
                  </Button>
                ))}
              </div>
            </div>
            <details className="rounded-lg border border-border">
              <summary className="flex min-h-11 cursor-pointer items-center rounded-lg px-3 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
                New to negotiating? Three ideas first
              </summary>
              <ul className="list-disc space-y-1 border-t border-border py-3 pr-3 pl-8 text-sm">
                <li>Walk-away: decide before you start what you will do if there is no deal, and the least you would accept.</li>
                <li>Ask open questions (what, how) to learn what they need: “What makes that date important?”</li>
                <li>Trade, do not just give: “I can do that if you can do this.”</li>
              </ul>
              <p className="border-t border-border px-3 text-sm">
                <Link href="/skills/negotiation" className="inline-flex min-h-11 items-center font-medium underline underline-offset-4">Step by step, easiest first</Link>
              </p>
            </details>
            <details className="group rounded-lg border border-border" open={Boolean(errors.difficulty || errors.stakes || errors.domain || errors.opponent_style) || undefined}>
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 rounded-lg px-3 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
                More options
                <span className="text-xs font-normal text-muted-foreground group-open:hidden">Difficulty, stakes, opponent</span>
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
              </div>
            </details>
            <FormActions
              isPending={generate.isPending}
              error={generate.error}
              submitLabel={current ? "Start a new negotiation" : "Start negotiation"}
              submitPendingLabel="Setting the scene…"
              note="Your description and settings are sent to your AI model. Leave out names and confidential details."
            />
          </form>
          <div className="mt-4">
            <NegotiationProgress history={account.items} onClear={handleClearProgress} />
            <SaveToggle on={account.on} busy={account.busy} error={account.error} onChange={(on) => {
              // Keep a copy on this device before the account copy is deleted.
              if (!on) progress.setValue(account.items.map(({ id, ...item }) => ({ scenarioId: id, outcome: "", ...item })));
              void account.setSaving(on);
            }} />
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
            onRetry={handleRetry}
          />
        ) : (
          <EmptyResult
            icon={Handshake}
            title="No negotiation yet"
            description="Describe the conversation you are dreading, or just press Start. You get a brief with your goal and walk-away point, then the other side makes the first move."
          />
        )
      }
    />
  );
}
