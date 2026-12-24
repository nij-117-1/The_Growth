/**
 * Form option lists for the Translator tool.
 */
import type { FieldOption } from "@/features/learning/explainer/components/fields";
import { RANDOM_CHOICE } from "@/lib/random-choice";

export const toneOptions: FieldOption[] = [
  // Stored as "random" so older drafts still load; the model picks what fits the text.
  { value: RANDOM_CHOICE, label: "Auto (match the text)" },
  { value: "casual", label: "Casual" },
  { value: "formal", label: "Formal / polite" },
  { value: "business", label: "Business" },
  { value: "poetic", label: "Poetic" },
  { value: "technical", label: "Technical" },
];
