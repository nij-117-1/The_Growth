// src/features/utilities/vision-converter/types/index.ts
/**
 * Types for the Vision Converter. The image crosses the server-action boundary as base64 JPEG,
 * resized in the browser first (see lib/image.ts). No API key is ever sent to the browser.
 */

/** A resized image ready for the model. `base64` has no data-URL prefix. */
export interface VisionImage {
  mimeType: string;
  base64: string;
}

export interface VisionConvertInput {
  image: VisionImage | null;
  instruction: string;
}

export interface VisionConvertResult {
  markdownOutput: string;
  /** False when the result could not be saved to the account. */
  saved: boolean;
}

export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };
