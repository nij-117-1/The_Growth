// src/features/practice/confidence-builder/options.ts
// Choices for the Confidence Builder. Each value is sent to the model as its label.
import type { ComfortLevel, ConfidenceFocus, ConfidenceFormValues, Rating } from "./types";

export interface ChoiceItem<T extends string | number = string> {
  value: T;
  label: string;
  /** Short plain-language explanation shown under the dropdown when this option is picked. */
  hint?: string;
}

/** Sentinel for "let the app pick one preset area". It is resolved on create and never stored. */
export const RANDOM_FOCUS = "random";

export const CONFIDENCE_DEFAULTS: ConfidenceFormValues = {
  focus: RANDOM_FOCUS,
  situation: "",
  comfort: "low",
  instructions: "",
};

/** The preset focus areas. A custom area typed by the user is stored as its own text. */
export const focusOptions: ChoiceItem<ConfidenceFocus>[] = [
  { value: "speak-up", label: "Speaking up", hint: "Joining in during meetings and group talks." },
  { value: "ask", label: "Asking for help", hint: "Asking a question or requesting support." },
  { value: "share", label: "Sharing ideas", hint: "Putting your suggestions forward." },
  { value: "decide", label: "Deciding", hint: "Making and standing by your own choices." },
  { value: "everyday", label: "Everyday talk", hint: "Easy chats in daily life." },
  { value: "listen", label: "Listening", hint: "Asking one question and letting the other person finish." },
  { value: "say-no", label: "Saying no", hint: "Turning down small requests clearly and kindly." },
  { value: "thank", label: "Thanking", hint: "Telling people what you appreciate about them." },
  { value: "reconnect", label: "Reconnecting", hint: "Getting back in touch and keeping friendships going." },
];

/** What the focus choice offers: Random first, then the presets. */
export const focusChoices: ChoiceItem<ConfidenceFocus>[] = [
  { value: RANDOM_FOCUS, label: "Surprise me", hint: "We pick one area for you when you create tasks." },
  ...focusOptions,
];

export const comfortOptions: ChoiceItem<ComfortLevel>[] = [
  { value: "low", label: "Low", hint: "Just starting out. Tasks will be very small." },
  { value: "medium", label: "Medium", hint: "Some comfort. Tasks take a gentle step up." },
  { value: "high", label: "High", hint: "Fairly comfortable. Tasks can stretch you more." },
];

export const ratingOptions: ChoiceItem<Rating>[] = [
  { value: 1, label: "1" },
  { value: 2, label: "2" },
  { value: 3, label: "3" },
  { value: 4, label: "4" },
  { value: 5, label: "5" },
];

/** The text shown for a focus: the preset label, or the user's own text for a custom area. */
export function focusLabelOf(focus: ConfidenceFocus): string {
  return focusOptions.find((option) => option.value === focus)?.label ?? focus;
}

/** Picks one preset area at random. Used when the form says Random. */
export function pickRandomFocus(): ConfidenceFocus {
  const index = Math.floor(Math.random() * focusOptions.length);
  return focusOptions[index].value;
}
