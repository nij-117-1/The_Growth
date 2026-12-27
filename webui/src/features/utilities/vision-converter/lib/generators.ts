// src/features/utilities/vision-converter/lib/generators.ts
/**
 * Vision Converter generator. Sends the resized JPEG and the instruction to the model through the
 * structured-output runner and returns the Markdown. Mirrors Backend/tools/vision_converter/services.py.
 *
 * Server-only. The client and model name come from getLlmForCurrentUser() in actions/convert.ts.
 * This file never creates a client itself and never sees an API key.
 */
import type { ResolvedAi } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import { normalizeMarkdown } from "./normalize";
import { IMAGE_TO_MARKDOWN_INSTRUCTIONS, imageToMarkdownSchema } from "./schema";
import { instructionOrDefault, requireImage } from "./validate";
import type { VisionConvertInput } from "../types";

const TEMPERATURE = 0.5;

export async function convertImage(
  client: ResolvedAi["client"],
  modelName: string,
  values: VisionConvertInput,
): Promise<string> {
  const image = requireImage(values.image);
  const instruction = instructionOrDefault(values.instruction);
  const result = await runStructured({
    client,
    modelName,
    instructions: IMAGE_TO_MARKDOWN_INSTRUCTIONS,
    sections: [{ label: "Instruction", value: instruction }],
    images: [{ mimeType: image.mimeType, base64: image.base64 }],
    schema: imageToMarkdownSchema,
    toolName: "return_markdown",
    toolDescription: "Return the complete converted Markdown for the image.",
    temperature: TEMPERATURE,
  });
  // Thrown errors are caught by convertImageAction and returned as { ok: false, error }.
  if (!result.ok) throw new Error(result.error);
  return normalizeMarkdown(result.data);
}
