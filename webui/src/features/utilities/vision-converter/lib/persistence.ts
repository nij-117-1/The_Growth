// src/features/utilities/vision-converter/lib/persistence.ts
/**
 * Per-user storage namespace and saved-state reader for the Vision Converter. Stored on the
 * server with user-data-store (not localStorage). The image itself is not saved.
 */
export const VISION_NAMESPACE = "vision-converter";

export interface SavedVisionState {
  instruction: string;
  markdownOutput: string | null;
}

export const EMPTY_VISION_STATE: SavedVisionState = { instruction: "", markdownOutput: null };

export function parseSavedState(value: unknown): SavedVisionState {
  const saved: Record<string, unknown> =
    typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
  return {
    instruction: typeof saved.instruction === "string" ? saved.instruction : "",
    markdownOutput: typeof saved.markdownOutput === "string" ? saved.markdownOutput : null,
  };
}
