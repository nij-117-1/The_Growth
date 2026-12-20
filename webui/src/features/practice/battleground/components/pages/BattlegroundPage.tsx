// src/features/practice/battleground/components/pages/BattlegroundPage.tsx
/**
 * Battleground Simulator page: set up a battle (every setting defaults to Random), commit a move
 * each round, and get adjudicated. One model call per round. Battles are saved on this device.
 */
"use client";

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
import {
  openingChallengeAction,
  resolveRoundAction,
  setupBattleAction,
} from "../../actions";
import {
  BattleStartFormSchema,
  RANDOM_CHOICE,
  type BattleChallengeResponse,
  type BattleOpeningResponse,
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

// v2: the form defaults are Random, and each round is one model call. Older saves are ignored.
const STORAGE_KEY = "practice.battleground.form.v2";
const SESSION_KEY = "practice.battleground.session.v2";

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
  sessionId: string;
  round: number;
  challenge: BattleChallengeResponse;
  move: string;
  response: BattleRoundResponse;
  userHealth: number;
  opponentHealth: number;
  terminated: boolean;
}

function clamp(value: number): number {
  return Math.max(0, Math.min(100, value));
}

function openingSession(setup: BattleSetupResponse, opening: BattleOpeningResponse): BattlegroundSession {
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
    opponentLearningLog: opening.opponent_learning_log,
    roundNumber: 1,
    currentChallenge: opening.challenge,
    rounds: [],
    lastEvaluation: null,
    lastMove: "",
    isActive: true,
    terminationReason: "",
    draft: "",
  };
}

