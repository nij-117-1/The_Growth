// src/features/learning/pareto-topics/lib/input.ts
/** Checks the 80/20 form and builds the model input. Pure and client-safe. */
import type { ParetoFormValues } from "../types";
import { FIELD_MAX, GOAL_MAX, INSTRUCTIONS_MAX, LEVEL_MAX, requireText } from "./validate";

export function toParetoInput(values: ParetoFormValues) {
  const instructions = values.instructions.trim();
  return {
    field: requireText(values.field, "Field", FIELD_MAX),
    goal: requireText(values.goal, "Goal", GOAL_MAX),
    level: requireText(values.level, "Level", LEVEL_MAX),
    customInstructions: instructions === "" ? "None" : requireText(instructions, "Instructions", INSTRUCTIONS_MAX),
  };
}
