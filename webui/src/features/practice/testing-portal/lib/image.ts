// src/features/practice/testing-portal/lib/image.ts
/**
 * Server-only: reads an uploaded image into the base64 shape the AI layer expects.
 */
import "server-only";
import { UserFacingError } from "@/lib/action-result";

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

export interface ImageInput {
  mimeType: string;
  base64: string;
}

/** Returns undefined when there is no file. Throws a readable error for a bad or oversized file. */
export async function readImageInput(file: File | null | undefined): Promise<ImageInput | undefined> {
  if (!file || file.size === 0) return undefined;
  if (!file.type.startsWith("image/")) throw new UserFacingError("File must be an image.");
  if (file.size > MAX_IMAGE_BYTES) throw new UserFacingError("The image is too large. Use an image under 8 MB.");
  const bytes = Buffer.from(await file.arrayBuffer());
  return { mimeType: file.type, base64: bytes.toString("base64") };
}
