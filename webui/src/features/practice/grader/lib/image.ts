// src/features/practice/grader/lib/image.ts
/**
 * Checks for the photo of an answer. The same 8 MB limit is enforced on the server in
 * actions/evaluate.ts, so a file that is too large fails before it is uploaded. Pure, so it is tested in plain Node.
 */

export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

/** Returns a plain message when the file cannot be used, or null when it can. */
export function imageProblem(next: Pick<File, "type" | "size">): string | null {
  if (!next.type.startsWith("image/")) return "That file is not an image. Choose a PNG, JPG, or WEBP image.";
  if (next.size > MAX_IMAGE_BYTES) return "That image is over 8 MB, so it was not added. Choose a smaller image.";
  return null;
}
