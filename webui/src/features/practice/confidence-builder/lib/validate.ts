// src/features/practice/confidence-builder/lib/validate.ts
// Input checks for the Confidence Builder. Limits match the form fields. Ported from the React Native app.
import { comfortOptions, ratingOptions } from "../options";
import type { ComfortLevel, ConfidenceFocus, Rating } from "../types";

export const FOCUS_MAX = 80;
export const SITUATION_MAX = 300;
export const INSTRUCTIONS_MAX = 1000;
export const REFLECTION_MAX = 500;

export function requireText(value: string, label: string, max: number): string {
  const trimmed = value.trim();
  if (!trimmed) throw new Error(`${label} is required.`);
  if (trimmed.length > max) throw new Error(`${label} must be ${max} characters or fewer.`);
  return trimmed;
}

/** Accepts a preset value, the Random sentinel, or a custom area of up to FOCUS_MAX characters. */
export function isFocus(value: unknown): value is ConfidenceFocus {
  return typeof value === "string" && value.trim() !== "" && value.trim().length <= FOCUS_MAX;
}

/** A calendar day in YYYY-MM-DD form. */
export function isDay(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  return !Number.isNaN(Date.parse(`${value}T00:00:00Z`));
}

export function isComfort(value: unknown): value is ComfortLevel {
  return comfortOptions.some((option) => option.value === value);
}

export function isRating(value: unknown): value is Rating {
  return ratingOptions.some((option) => option.value === value);
}