/** A battle with moves or typed text in it. Used to decide whether to ask before discarding it. */
function hasWork(session: BattlegroundSession | null): boolean {
  if (!session) return false;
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

  const start = useToolRequest<
    BattleStartFormValues,
    { setup: BattleSetupResponse; opening: BattleOpeningResponse }
  >({
    run: async (values) => {
      const setup = await setupBattleAction(values);
      const opening = await openingChallengeAction({
        context: setup.context,
        user_health: setup.initial_user_health,
        opponent_health: setup.initial_opponent_health,
      });
      return { setup, opening };
    },
    onSuccess: ({ setup, opening }) => {
      resetRounds();
      session.setValue(openingSession(setup, opening));
    },
  });

  // One model call judges the move and sets the next challenge. The result is tagged with the battle
  // it was asked for, so a late reply for an old battle is dropped.
  const round = useToolRequest<{ session: BattlegroundSession; move: string }, RoundOutcome>({
    run: async ({ session: current, move }) => {
      const challenge = current.currentChallenge;
      if (!challenge) throw new Error("No active challenge in this battle.");
      const response = await resolveRoundAction({
        context: current.context,
        round_number: current.roundNumber,
        current_challenge: challenge,
        user_response: move,
        user_health: current.userHealth,
        opponent_health: current.opponentHealth,
        opponent_learning_log: current.opponentLearningLog,
      });
      const userHealth = clamp(current.userHealth + response.evaluation.hp_delta_user);
      const opponentHealth = clamp(current.opponentHealth + response.evaluation.hp_delta_opponent);
      const terminated =
        response.evaluation.is_terminated || userHealth <= 0 || opponentHealth <= 0;
      return {
        sessionId: current.id,
        round: current.roundNumber,
        challenge,
        move,
        response,
        userHealth,
        opponentHealth,
        terminated,
      };
    },
    onSuccess: (outcome) => {
      session.setValue((current) => {
        if (!current || current.id !== outcome.sessionId || !current.isActive) return current;
        const { evaluation } = outcome.response;
        const reason = outcome.terminated
          ? evaluation.termination_reason ||
            (outcome.userHealth <= 0
              ? "Your forces were overwhelmed and the mission is lost."
              : outcome.opponentHealth <= 0
                ? "The opponent is eliminated. Mission accomplished."
                : "The simulation concluded.")
          : "";
        return {
          ...current,
          userHealth: outcome.userHealth,
          opponentHealth: outcome.opponentHealth,
          opponentLearningLog: outcome.response.opponent_learning_log,
          roundNumber: outcome.terminated ? current.roundNumber : current.roundNumber + 1,
          currentChallenge: outcome.terminated ? null : outcome.response.next_challenge,
          rounds: [
            ...current.rounds,
            {
              round: outcome.round,
              tactic: outcome.challenge.tactic_type,
              move: outcome.move,
              score: evaluation.score,
            },
          ],
          lastEvaluation: evaluation,
          lastMove: outcome.move,
          isActive: !outcome.terminated,
          terminationReason: reason,
          // The move is now in the record, so clear the box. If the user typed more meanwhile, keep it.
          draft: current.draft.trim() === outcome.move ? "" : current.draft,
        };
      });
    },
  });

  const errors = persisted.form.formState.errors;
  const hasFieldErrors = Object.keys(errors).length > 0;
  const current = session.value;
  const busy = start.isPending || round.isPending;

  function resetRounds() {
    round.reset();
  }

  /** Asks before anything that would discard a battle the user has played or typed into. */
  const confirmDiscard = (): boolean => {
    if (!hasWork(current)) return true;
    return window.confirm("Discard this battle and its rounds? This cannot be undone.");
  };

  const discardBattle = () => {
    resetRounds();
    session.setValue(null);
    persisted.resetDraft();
  };

  const handleStart = (values: BattleStartFormValues) => {
    if (!confirmDiscard()) return;
    start.execute(values);
  };

  const handleDraftChange = (draft: string) => {
    session.setValue((previous) => (previous ? { ...previous, draft } : previous));
  };

  const handleCommit = (move: string) => {
    if (current && current.isActive && current.currentChallenge) {
      round.execute({ session: current, move });
    }
  };

  return (
    <ExplainerPageShell
      title="Battleground Simulator"
      description="Set up a tactical battle, then face an opponent that adapts to every move. Each move is judged, and the opponent answers with its next tactic."
      hasResult={Boolean(current)}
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
        <form onSubmit={persisted.form.handleSubmit(handleStart)} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <CustomSelectField
              label="Battleground domain"
              name="topic"
              htmlFor="battle_topic"
              control={persisted.form.control}
              options={domainOptions}
              disabled={start.isPending}
              customPlaceholder="e.g. Drone swarm attack on a port"
              error={errors.topic?.message}
            />
            <SelectField
              label="Difficulty"
              name="difficulty"
              htmlFor="battle_difficulty"
              control={persisted.form.control}
              options={difficultyOptions}
              disabled={start.isPending}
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
                disabled={start.isPending}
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
                  disabled={start.isPending}
                  customPlaceholder="e.g. Maritime logistics"
                  error={errors.expertise?.message}
                />
                <CustomSelectField
                  label="Combat style"
                  name="preferred_style"
                  htmlFor="battle_style"
                  control={persisted.form.control}
                  options={combatStyleOptions}
                  disabled={start.isPending}
                  customPlaceholder="e.g. Slow attrition"
                  error={errors.preferred_style?.message}
                />
              </div>
              <TextareaField
                label="Background (optional)"
                htmlFor="battle_background"
                placeholder="e.g. 10 years as a SOC analyst, two live incident responses"
                disabled={start.isPending}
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
            disabled={start.isPending}
            hint="Anything the battle should include or avoid."
            {...persisted.form.register("custom_notes")}
            error={errors.custom_notes?.message}
          />

          <p className="text-xs text-muted-foreground">
            Anything left on Random is chosen for you. Start to get a new battle with the defaults.
          </p>
          <FormActions
            isPending={start.isPending}
            error={start.error}
            submitLabel={current ? "Start a new battle" : "Enter the battleground"}
            submitPendingLabel="Setting up the battle…"
          />
        </form>
      }
      result={
        current ? (
          <BattlegroundBoard
            key={current.id}
            session={current}
            isPending={round.isPending}
            error={round.error}
            onDraftChange={handleDraftChange}
            onCommit={handleCommit}
          />
        ) : (
          <EmptyResult
            icon={Swords}
            title="No battle in progress"
            description="Start with the random defaults, or pick a domain and difficulty first. Every battle is new."
          />
        )
      }
    />
  );
}
