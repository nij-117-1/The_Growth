// src/features/linguistic/language-profiles/lib/options.ts
/** Language choices for the native and target language fields. Same list as the React Native app. */

export interface LanguageOption {
  value: string;
  label: string;
}

const LANGUAGE_NAMES = [
  "English",
  "Spanish",
  "French",
  "German",
  "Italian",
  "Portuguese",
  "Dutch",
  "Hindi",
  "Arabic",
  "Japanese",
  "Korean",
  "Chinese",
  "Russian",
];

export const LANGUAGE_OPTIONS: LanguageOption[] = LANGUAGE_NAMES.map((name) => ({ value: name, label: name }));
