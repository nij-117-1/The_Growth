// src/features/practice/guess-game/components/pages/GuessGamePage.tsx
// Adopted design (design-lab, 2026-12-30), kept as the working area: Ask and Guess are one visible mode, with
// a facts list and a tries strip, and the empty state shows a worked example. Changed for docs/v3.2
// (design_standard.md, section 3 "Three steps, one screen"): the game settings are on the left, the board
// is on the right, and the footer shows tries and hints. Each finished game is written to the activity log.
/**
 * Guess Game page: practise deductive reasoning. Start a game, narrow the hidden item down
 * with free yes/no questions and hints, then guess it in as few tries as you can. A game
 * ends when it is solved, revealed, or out of guesses.
 */
"use client";

import { useEffect, useState } from "react";
import { Gamepad2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { DraftPlacement, DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { CustomSelectField, InputField, SelectField } from "@/features/learning/explainer/components/fields";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { usePersistedState } from "@/features/learning/explainer/hooks/usePersistedState";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { Disclosure } from "@/features/practice/components/Disclosure";
import { askAction, coachAction, guessAction, hintAction, startGameAction } from "../../actions";
import { useSessions } from "@/features/sessions/components/tool-sessions";
import { difficultyFor, logicWhere, GAME_DIFFICULTY_FOR_LEVEL, type LogicWhere } from "@/features/practice/logic-games/lib/place";
import { difficultyPoint } from "@/features/practice/logic-games/lib/record";
import { recordLogicRoundAction } from "@/features/practice/logic-games/actions/round";
import { LogicStage } from "@/features/practice/logic-games/components/LogicStage";
import { LogicTopicNote } from "@/features/practice/logic-games/components/LogicTopicNote";
import { unwrapAction } from "@/lib/action-result";
import {
  GameStartFormSchema,
  RANDOM_CHOICE,
  type GameStartFormValues,
  type GameStartResponse,
  type GuessGameSession,
} from "../../types";
import { categoryOptions, difficultyOptions } from "../../lib/options";
import { isGameOver, warmthLabel } from "../../lib/game-state";
import { GuessGameBoard, type TurnKind } from "../results/GuessGameBoard";

const STORAGE_KEY = "practice.guess-game.form.v1";
const SESSION_KEY = "practice.guess-game.session.v1";
/** How long "start a new game" waits for a second tap before it disarms. */
const REPLACE_CONFIRM_MS = 4000;

const TURN_LABELS: Record<TurnKind, string> = {
  ask: "Answering your question…",
  guess: "Checking your guess…",
  hint: "Writing a hint…",
  coach: "Writing coaching…",
};

const ASK_LABELS = { yes: "Yes.", no: "No.", partly: "Partly.", unclear: "Can’t answer that with yes or no." };

interface Turn {
  session: GuessGameSession;
  kind: TurnKind;
  /** The question or guess. Empty for hints and coaching. */
  text: string;
}

/** How a finished move changes the game. `outcome` is set only when the game has ended on this move. */
interface Move {
  apply: (current: GuessGameSession) => GuessGameSession;
  outcome?: "solved" | "missed";
}

/** Calls the model for one move and returns how that move changes the game. */
async function playTurn({ session: game, kind, text }: Turn): Promise<Move> {
  const { mystery_item, category, difficulty } = game;
  const say = (content: string) => ({ role: "assistant" as const, content });
  const said = (content: string) => ({ role: "user" as const, content });

  if (kind === "ask") {
    const reply = unwrapAction(await askAction({ mystery_item, category, question: text }));
    const content = reply.is_guess
      ? "That names an answer, so it counts as a guess. Switch to **Guess** and send it to lock it in."
      : `**${ASK_LABELS[reply.answer]}** ${reply.explanation}`;
    // Only a real yes, no, or partly answer is a fact. A guess or an unclear reply is not.
    const fact = !reply.is_guess && reply.answer !== "unclear" ? { question: text, answer: reply.answer } : null;
    return {
      apply: (current) => ({
        ...current,
        asked: fact ? [...(current.asked ?? []), text] : current.asked,
        facts: fact ? [...(current.facts ?? []), fact] : current.facts,
        log: [...current.log, said(text), say(content)],
      }),
    };
  }

  if (kind === "guess") {
    const reply = unwrapAction(await guessAction({ mystery_item, category, difficulty, guess: text }));
    // The guess that uses the last try ends the game, whether or not it was right.
    const tries = game.guesses.length + 1;
    const outcome = reply.correct ? "solved" : tries >= game.maxGuesses ? "missed" : undefined;
    return {
      outcome,
      apply: (current) => {
        const guesses = [...current.guesses, text];
        const answer = `The answer was **${current.mystery_item}**.\n\n**Fun fact:** ${current.fun_fact}`;
        const content = reply.correct
          ? `${reply.feedback}\n\n**Correct!** ${answer}`
          : guesses.length >= current.maxGuesses
            ? `${reply.feedback}\n\n**Out of guesses.** ${answer}`
            : `**${warmthLabel(reply.closeness)}.** ${reply.feedback}\n\n*Nudge: ${reply.suggestion}*`;
        return {
          ...current,
          guesses,
          solved: reply.correct,
          log: [...current.log, said(`Guess: ${text}`), say(content)],
        };
      },
    };
  }

  if (kind === "hint") {
    const reply = unwrapAction(await hintAction({ mystery_item, category, previous_hints: game.hints }));
    return {
      apply: (current) => ({
        ...current,
        hints: reply.hints_used,
        log: [...current.log, say(`**Hint ${reply.hints_used.length}:** ${reply.hint}\n\n${reply.encouragement}`)],
      }),
    };
  }

  const reply = unwrapAction(await coachAction({
    mystery_item,
    category,
    failed_guesses: game.guesses,
    questions: game.asked ?? [],
    hint_number: game.hints.length,
  }));
  const parts = [`**Coach:** ${reply.coaching}`, `**Try this:** ${reply.framework}`];
  if (reply.partial_reveal) parts.push(`**Partial reveal:** ${reply.partial_reveal}`);
  return { apply: (current) => ({ ...current, log: [...current.log, say(parts.join("\n\n"))] }) };
}

const DEFAULTS: GameStartFormValues = {
  category: RANDOM_CHOICE,
  difficulty: RANDOM_CHOICE,
  vocabulary_theme: "",
};

export function GuessGamePage() {
  const persisted = usePersistedForm<GameStartFormValues, GameStartResponse>({
    schema: GameStartFormSchema,
    storageKey: STORAGE_KEY,
    defaults: DEFAULTS,
  });
  const session = usePersistedState<GuessGameSession | null>({
    key: SESSION_KEY,
    initialValue: null,
  });
  // The guess being typed. It is cleared only after the guess succeeds, so a failed request keeps the text.
  const [guessDraft, setGuessDraft] = useState("");
  // Starting a game while one is still in play replaces it, so that needs a second tap.
  const [replaceArmed, setReplaceArmed] = useState(false);
  const [turnLabel, setTurnLabel] = useState("");
  // The last game the log took, shown in the footer. Failures are said out loud, not hidden.
  const [saved, setSaved] = useState<{ roundId: string; xp: number } | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);

  // The session's skill and subskill. The server takes the category from a subskill itself; the level sets difficulty.
  const sessions = useSessions();
  const places = sessions?.places ?? [];
  const place = sessions?.active.place ?? null;
  const where = logicWhere(place);
  const stageDifficulty = difficultyFor(place, places, GAME_DIFFICULTY_FOR_LEVEL);

  /** Writes a finished game to the activity log. The server writes it once per game. */
  const recordGame = (game: GuessGameSession, solved: boolean, whereNow: LogicWhere | null) => {
    if (!game.roundId) return;
    const roundId = game.roundId;
    void recordLogicRoundAction({
      game: "guess-game",
      roundId,
      solved,
      hints: game.hints.length,
      difficulty: difficultyPoint("guess-game", game.difficulty) ?? 2,
      where: whereNow,
    }).then((result) => {
      if (!result.ok) {
        setSaveFailed(true);
        return;
      }
      setSaveFailed(false);
      if (result.data.recorded) setSaved({ roundId, xp: result.data.xp });
    });
  };

  const start = useToolRequest<{ values: GameStartFormValues; seen: string[] }, GameStartResponse>({
    run: ({ values, seen }) =>
      startGameAction(stageDifficulty ? { ...values, difficulty: stageDifficulty } : values, seen, where).then(unwrapAction),
    onSuccess: (result, input) => {
      setGuessDraft("");
      setSaved(null);
      // Store the category and difficulty the server used, so "Random" is never saved as a setting.
      session.setValue({
        roundId: globalThis.crypto.randomUUID(),
        category: result.category,
        difficulty: result.difficulty,
        mystery_item: result.mystery_item,
        fun_fact: result.fun_fact,
        hints: [result.first_hint],
        maxGuesses: result.max_guesses,
        guesses: [],
        solved: false,
        revealed: false,
        asked: [],
        facts: [],
        seen: input.seen,
        log: [{ role: "assistant", content: `**First clue:** ${result.first_hint}` }],
      });
    },
  });

  // One request for every move in the game, so only one runs at a time and only the latest error shows.
  const turn = useToolRequest<Turn, Move>({
    run: (move) => playTurn(move),
    onSuccess: (move, { session: playedOn, kind, text }) => {
      // Clear the draft only if the player has not started typing something new.
      if (kind === "ask" || kind === "guess") setGuessDraft((draft) => (draft.trim() === text ? "" : draft));
      // Ignore a reply for a game that was replaced while the request was in flight.
      session.setValue((latest) =>
        latest && latest.mystery_item === playedOn.mystery_item ? move.apply(latest) : latest
      );
      // A game that ended on this move is written to the log.
      if (move.outcome) recordGame(playedOn, move.outcome === "solved", where);
    },
  });

  const errors = persisted.form.formState.errors;
  const isPending = start.isPending || turn.isPending;
  const current = session.value;
  const gameInPlay = current !== null && !isGameOver(current);
  // The named step shown on the board while a request runs.
  const pendingLabel = start.isPending ? "Setting up the game…" : turn.isPending ? turnLabel : null;

  /** Stops waiting for every request in flight. Their replies are discarded and the typed text is kept. */
  const stopWaiting = () => {
    start.cancel();
    turn.cancel();
  };

  const play = (kind: TurnKind, text = "") => {
    if (!current || isGameOver(current)) return;
    setTurnLabel(TURN_LABELS[kind]);
    turn.execute({ session: current, kind, text });
  };

  const startGame = (values: GameStartFormValues) => {
    turn.cancel();
    turn.reset();
    const seen = current ? [...(current.seen ?? []), current.mystery_item].slice(-20) : [];
    start.execute({ values, seen });
  };

  // Disarm the replace confirm after a few seconds, like the DraftStatus controls.
  useEffect(() => {
    if (!replaceArmed) return;
    const timer = window.setTimeout(() => setReplaceArmed(false), REPLACE_CONFIRM_MS);
    return () => window.clearTimeout(timer);
  }, [replaceArmed]);

  /** Starts a game from the form. A game still in play needs a second tap, because it is replaced. */
  const submitStart = (values: GameStartFormValues) => {
    if (gameInPlay && !replaceArmed) {
      setReplaceArmed(true);
      return;
    }
    setReplaceArmed(false);
    startGame(values);
  };

  const handleNewGame = () => {
    setGuessDraft("");
    setReplaceArmed(false);
    setSaved(null);
    session.setValue(null);
    persisted.resetDraft();
  };

  /** Ends the game and shows the answer. It counts as not solved. */
  const handleReveal = () => {
    if (!current || isGameOver(current)) return;
    session.setValue({
      ...current,
      revealed: true,
      log: [
        ...current.log,
        {
          role: "assistant",
          content: `**The answer was ${current.mystery_item}.**\n\n**Fun fact:** ${current.fun_fact}`,
        },
      ],
    });
    recordGame(current, false, where);
  };

  const savedNow = current?.roundId && saved?.roundId === current.roundId ? saved : null;
  const guessesLeft = current ? Math.max(0, current.maxGuesses - current.guesses.length) : 0;

  return (
    <LogicStage
      form={
        <>
          <LogicTopicNote />
          <Card>
            <CardContent className="p-4 sm:p-6">
              <form onSubmit={persisted.form.handleSubmit(submitStart)} className="space-y-4">
                <CustomSelectField
                  label="Category"
                  name="category"
                  htmlFor="guess_category"
                  control={persisted.form.control}
                  options={categoryOptions}
                  disabled={start.isPending}
                  customPlaceholder="e.g. Animal, Invention, Historical event"
                  error={errors.category?.message}
                />
                <SelectField
                  label="Difficulty"
                  name="difficulty"
                  htmlFor="guess_difficulty"
                  control={persisted.form.control}
                  options={difficultyOptions}
                  disabled={start.isPending}
                  error={errors.difficulty?.message}
                />
                <Disclosure title="Add a theme (optional)">
                  <InputField
                    label="Theme"
                    htmlFor="guess_theme"
                    className="md:max-lg:h-9 md:max-lg:text-base"
                    placeholder="e.g. space, 90s, your study topic"
                    hint="Leave blank for any theme."
                    maxLength={200}
                    disabled={start.isPending}
                    {...persisted.form.register("vocabulary_theme")}
                    error={errors.vocabulary_theme?.message}
                  />
                </Disclosure>
                <FormActions
                  isPending={start.isPending}
                  error={start.error}
                  submitLabel={
                    replaceArmed ? "Tap again to replace this game" : current ? "Start a new game" : "Start game"
                  }
                  submitPendingLabel="Setting up the game…"
                  note="AI-generated game. Your settings, questions, and guesses are sent to your configured AI model."
                />
              </form>
            </CardContent>
          </Card>
        </>
      }
      footer={
        <>
          <div className="flex min-w-0 flex-col" aria-live="polite">
            <p className="text-muted-foreground">
              {current
                ? `Guesses left ${guessesLeft} of ${current.maxGuesses} · Hints ${current.hints.length}`
                : "Start a game to begin."}
            </p>
            {savedNow && <p className="text-xs text-muted-foreground">Saved to your log: up to +{savedNow.xp} XP, before the daily cap.</p>}
            {saveFailed && (
              <p role="alert" className="text-xs text-destructive">
                This game could not be saved to your log, so it will not count yet.
              </p>
            )}
          </div>
          <DraftPlacement value={{ inline: true, focused: false }}>
            <DraftStatus status={persisted.status} onReset={handleNewGame} onClear={handleNewGame} confirmReset disabled={isPending} />
          </DraftPlacement>
        </>
      }
    >
      {current ? (
        <GuessGameBoard
          session={current}
          isPending={isPending}
          pendingLabel={pendingLabel}
          onStop={stopWaiting}
          error={turn.error}
          draft={guessDraft}
          onDraftChange={setGuessDraft}
          onPlay={play}
          onReveal={handleReveal}
          onPlayAgain={() => void persisted.form.handleSubmit(startGame)()}
        />
      ) : (
        <Card>
          <CardContent className="space-y-4 p-5 sm:p-6">
            <h2 className="flex items-center gap-2 text-base font-semibold">
              <Gamepad2 className="h-5 w-5 text-muted-foreground" aria-hidden />
              How to play
            </h2>
            <ol className="list-decimal space-y-2 pl-5 text-sm text-muted-foreground">
              <li>Start a game. The AI hides an answer and gives you the first clue.</li>
              <li>Ask yes/no questions. Questions and hints are free.</li>
              <li>Guess when you are ready. Only guesses use up tries, and each one tells you how warm you are.</li>
            </ol>
            <div className="space-y-2 rounded-md border border-border bg-muted/40 p-3 text-sm">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Example</p>
              <p>
                <span className="font-medium">Ask:</span> Is it alive today? <span className="text-muted-foreground">→ Yes.</span>
              </p>
              <p>
                <span className="font-medium">Ask:</span> Does it live in water? <span className="text-muted-foreground">→ Yes.</span>
              </p>
              <p>
                <span className="font-medium">Guess:</span> Octopus <span className="text-muted-foreground">→ Correct!</span>
              </p>
            </div>
            <p className="text-sm text-muted-foreground">Tip: a good question rules out about half of what is left.</p>
          </CardContent>
        </Card>
      )}
    </LogicStage>
  );
}
