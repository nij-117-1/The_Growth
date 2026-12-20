// src/features/practice/battleground/components/pages/BattlegroundPage.tsx
/**
 * Battleground Simulator page: set up a battle (every setting defaults to Random), commit a move
 * each round, and get adjudicated. Setup and the first challenge are separate calls, so a failed
 * opening does not lose the setup. Battles are saved on this device, and finished ones go to a
 * history list.
 */
"use client";

import { useState } from "react";
import { Swords } from "lucide-react";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import {
  InputField,
  SelectField,
  TextareaField,
} from "@/features/learning/explainer/components/fields";
import { CustomSelectField } from "@/features/practice/components/fields/CustomSelectField";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { usePersistedState } from "@/features/learning/explainer/hooks/usePersistedState";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { openingChallengeAction, resolveRoundAction, setupBattleAction } from "../../actions";
import { archiveEntry, MAX_ARCHIVE } from "../../lib/archive";
import { useTwoTap } from "../../hooks/useTwoTap";
import {
  BattleStartFormSchema,
  RANDOM_CHOICE,
  type ActionResult,
  type BattleArchiveEntry,
  type BattleChallengeResponse,
  type BattleContext,
  type BattleEvaluation,
  type BattleRoundRecord,
  type BattleRoundResponse,
  type BattleSetupResponse,
  type BattleStartFormValues,
  type BattlegroundSession,
} from "../../types";
import {
  combatStyleOptions,
  difficultyOptions,
  domainOptions,
  expertiseOptions,
} from "../../lib/options";
import { BattlegroundBoard } from "../results/BattlegroundBoard";
import { BattlegroundHistory } from "../BattlegroundHistory";

// v2 keys hold the current battle. v1 history is new, so it starts at v1.
const STORAGE_KEY = "practice.battleground.form.v2";
const SESSION_KEY = "practice.battleground.session.v2";
const HISTORY_KEY = "practice.battleground.history.v1";
const EMPTY_ARCHIVE: BattleArchiveEntry[] = [];

const DEFAULTS: BattleStartFormValues = {
  name: "",
  expertise: RANDOM_CHOICE,
  preferred_style: RANDOM_CHOICE,
  background: "",
  topic: RANDOM_CHOICE,
  difficulty: RANDOM_CHOICE,
  custom_notes: "",
};

interface RoundOutcome {
  before: BattlegroundSession;
  challenge: BattleChallengeResponse;
  move: string;
  response: BattleRoundResponse;
  userHealth: number;
  opponentHealth: number;
  terminated: boolean;
  reason: string;
}

/** Turns a failed action into an error the hook can show. The message is already readable. */
function unwrap<T>(result: ActionResult<T>): T {
  if (!result.ok) throw new Error(result.error);
  return result.data;
}

function clamp(value: number): number {
  return Math.max(0, Math.min(100, value));
}

/** The battle as it stands after setup, before the first challenge arrives. */
function pendingSession(setup: BattleSetupResponse): BattlegroundSession {
  return {
    id: setup.id,
    context: setup.context,
    expertise: setup.expertise_used,
    combatStyle: setup.style_used,
    missionObjective: setup.mission_objective,
    rulesOfEngagement: setup.rules_of_engagement,
    opponentStrategy: setup.opponent_strategy,
    opponentFirstImpression: setup.opponent_first_impression,
    userHealth: setup.initial_user_health,
    opponentHealth: setup.initial_opponent_health,
    opponentLearningLog: "",
    roundNumber: 1,
    currentChallenge: null,
    rounds: [],
    lastEvaluation: null,
    lastMove: "",
    isActive: true,
    terminationReason: "",
    draft: "",
  };
}

/** Why the battle ended after a round. Empty while it continues. */
function endReason(evaluation: BattleEvaluation, userHealth: number, opponentHealth: number): string {
  if (!evaluation.is_terminated && userHealth > 0 && opponentHealth > 0) return "";
  return (
    evaluation.termination_reason ||
    (userHealth <= 0
      ? "Your forces were overwhelmed and the mission is lost."
      : opponentHealth <= 0
        ? "The opponent is eliminated. Mission accomplished."
        : "The simulation concluded.")
  );
}

