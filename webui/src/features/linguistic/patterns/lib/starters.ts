/** One-tap starting points for Pattern Drill. Each sends its topic to the same request as typing it. Pure. */
export interface PatternStarter {
  label: string;
  topic: string;
}

export const PATTERN_STARTERS: readonly PatternStarter[] = [
  { label: "Ask for something", topic: "ask for something I want" },
  { label: "Say what I like", topic: "say what I like" },
  { label: "Ask where something is", topic: "ask where something is" },
  { label: "Ask for the bill", topic: "ask for the bill" },
  { label: "Say sorry or thank you", topic: "say sorry or thank you" },
];
