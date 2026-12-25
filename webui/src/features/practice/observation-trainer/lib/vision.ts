// src/features/practice/observation-trainer/lib/vision.ts
/**
 * Shared server-side helpers for the observation trainer's image calls: parsing the uploaded data URL
 * and running one structured model call with the image attached.
 */
import type { z } from "zod";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured, type StructuredInput } from "@/features/ai/lib/structured";
import { UserFacingError } from "@/lib/action-result";

export const TEMPERATURE = 0.3;
const DATA_URL = /^data:(image\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/=\s]+)$/i;

export interface ImageInput {
  mimeType: string;
  base64: string;
}

/** The form sends the image as a data URL. Other forms of image input are not supported by the runner. */
export function parseImage(image: string): ImageInput {
  const match = DATA_URL.exec(image.trim());
  if (!match) throw new UserFacingError("Upload the image as a file (PNG, JPEG, or similar).");
  return { mimeType: match[1], base64: match[2].replace(/\s/g, "") };
}

/** One structured call with the image attached. Throws a readable error when the model fails. */
export async function runVision<S extends z.ZodType>(
  image: ImageInput,
  options: Omit<StructuredInput<S>, "client" | "modelName" | "temperature" | "images">,
): Promise<z.output<S>> {
  const { client, modelName } = await getLlmForCurrentUser();
  const result = await runStructured({
    ...options,
    client,
    modelName,
    images: [image],
    temperature: TEMPERATURE,
  });
  if (!result.ok) throw new UserFacingError(result.error);
  return result.data;
}
