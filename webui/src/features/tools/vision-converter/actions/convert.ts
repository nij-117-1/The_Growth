// src/features/tools/vision-converter/actions/convert.ts
/**
 * Server actions for the Vision Converter. The model comes from getLlmForCurrentUser(), so the
 * user's own key or the shared key is used on the server, and no key reaches the browser.
 * Results are returned as { ok, data } | { ok: false, error }, and the last result is saved per user.
 */
"use server";

import { AiNotConfiguredError, getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { convertImage } from "../lib/generators";
import { EMPTY_VISION_STATE } from "../lib/persistence";
import { saveVision } from "../lib/storage";
import type { ActionResult, VisionConvertInput, VisionConvertResult } from "../types";

/** Matches the browser limit in lib/image.ts. Anything larger is rejected before the model call. */
const MAX_BASE64_CHARS = 1_400_000;

export async function convertImageAction(input: VisionConvertInput): Promise<ActionResult<VisionConvertResult>> {
  try {
    if (input.image && input.image.base64.length > MAX_BASE64_CHARS) {
      return { ok: false, error: "This image is too large. Try a smaller image." };
    }
    const { client, modelName } = await getLlmForCurrentUser();
    const markdownOutput = await convertImage(client, modelName, input);
    // Only the Markdown is kept on the server. The instruction draft stays in the browser (usePersistedState),
    // and the field is written empty so the stored shape stays the same for older readers.
    await saveVision({ instruction: "", markdownOutput });
    return { ok: true, data: { markdownOutput } };
  } catch (error) {
    if (error instanceof AiNotConfiguredError) return { ok: false, error: error.message };
    return { ok: false, error: error instanceof Error ? error.message : "Conversion failed. Please try again." };
  }
}

/** Clears the saved Markdown for the signed-in user (the Reset button). */
export async function clearVisionResultAction(): Promise<ActionResult<null>> {
  try {
    await saveVision(EMPTY_VISION_STATE);
    return { ok: true, data: null };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Could not clear the saved result." };
  }
}
