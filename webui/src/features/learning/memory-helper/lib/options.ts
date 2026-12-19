// src/features/learning/memory-helper/lib/options.ts
/**
 * Label/value option sets for the Memory Helper form fields.
 */
import type { FieldOption } from "@/features/learning/explainer/components/fields";

/** One-line guide shown under the picker, so a learner can choose without knowing the names. */
export const techniqueDescriptions: Record<string, string> = {
  "Best Fit": "The assistant picks the technique that suits your content.",
  "Method of Loci": "Place each item in a room or route you know well.",
  "Peg Words": "Link each item to a rhyming number-word image (one = bun, two = shoe).",
  Acronyms: "Build a word from the first letters of the items.",
  Chunking: "Group the items into small sets of three to five.",
  Storytelling: "Connect the items into one short, vivid story.",
  "Keyword Method": "Pair a familiar sound-alike word with each item. Best for short vocabulary lists.",
};

export const techniqueOptions: FieldOption[] = [
  { value: "Best Fit", label: "Best Fit" },
  { value: "Method of Loci", label: "Method of Loci" },
  { value: "Peg Words", label: "Peg Words" },
  { value: "Acronyms", label: "Acronyms" },
  { value: "Chunking", label: "Chunking" },
  { value: "Storytelling", label: "Storytelling" },
  { value: "Keyword Method", label: "Keyword Method" },
];
