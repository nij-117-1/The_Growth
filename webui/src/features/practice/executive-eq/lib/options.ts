// src/features/practice/executive-eq/lib/options.ts
/**
 * Form options for the Executive EQ Trainer. "random" lets the model choose. The Custom fields add
 * an "Other / Custom" entry that takes free text.
 */
import type { FieldOption } from "@/features/learning/explainer/components/fields";

export const learningFocusOptions: FieldOption[] = [
  { value: "random", label: "Random" },
  { value: "diplomatic_refusal", label: "Diplomatic refusal" },
  { value: "assertive_silence", label: "Assertive silence" },
  { value: "implied_authority", label: "Implied authority" },
  { value: "strategic_ambiguity", label: "Strategic ambiguity" },
  { value: "clear kind feedback", label: "Clear, kind feedback" },
  { value: "delegating clearly", label: "Delegating clearly" },
  { value: "owning a mistake honestly", label: "Owning a mistake" },
  { value: "including everyone in a decision", label: "Including everyone" },
];

export const difficultyOptions: FieldOption[] = [
  { value: "random", label: "Random" },
  { value: "Rising Star", label: "Rising Star" },
  { value: "Seasoned Exec", label: "Seasoned Exec" },
  { value: "Ruthless Board", label: "Ruthless Board" },
  { value: "Crisis Mode", label: "Crisis Mode" },
];

export const roleOptions: FieldOption[] = [
  { value: "random", label: "Random" },
  { value: "First-time manager", label: "First-time manager" },
  { value: "Team captain", label: "Team captain" },
  { value: "Shift lead", label: "Shift lead" },
  { value: "Chief Executive Officer", label: "Chief Executive Officer" },
  { value: "Chief Technology Officer", label: "Chief Technology Officer" },
  { value: "Chief Financial Officer", label: "Chief Financial Officer" },
  { value: "VP of Sales", label: "VP of Sales" },
  { value: "Head of Product", label: "Head of Product" },
  { value: "General Counsel", label: "General Counsel" },
  { value: "Head of People (HR)", label: "Head of People (HR)" },
  { value: "Director of Operations", label: "Director of Operations" },
];

export const narrativeArcOptions: FieldOption[] = [
  { value: "random", label: "Random" },
  { value: "Delegate a task to someone you lead", label: "Delegate a task" },
  { value: "Give hard feedback to someone you lead", label: "Give hard feedback" },
  { value: "Settle a disagreement between two teammates", label: "Settle two teammates" },
  { value: "Own a mistake your team made", label: "Own a team mistake" },
  { value: "Run a ten-minute team meeting that ends with clear jobs", label: "Run a 10-minute meeting" },
  { value: "Delay a product launch without admitting a defect", label: "Delay a launch without admitting a defect" },
  { value: "Deflect a hostile takeover approach", label: "Deflect a hostile takeover approach" },
  { value: "Get budget approved after a missed quarter", label: "Get budget approved after a missed quarter" },
  { value: "Push back on an unrealistic board deadline", label: "Push back on an unrealistic board deadline" },
  { value: "Keep a key client after a service failure", label: "Keep a key client after a service failure" },
  { value: "Win support for a restructuring", label: "Win support for a restructuring" },
  { value: "Negotiate a partnership without giving away leverage", label: "Negotiate a partnership without giving away leverage" },
  { value: "Contain a leak before the press picks it up", label: "Contain a leak before the press picks it up" },
];

export const industryOptions: FieldOption[] = [
  { value: "random", label: "Random" },
  { value: "FinTech", label: "FinTech" },
  { value: "Biotech", label: "Biotech" },
  { value: "Healthcare", label: "Healthcare" },
  { value: "Manufacturing", label: "Manufacturing" },
  { value: "Retail", label: "Retail" },
  { value: "Energy", label: "Energy" },
  { value: "Media", label: "Media" },
  { value: "Government", label: "Government" },
  { value: "Software", label: "Software" },
  { value: "Logistics", label: "Logistics" },
];

/** One-line explanations shown under each preset, so the user knows what they are choosing. */
export const learningFocusHelp: Record<string, string> = {
  random: "The model picks the focus that fits the scenario.",
  diplomatic_refusal: "Say no to a request without losing the relationship.",
  assertive_silence: "Hold your position by saying less, not more.",
  implied_authority: "Show you have the power without stating it.",
  strategic_ambiguity: "Keep your options open without committing or misleading.",
  "clear kind feedback": "Say what happened, its effect and what you want next.",
  "delegating clearly": "Hand over a task with the goal, the limits and when to check in.",
  "owning a mistake honestly": "Say what went wrong and your part, then the fix.",
  "including everyone in a decision": "Hear the quiet voices, then say who does what.",
};

export const difficultyHelp: Record<string, string> = {
  random: "The model picks a difficulty.",
  "Rising Star": "An open counterpart who gives clear signals.",
  "Seasoned Exec": "Guarded, with motives that show only under pressure.",
  "Ruthless Board": "Pushes hard and punishes weak replies.",
  "Crisis Mode": "Time is short, the stakes are high, and the NPC is volatile.",
};
