// src/features/linguistic/language-tester/lib/options.ts
/**
 * Form option lists for the Language Tester tools.
 */
import type { FieldOption } from "@/features/learning/explainer/components/fields";
import { presetOptions, withRandom } from "@/lib/random-choice";

export const scenarioOptions: FieldOption[] = withRandom(
  presetOptions([
    "Booking a hotel room",
    "At the pharmacy",
    "Ordering food at a café",
    "A job interview",
    "Asking for directions",
    "Shopping for clothes",
    "A doctor's appointment",
    "Negotiating a rent",
  ]),
);

export const personaOptions: FieldOption[] = withRandom(
  presetOptions([
    "A business traveler",
    "A nurse",
    "A curious student",
    "A tourist in a hurry",
    "A shop owner",
    "A new neighbour",
  ]),
);

export const cefrLevelOptions: FieldOption[] = [
  { value: "A1", label: "A1 — Beginner" },
  { value: "A2", label: "A2 — Elementary" },
  { value: "B1", label: "B1 — Intermediate" },
  { value: "B2", label: "B2 — Upper Intermediate" },
  { value: "C1", label: "C1 — Advanced" },
  { value: "C2", label: "C2 — Proficient" },
];
