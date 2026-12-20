// src/features/practice/debate/lib/options.ts
/**
 * Form options for the Debate Engine.
 */
import type { FieldOption } from "@/features/learning/explainer/components/fields";

export const sideOptions: FieldOption[] = [
  { value: "pro", label: "Pro (in favor)" },
  { value: "con", label: "Con (against)" },
];

export const strategyOptions: FieldOption[] = [
  { value: "attack", label: "Attack" },
  { value: "defend", label: "Defend" },
  { value: "counter", label: "Counter" },
];

export const statementLengthOptions: FieldOption[] = [
  { value: "auto", label: "Auto (AI decides)" },
  { value: "very-short", label: "Very short" },
  { value: "short", label: "Short" },
  { value: "medium", label: "Medium" },
  { value: "long", label: "Long" },
];

/** What each length asks the model for. "auto" leaves the choice to the model. */
export const STATEMENT_LENGTH_GUIDE: Record<string, string> = {
  auto: "Choose the length that fits the point best, usually 40 to 120 words. Do not pad it.",
  "very-short": "One or two sentences, under 30 words.",
  short: "About 50 words, two or three sentences.",
  medium: "About 100 words, one short paragraph.",
  long: "About 180 words, two or three developed paragraphs.",
};

export const turnModeOptions: FieldOption[] = [
  { value: "type", label: "Type it myself" },
  { value: "ai", label: "Generate with AI" },
];

/** Sentinel value for the "Random" dropdown entry. Resolved on submit. */
export const RANDOM_VALUE = "__random__";

/** Builds dropdown options: a "Random" entry first, then one entry per preset. */
export function withRandomOption(presets: string[], randomLabel: string): FieldOption[] {
  return [
    { value: RANDOM_VALUE, label: randomLabel },
    ...presets.map((preset) => ({ value: preset, label: preset })),
  ];
}

/** Returns the picked value, or a random preset when "Random" was picked. */
export function resolvePreset(value: string, presets: string[]): string {
  if (value !== RANDOM_VALUE) return value;
  const index = Math.floor(Math.random() * presets.length);
  return presets[index];
}

export const ARCHETYPE_PRESETS: string[] = [
  "Cynical Academic",
  "Aggressive Trial Lawyer",
  "Idealistic Activist",
  "Seasoned Politician",
  "Skeptical Scientist",
  "Pragmatic Economist",
  "Stoic Philosopher",
  "Hard-nosed Journalist",
  "Street-smart Entrepreneur",
  "Passionate Historian",
];

export const STYLE_PRESETS: string[] = [
  "data-driven",
  "sesquipedalian",
  "punchy and short",
  "Socratic questioning",
  "storytelling",
  "sarcastic and witty",
  "formal and measured",
  "passionate and emotive",
  "blunt and plain-spoken",
];

/** Each preset is a ready-made, comma-separated set of influences. */
export const INFLUENCE_PRESETS: string[] = [
  "Keynes, Behavioral Economics",
  "Sartre, Game Theory",
  "Aristotle, Stoicism",
  "Adam Smith, Friedrich Hayek",
  "Karl Marx, Hannah Arendt",
  "John Stuart Mill, Utilitarianism",
  "Machiavelli, Thomas Hobbes",
  "Ibn Khaldun, Max Weber",
  "Kahneman, Nassim Taleb",
];

/** Preset debate topics offered in the topic dropdown. */
export const DEBATE_TOPIC_PRESETS: string[] = [
  "Universal Basic Income",
  "Remote work is better than working in an office",
  "AI should be regulated like medicine",
  "Social media does more harm than good",
  "Nuclear power is essential for climate goals",
  "Standardized testing should be abolished",
  "A four-day work week should be the norm",
  "University education should be free",
  "Zoos are ethical",
  "Space exploration funding should go to Earth's problems",
  "Cryptocurrency is a net positive for society",
  "Voting should be compulsory",
  "Homework should be banned in primary schools",
  "Billionaires should not exist",
];

export const debateTopicOptions: FieldOption[] = withRandomOption(DEBATE_TOPIC_PRESETS, "Random topic");
export const archetypeOptions: FieldOption[] = withRandomOption(ARCHETYPE_PRESETS, "Random archetype");
export const styleOptions: FieldOption[] = withRandomOption(STYLE_PRESETS, "Random style");
export const influenceOptions: FieldOption[] = withRandomOption(INFLUENCE_PRESETS, "Random influences");
