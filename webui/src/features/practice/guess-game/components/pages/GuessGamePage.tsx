// src/features/practice/guess-game/components/pages/GuessGamePage.tsx
/**
 * Guess Game page: start a game, then guess the hidden item with the help of
 * increasingly revealing hints and an AI coach. A game ends when it is solved, revealed,
 * or out of guesses.
 */
"use client";

import { useEffect, useState } from "react";
import { Gamepad2, Sparkles } from "lucide-react";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { DraftStatus } from "@/features/learning/explainer/components/DraftStatus";
import { FormActions } from "@/features/learning/explainer/components/FormActions";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import { CustomSelectField, InputField, SelectField } from "@/features/learning/explainer/components/fields";
import { usePersistedForm } from "@/features/learning/explainer/hooks/usePersistedForm";
import { usePersistedState } from "@/features/learning/explainer/hooks/usePersistedState";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { coachAction, guessAction, hintAction, startGameAction } from "../../actions";
import {
  GameStartFormSchema,
  RANDOM_CHOICE,
  type GameStartFormValues,
  type GameStartResponse,
  type GuessGameSession,
  type GuessResponse,
} from "../../types";
import { categoryOptions, difficultyOptions } from "../../lib/options";
import { isGameOver } from "../../lib/game-state";
import { GuessGameBoard } from "../results/GuessGameBoard";

