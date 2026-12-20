// src/features/practice/guess-game/lib/options.ts
/**
 * Form options for the Guess Game. "Random" lets the server choose; "Other / Custom"
 * (added by CustomSelectField) lets the user type their own category.
 * The guess limits live here so the form can show them before a game starts.
 */
import type { FieldOption } from "@/features/learning/explainer/components/fields";
import { RANDOM_CHOICE, type GameDifficulty } from "../types";

/** Guesses allowed per difficulty. Same values as the Python MAX_GUESSES_BY_DIFFICULTY table. */
export const MAX_GUESSES_BY_DIFFICULTY: Record<GameDifficulty, number> = {
  easy: 10,
  medium: 7,
  hard: 5,
  expert: 3,
};

export const DEFAULT_MAX_GUESSES = 7;

export const categoryOptions: FieldOption[] = [
  { value: RANDOM_CHOICE, label: "Random" },
  { value: "word", label: "Word" },
  { value: "movie", label: "Movie" },
  { value: "sentence", label: "Sentence" },
  { value: "book", label: "Book" },
  { value: "celebrity", label: "Celebrity" },
  { value: "song", label: "Song" },
];

export const difficultyOptions: FieldOption[] = [
  { value: RANDOM_CHOICE, label: "Random" },
  { value: "easy", label: `Easy · ${MAX_GUESSES_BY_DIFFICULTY.easy} guesses` },
  { value: "medium", label: `Medium · ${MAX_GUESSES_BY_DIFFICULTY.medium} guesses` },
  { value: "hard", label: `Hard · ${MAX_GUESSES_BY_DIFFICULTY.hard} guesses` },
  { value: "expert", label: `Expert · ${MAX_GUESSES_BY_DIFFICULTY.expert} guesses` },
];