/** A battle with moves or typed text in it, still in progress. Used to decide whether to confirm. */
function hasWork(session: BattlegroundSession | null): boolean {
  if (!session || !session.isActive) return false;
  return session.rounds.length > 0 || session.draft.trim() !== "";
}

export function BattlegroundPage() {
  const persisted = usePersistedForm<BattleStartFormValues, unknown>({
    schema: BattleStartFormSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });
  const session = usePersistedState<BattlegroundSession | null>({
    key: SESSION_KEY,
    initialValue: null,
  });
  const archive = usePersistedState<BattleArchiveEntry[]>({
    key: HISTORY_KEY,
    initialValue: EMPTY_ARCHIVE,
  });

  const [phase, setPhase] = useState<"idle" | "setup" | "opening">("idle");
  const [startError, setStartError] = useState<string | null>(null);
  const replace = useTwoTap();

  // One model call judges the move and sets the next challenge. The result is tagged with the battle
  // it was asked for, so a late reply for an old battle is dropped.
  const round = useToolRequest<{ session: BattlegroundSession; move: string }, RoundOutcome>({
    run: async ({ session: before, move }) => {
      const challenge = before.currentChallenge;
      if (!challenge) throw new Error("No active challenge in this battle.");
      const response = unwrap(
        await resolveRoundAction({
          context: before.context,
          round_number: before.roundNumber,
          current_challenge: challenge,
          user_response: move,
          user_health: before.userHealth,
          opponent_health: before.opponentHealth,
          opponent_learning_log: before.opponentLearningLog,
        }),
      );
      const userHealth = clamp(before.userHealth + response.evaluation.hp_delta_user);
      const opponentHealth = clamp(before.opponentHealth + response.evaluation.hp_delta_opponent);
      const terminated =
        response.evaluation.is_terminated || userHealth <= 0 || opponentHealth <= 0;
      return {
        before,
        challenge,
        move,
        response,
        userHealth,
        opponentHealth,
        terminated,
        reason: terminated ? endReason(response.evaluation, userHealth, opponentHealth) : "",
      };
    },
    onSuccess: (outcome) => {
      const { evaluation } = outcome.response;
      const record: BattleRoundRecord = {
        round: outcome.before.roundNumber,
        tactic: outcome.challenge.tactic_type,
        move: outcome.move,
        score: evaluation.score,
        feedback: evaluation.feedback,
      };
      const rounds = [...outcome.before.rounds, record];

      session.setValue((current) => {
        if (!current || current.id !== outcome.before.id || !current.isActive) return current;
        return {
          ...current,
          userHealth: outcome.userHealth,
          opponentHealth: outcome.opponentHealth,
          opponentLearningLog: outcome.response.opponent_learning_log,
          roundNumber: outcome.terminated ? current.roundNumber : current.roundNumber + 1,
          currentChallenge: outcome.terminated ? null : outcome.response.next_challenge,
          rounds,
          lastEvaluation: evaluation,
          lastMove: outcome.move,
          isActive: !outcome.terminated,
          terminationReason: outcome.reason,
          // The move is now in the record, so clear the box. If the user typed more meanwhile, keep it.
          draft: current.draft.trim() === outcome.move ? "" : current.draft,
        };
      });

      if (outcome.terminated) {
        const entry = archiveEntry(outcome.before, rounds, outcome.reason);
        archive.setValue((list) => [entry, ...list].slice(0, MAX_ARCHIVE));
      }
    },
  });

  const errors = persisted.form.formState.errors;
  const hasFieldErrors = Object.keys(errors).length > 0;
  const current = session.value;
  const pendingOpening = Boolean(current?.isActive && !current.currentChallenge);
  const starting = phase !== "idle";
  const busy = starting || round.isPending;

  /** Asks the model for the first challenge. A failure keeps the battle, and the user can retry. */
  async function requestOpening(
    context: BattleContext,
    battleId: string,
    userHealth: number,
    opponentHealth: number,
  ) {
    setPhase("opening");
    setStartError(null);
    const result = await openingChallengeAction({
      context,
      user_health: userHealth,
      opponent_health: opponentHealth,
    });
    setPhase("idle");
    if (!result.ok) {
      setStartError(result.error);
      return;
    }
    const opening = result.data;
    session.setValue((prev) =>
      prev && prev.id === battleId && prev.isActive && !prev.currentChallenge
        ? {
            ...prev,
            currentChallenge: opening.challenge,
            opponentLearningLog: opening.opponent_learning_log,
          }
        : prev,
    );
  }

  /** Setup first. The battle is saved as soon as it succeeds, so a later failure cannot lose it. */
  async function startBattle(values: BattleStartFormValues) {
    setPhase("setup");
    setStartError(null);
    const result = await setupBattleAction(values);
    if (!result.ok) {
      setPhase("idle");
      setStartError(result.error);
      return;
    }
    const setup = result.data;
    // cancel() stops any round still in flight for the old battle, so it cannot land in history.
    round.cancel();
    round.reset();
    session.setValue(pendingSession(setup));
    await requestOpening(
      setup.context,
      setup.id,
      setup.initial_user_health,
      setup.initial_opponent_health,
    );
  }

  const discardBattle = () => {
    round.cancel();
    round.reset();
    session.setValue(null);
    persisted.resetDraft();
    setStartError(null);
  };

  const handleFormSubmit = (values: BattleStartFormValues) => {
    if (hasWork(current) && !replace.armed) {
      replace.arm();
      return;
    }
    replace.disarm();
    void startBattle(values);
  };

  const handleRetryOpening = () => {
    if (current && pendingOpening) {
      void requestOpening(current.context, current.id, current.userHealth, current.opponentHealth);
    }
  };

  const handleEnd = () => {
    if (!current || !current.isActive) return;
    const reason = "You ended the battle early. The opponent keeps the ground.";
    session.setValue((prev) =>
      prev && prev.id === current.id && prev.isActive
        ? { ...prev, isActive: false, currentChallenge: null, terminationReason: reason, draft: "" }
        : prev,
    );
    if (current.rounds.length > 0) {
      const entry = archiveEntry(current, current.rounds, reason);
      archive.setValue((list) => [entry, ...list].slice(0, MAX_ARCHIVE));
    }
  };

  const handleDraftChange = (draft: string) => {
    session.setValue((previous) => (previous ? { ...previous, draft } : previous));
  };

  const handleCommit = (move: string) => {
    if (current && current.isActive && current.currentChallenge) {
      round.execute({ session: current, move });
    }
  };

  // The shell moves phones to the result page while busy, and shows Stop only for a move: setup and
  // the opening challenge have no cancel, so they show a status with no Stop.
  const submitLabel = replace.armed
    ? "Tap again to replace the battle"
    : current
      ? "Start a new battle"
      : "Enter the battleground";

  return (
    <ExplainerPageShell
      title="Battleground Simulator"
      description="Set up a tactical battle, then face an opponent that adapts to every move. Each move is judged, and the opponent answers with its next tactic."
      hasResult={Boolean(current)}
      busy={busy}
      busyLabel={
        starting
          ? phase === "opening"
            ? "Preparing the first challenge…"
            : "Setting up the battle…"
          : "Judging your move…"
      }
      onStop={round.isPending ? round.cancel : undefined}
      headerAction={
        <DraftStatus
          status={persisted.status}
          onReset={discardBattle}
          onClear={discardBattle}
          confirmReset
          disabled={busy}
        />
      }
      form={
        <>
          <form
            id="battle-setup"
            onSubmit={persisted.form.handleSubmit(handleFormSubmit)}
            className="scroll-mt-20 space-y-4"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <CustomSelectField
                label="Battleground domain"
                name="topic"
                htmlFor="battle_topic"
                control={persisted.form.control}
                options={domainOptions}
                disabled={starting}
                customPlaceholder="e.g. Drone swarm attack on a port"
                error={errors.topic?.message}
              />
              <SelectField
                label="Difficulty"
                name="difficulty"
                htmlFor="battle_difficulty"
                control={persisted.form.control}
                options={difficultyOptions}
                disabled={starting}
                error={errors.difficulty?.message}
              />
            </div>

            <details className="group rounded-lg border border-border" open={hasFieldErrors || undefined}>
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-3 text-sm font-medium">
                Your character
                <span className="text-xs font-normal text-muted-foreground group-open:hidden">
                  Random unless you change it
                </span>
              </summary>
              <div className="space-y-4 border-t border-border p-3">
                <InputField
                  label="Callsign (optional)"
                  htmlFor="battle_name"
                  placeholder="e.g. Viper"
                  disabled={starting}
                  {...persisted.form.register("name")}
                  error={errors.name?.message}
                />
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <CustomSelectField
                    label="Expertise"
                    name="expertise"
                    htmlFor="battle_expertise"
                    control={persisted.form.control}
                    options={expertiseOptions}
                    disabled={starting}
                    customPlaceholder="e.g. Maritime logistics"
                    error={errors.expertise?.message}
                  />
                  <CustomSelectField
                    label="Combat style"
                    name="preferred_style"
                    htmlFor="battle_style"
                    control={persisted.form.control}
                    options={combatStyleOptions}
                    disabled={starting}
                    customPlaceholder="e.g. Slow attrition"
                    error={errors.preferred_style?.message}
                  />
                </div>
                <TextareaField
                  label="Background (optional)"
                  htmlFor="battle_background"
                  placeholder="e.g. 10 years as a SOC analyst, two live incident responses"
                  disabled={starting}
                  hint="A short story helps the profile feel real."
                  {...persisted.form.register("background")}
                  error={errors.background?.message}
                />
              </div>
            </details>

            <TextareaField
              label="Custom instructions (optional)"
              htmlFor="battle_custom_notes"
              placeholder="e.g. The attacker is a former employee who still knows the network. Keep the setting in the Baltic."
              disabled={starting}
              hint="Anything the battle should include or avoid."
              {...persisted.form.register("custom_notes")}
              error={errors.custom_notes?.message}
            />

            <p className="text-xs text-muted-foreground">
              Anything left on Random is chosen for you. Starting while a battle is in progress asks you to confirm first.
            </p>

            {replace.armed && (
              <p role="status" className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
                This replaces your battle in &ldquo;{current?.context.domain ?? "progress"}&rdquo; and its rounds. Press the button
                again to confirm.
              </p>
            )}

            <FormActions
              isPending={starting}
              error={pendingOpening ? null : startError}
              note="Your callsign, background and instructions are sent to your AI model to build the battle. Random choices are made by the model."
              submitLabel={submitLabel}
              submitPendingLabel={phase === "opening" ? "Preparing the first challenge…" : "Setting up the battle…"}
            />
          </form>

          <BattlegroundHistory entries={archive.value} onClear={() => archive.clear()} />
        </>
      }
      result={
        current ? (
          <BattlegroundBoard
            key={current.id}
            session={current}
            isPending={round.isPending}
            error={round.error}
            openingBusy={phase === "opening"}
            openingError={pendingOpening ? startError : null}
            onRetryOpening={handleRetryOpening}
            onDraftChange={handleDraftChange}
            onCommit={handleCommit}
            onEnd={handleEnd}
          />
        ) : (
          <EmptyResult
            icon={Swords}
            title="No battle in progress"
            description='Start with the random defaults, or pick a domain and difficulty first. Every battle is new. Example move: "Hold the port gate with two drones and cut their relay."'
          />
        )
      }
    />
  );
}