const STORAGE_KEY = "practice.guess-game.form.v1";
const SESSION_KEY = "practice.guess-game.session.v1";
/** How long "start a new game" waits for a second tap before it disarms. */
const REPLACE_CONFIRM_MS = 4000;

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

  const start = useToolRequest<GameStartFormValues, GameStartResponse>({
    run: startGameAction,
    onSuccess: (result) => {
      setGuessDraft("");
      // Store the category and difficulty the server used, so "Random" is never saved as a setting.
      session.setValue({
        category: result.category,
        difficulty: result.difficulty,
        mystery_item: result.mystery_item,
        fun_fact: result.fun_fact,
        hints: [result.first_hint],
        maxGuesses: result.max_guesses,
        guesses: [],
        solved: false,
        revealed: false,
        log: [
          {
            role: "assistant",
            content: `**New game!** Category: ${result.category} · Difficulty: ${result.difficulty} · ${result.max_guesses} guesses\n\n**First hint:** ${result.first_hint}`,
          },
        ],
      });
    },
  });

  const guess = useToolRequest<
    { session: GuessGameSession; guessText: string },
    { response: GuessResponse; guessText: string }
  >({
    run: async ({ session: current, guessText }) => {
      if (isGameOver(current)) throw new Error("This game is over. Start a new game to keep playing.");
      const response = await guessAction({
        mystery_item: current.mystery_item,
        category: current.category,
        difficulty: current.difficulty,
        guess: guessText,
      });
      return { response, guessText };
    },
    onSuccess: (result, input) => {
      const current = session.value;
      // Ignore a reply for a game that was replaced while the request was in flight.
      if (!current || current.mystery_item !== input.session.mystery_item) return;
      const { response, guessText } = result;
      // Clear the draft only if the player has not started typing something new.
      setGuessDraft((draft) => (draft === guessText ? "" : draft));
      const nextGuesses = [...current.guesses, guessText];
      const outOfGuesses = !response.correct && nextGuesses.length >= current.maxGuesses;
      const content = response.correct
        ? `${response.feedback}\n\n**Correct!** The answer was **${current.mystery_item}**.\n\n**Fun fact:** ${current.fun_fact}`
        : outOfGuesses
          ? `${response.feedback}\n\n**Out of guesses.** The answer was **${current.mystery_item}**.\n\n**Fun fact:** ${current.fun_fact}`
          : `${response.feedback}\n\n*Nudge: ${response.suggestion}*`;
      session.setValue({
        ...current,
        guesses: nextGuesses,
        solved: response.correct,
        log: [...current.log, { role: "user", content: guessText }, { role: "assistant", content }],
      });
    },
  });

  const hint = useToolRequest<{ session: GuessGameSession }, { hints: string[]; hint: string; encouragement: string }>({
    run: async ({ session: current }) => {
      if (isGameOver(current)) throw new Error("This game is over. Start a new game to keep playing.");
      const response = await hintAction({
        mystery_item: current.mystery_item,
        category: current.category,
        previous_hints: current.hints,
      });
      return { hints: response.hints_used, hint: response.hint, encouragement: response.encouragement };
    },
    onSuccess: (result, input) => {
      const current = session.value;
      if (!current || current.mystery_item !== input.session.mystery_item) return;
      session.setValue({
        ...current,
        hints: result.hints,
        log: [
          ...current.log,
          {
            role: "assistant",
            content: `**Hint ${result.hints.length}:** ${result.hint}\n\n${result.encouragement}`,
          },
        ],
      });
    },
  });

  const coach = useToolRequest<{ session: GuessGameSession }, { coaching: string; framework: string; partial_reveal?: string | null }>({
    run: async ({ session: current }) => {
      if (isGameOver(current)) throw new Error("This game is over. Start a new game to keep playing.");
      const response = await coachAction({
        mystery_item: current.mystery_item,
        category: current.category,
        failed_guesses: current.guesses,
        hint_number: current.hints.length,
      });
      return {
        coaching: response.coaching,
        framework: response.framework,
        partial_reveal: response.partial_reveal,
      };
    },
    onSuccess: (result, input) => {
      const current = session.value;
      if (!current || current.mystery_item !== input.session.mystery_item) return;
      const parts = [`**Coaching:** ${result.coaching}`, `**Framework:** ${result.framework}`];
      if (result.partial_reveal) parts.push(`**Partial reveal:** ${result.partial_reveal}`);
      session.setValue({
        ...current,
        log: [...current.log, { role: "assistant", content: parts.join("\n\n") }],
      });
    },
  });

  const errors = persisted.form.formState.errors;
  const isPending = start.isPending || guess.isPending || hint.isPending || coach.isPending;
  const current = session.value;
  const gameInPlay = current !== null && !isGameOver(current);
  // The named step shown on the board while a request runs.
  const pendingLabel = start.isPending
    ? "Setting up the game…"
    : guess.isPending
      ? "Checking your guess…"
      : hint.isPending
        ? "Writing a hint…"
        : coach.isPending
          ? "Writing coaching…"
          : null;

  /** Stops waiting for every request in flight. Their replies are discarded and the typed guess is kept. */
  const stopWaiting = () => {
    start.cancel();
    guess.cancel();
    hint.cancel();
    coach.cancel();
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
    start.execute(values);
  };

  const handleNewGame = () => {
    setGuessDraft("");
    setReplaceArmed(false);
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
  };

  /** Starts a new game with the settings on the form. The finished game is replaced. */
  const handlePlayAgain = () => {
    void persisted.form.handleSubmit(start.execute)();
  };

  return (
    <ExplainerPageShell
      title="Guess Game"
      description="Guess a hidden mystery item using increasingly revealing hints, with an AI coach that keeps you on the right track."
      hasResult={Boolean(current)}
      busy={start.isPending}
      busyLabel="Setting up the game…"
      onStop={stopWaiting}
      headerAction={
        <DraftStatus
          status={persisted.status}
          onReset={handleNewGame}
          onClear={handleNewGame}
          disabled={isPending}
          confirmReset
        />
      }
      form={
        <form onSubmit={persisted.form.handleSubmit(submitStart)} className="space-y-4">
          <CustomSelectField
            label="Category"
            name="category"
            htmlFor="guess_category"
            control={persisted.form.control}
            options={categoryOptions}
            disabled={start.isPending}
            customPlaceholder="e.g. Anime character, Poem, Brand name"
            hint="Random picks one category for you."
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
          <InputField
            label="Vocabulary Theme (optional)"
            htmlFor="guess_theme"
            placeholder="e.g. sci-fi movies, animals, 90s slang"
            hint="Leave blank to let the item come from any theme."
            disabled={start.isPending}
            {...persisted.form.register("vocabulary_theme")}
            error={errors.vocabulary_theme?.message}
          />
          <p className="flex items-start gap-2 rounded-md border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
            <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
            The mystery item, hints, and coaching are AI-generated. Your category, theme, and guesses are sent to your
            configured AI model.
          </p>
          <FormActions
            isPending={start.isPending}
            error={start.error}
            submitLabel={
              replaceArmed ? "Tap again to replace this game" : current ? "Start a new game" : "Start game"
            }
            submitPendingLabel="Setting up the game…"
          />
        </form>
      }
      result={
        current ? (
          <GuessGameBoard
            session={current}
            isPending={isPending}
            pendingLabel={pendingLabel}
            onStop={stopWaiting}
            error={guess.error ?? hint.error ?? coach.error}
            guessDraft={guessDraft}
            onGuessDraftChange={setGuessDraft}
            onGuess={(guessText) => guess.execute({ session: current, guessText })}
            onHint={() => hint.execute({ session: current })}
            onCoach={() => coach.execute({ session: current })}
            onReveal={handleReveal}
            onPlayAgain={handlePlayAgain}
          />
        ) : (
          <EmptyResult
            icon={Gamepad2}
            title="No game yet"
            description="Pick a category and difficulty, or leave them on Random. Try a theme such as “sci-fi movies”, “animals”, or “90s slang”."
          />
        )
      }
    />
  );
}
