// Adopted design (design-lab, 2026-12-30). Differs on purpose: its own lobby and battle layouts instead of the
// shared form-and-result shell, battleground cards instead of a dropdown, a two-sided health "front line",
// and a move box that asks the player to call their shot.
/**
 * Battleground Simulator page. The lobby picks a battle (every setting defaults to Random); the
 * board plays it: read, call, commit, get judged. Setup and the first challenge are separate
 * calls, so a failed opening does not lose the setup. A finished battle can be reviewed, and the
 * first drill from the review is carried into the next battle.
 */
"use client";

import { useEffect, useRef, useState } from "react";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { usePersistedState } from "@/features/learning/explainer/hooks/usePersistedState";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { debriefAction, openingChallengeAction, resolveRoundAction, setupBattleAction } from "../../actions";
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
import { drillFromDebrief, latestDrill } from "../../lib/progress";
import { BattlegroundBoard } from "../results/BattlegroundBoard";
import { BattlegroundLobby } from "../BattlegroundLobby";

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
  // The lobby can be opened over a battle, which stays as it is until a new one is set up.
  const [lobbyOpen, setLobbyOpen] = useState(false);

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
        call: outcome.before.call,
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
          call: undefined,
        };
      });

      if (outcome.terminated) {
        const entry = archiveEntry(outcome.before, rounds, outcome.reason);
        archive.setValue((list) => [entry, ...list].slice(0, MAX_ARCHIVE));
      }
    },
  });

  const review = useToolRequest<BattlegroundSession, { id: string; markdown: string }>({
    run: async (battle) => ({
      id: battle.id,
      markdown: unwrap(
        await debriefAction({
          context: battle.context,
          mission_objective: battle.missionObjective,
          outcome: battle.terminationReason,
          rounds: battle.rounds.slice(-30).map((item) => ({
            round: item.round,
            tactic: item.tactic,
            move: item.move.slice(0, 4000),
            score: item.score,
            feedback: item.feedback?.slice(0, 2000),
          })),
        }),
      ),
    }),
    onSuccess: ({ id, markdown }) => {
      session.setValue((prev) => (prev && prev.id === id ? { ...prev, debrief: markdown } : prev));
      const drill = drillFromDebrief(markdown);
      if (drill) archive.setValue((list) => list.map((item) => (item.id === id ? { ...item, drill } : item)));
    },
  });

  const current = session.value;
  const pendingOpening = Boolean(current?.isActive && !current.currentChallenge);
  const starting = phase !== "idle";
  const busy = starting || round.isPending || review.isPending;
  const showBoard = Boolean(current) && !lobbyOpen;

  // Switching between lobby and board moves focus to the new heading, so it is not lost.
  const topRef = useRef<HTMLDivElement>(null);
  const shownBoard = useRef(showBoard);
  useEffect(() => {
    if (shownBoard.current === showBoard) return;
    shownBoard.current = showBoard;
    topRef.current?.focus({ preventScroll: true });
    topRef.current?.scrollIntoView({ block: "start" });
  }, [showBoard]);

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
    review.cancel();
    review.reset();
    session.setValue(pendingSession(setup));
    setLobbyOpen(false);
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
    review.cancel();
    review.reset();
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

  const submitLabel = replace.armed
    ? "Tap again to replace the battle"
    : current
      ? "Start a new battle"
      : "Enter the battleground";

  return (
    <div ref={topRef} tabIndex={-1} className="mx-auto w-full max-w-6xl scroll-mt-20 outline-none">
      <DraftStatus
        status={persisted.status}
        onReset={() => persisted.resetDraft()}
        onClear={discardBattle}
        confirmReset
        disabled={busy}
      />
      <p role="status" className="sr-only">
        {review.isPending ? "Writing your review…" : round.isPending ? "Judging your move…" : ""}
      </p>
      {current && !lobbyOpen ? (
        <BattlegroundBoard
          key={current.id}
          session={current}
          drill={latestDrill(archive.value.filter((entry) => entry.id !== current.id))}
          isPending={round.isPending}
          error={round.error}
          openingBusy={phase === "opening"}
          openingError={pendingOpening ? startError : null}
          reviewPending={review.isPending}
          reviewError={review.error}
          starting={starting}
          onRetryOpening={handleRetryOpening}
          onDraftChange={handleDraftChange}
          onCall={(call) => session.setValue((prev) => (prev ? { ...prev, call } : prev))}
          onCommit={handleCommit}
          onStop={review.isPending ? review.cancel : round.cancel}
          onEnd={handleEnd}
          onReview={() => review.execute(current)}
          onPlayAgain={() => void persisted.form.handleSubmit(handleFormSubmit)()}
          onNewBattle={() => setLobbyOpen(true)}
        />
      ) : (
        <BattlegroundLobby
          form={persisted.form}
          onSubmit={handleFormSubmit}
          starting={starting}
          phase={phase}
          disabled={round.isPending || review.isPending}
          error={pendingOpening ? null : startError}
          submitLabel={submitLabel}
          replacing={replace.armed ? (current?.context.domain ?? "progress") : null}
          onBack={current ? () => setLobbyOpen(false) : null}
          history={archive.value}
          onClearHistory={() => archive.clear()}
        />
      )}
    </div>
  );
}
