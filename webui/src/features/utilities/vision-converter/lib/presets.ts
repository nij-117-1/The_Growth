// src/features/utilities/vision-converter/lib/presets.ts
/**
 * Ready-made focus choices for common images, so the person can pick one with a tap instead of
 * typing. A preset only fills the instruction text, which is then sent like any other instruction.
 * The model still decides the output, and the page still labels it as AI-generated.
 */
import { DEFAULT_INSTRUCTION } from "./validate";

export interface InstructionPreset {
  id: string;
  label: string;
  instruction: string;
}

export const INSTRUCTION_PRESETS: readonly InstructionPreset[] = [
  { id: "whole", label: "Whole image", instruction: DEFAULT_INSTRUCTION },
  {
    id: "tables",
    label: "Tables and prices",
    instruction: "Convert the image to Markdown. Keep every row and column of each table as a Markdown table with the exact values.",
  },
  {
    id: "notes",
    label: "Notes and headings",
    instruction: "Convert the image to Markdown. Keep the heading levels, bullet lists and numbered lists in the same order.",
  },
  {
    id: "code",
    label: "Code or commands",
    instruction: "Convert the image to Markdown. Put code and terminal commands in fenced code blocks, keeping their exact spelling and indentation.",
  },
];

/** The preset whose text matches the field (ignoring surrounding spaces), or null when the text was typed by hand. */
export function presetFor(value: string): InstructionPreset | null {
  const trimmed = value.trim();
  return INSTRUCTION_PRESETS.find((preset) => preset.instruction === trimmed) ?? null;
}
