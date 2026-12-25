// src/features/practice/visual-feedback/lib/rubrics.ts
/**
 * Rubrics for photo critiques, chosen by master subject kind. Pure data, so it is client-safe and
 * testable. "knowledge" and "mixed" use the generic rubric.
 */
import type { MasterSubjectKind } from "@/features/master-subject/types";
import type { RubricId } from "../types";

export interface RubricCriterion {
  key: string;
  label: string;
  /** What the rater looks at. Sent to the model and shown to the learner. */
  look: string;
}

export interface Rubric {
  id: RubricId;
  title: string;
  criteria: RubricCriterion[];
  /** Fixed limits shown in the UI and sent to the model. */
  limits: string[];
}

const CREATIVE: Rubric = {
  id: "creative",
  title: "Creative work",
  criteria: [
    { key: "proportion", label: "Proportion", look: "Relative sizes and relationships between parts." },
    { key: "composition", label: "Composition", look: "Placement, balance, focal point, use of the frame." },
    { key: "line_form", label: "Line and form", look: "Confidence and control of line, sense of volume or structure." },
    { key: "value_colour", label: "Value and colour", look: "Light and dark range, contrast, colour harmony." },
    { key: "expression", label: "Expression", look: "Mood, character, intent, and what the piece communicates." },
  ],
  limits: [
    "A photo changes colour, brightness and scale, so value and colour are judged as photographed.",
    "Process, time spent and the learner's intent cannot be seen.",
  ],
};

const PHYSICAL: Rubric = {
  id: "physical",
  title: "Posture and stance",
  criteria: [
    { key: "stance_balance", label: "Stance and balance", look: "Base width, foot placement, centre of gravity over the base." },
    { key: "alignment", label: "Alignment", look: "Head, shoulders, hips and knees stacked or angled as the skill needs." },
    { key: "guard_posture", label: "Guard or posture", look: "Hand, arm and torso position for the skill." },
    { key: "weight_distribution", label: "Weight distribution", look: "How weight appears to sit between the feet and through the legs." },
  ],
  limits: [
    "A photo is one moment. It cannot show movement, timing, speed or power.",
    "Hidden angles, clothing and camera angle can hide or distort what the body is doing.",
    "This is not a medical or injury assessment, and it does not certify technique. To check your form, film yourself and compare it with an instructional video. Stop if it hurts, and see a health professional for pain or injury.",
  ],
};

const GENERIC: Rubric = {
  id: "generic",
  title: "General work",
  criteria: [
    { key: "accuracy", label: "Accuracy", look: "How correct or faithful the work is to what it aims to be." },
    { key: "structure", label: "Structure", look: "Organisation, layout and how the parts fit together." },
    { key: "clarity", label: "Clarity", look: "How easy it is to read or understand." },
    { key: "craft", label: "Craft and finish", look: "Care, polish and attention to detail." },
  ],
  limits: [
    "A photo shows the result at one moment, not the process or the effort behind it.",
    "Image quality, lighting and angle can hide detail.",
  ],
};

export function rubricForKind(kind: MasterSubjectKind | undefined): Rubric {
  if (kind === "creative") return CREATIVE;
  if (kind === "physical") return PHYSICAL;
  return GENERIC;
}

/** Looks a rubric up by its id (used when opening a saved critique). */
export function rubricById(id: string): Rubric {
  return [CREATIVE, PHYSICAL, GENERIC].find((rubric) => rubric.id === id) ?? GENERIC;
}

/** The kinds of photo the learner can pick, in the order shown. */
export const RUBRIC_CHOICES: { id: RubricId; label: string; example: string }[] = [
  { id: "creative", label: "Drawing or art", example: "e.g. figure drawing, watercolour landscape" },
  { id: "physical", label: "Stance or posture", example: "e.g. Thai boxing guard, guitar posture" },
  { id: "generic", label: "Other work", example: "e.g. handwriting, woodwork joint" },
];
