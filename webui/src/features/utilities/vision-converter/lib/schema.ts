// src/features/utilities/vision-converter/lib/schema.ts
/**
 * Instructions and output schema for the Vision Converter. The instruction text is copied from the
 * DSPy signature ImageToMarkdown in Backend/tools/vision_converter/schemas.py, so both stacks give
 * the model the same guidance. Server-only: used by lib/generators.ts.
 */
import { z } from "zod";

export const IMAGE_TO_MARKDOWN_INSTRUCTIONS = `You are a Vision-to-Markdown Expert. Analyze the provided image and convert its content into high-quality, well-structured Markdown. Maintain formatting like tables, headers, and lists.

Inputs you will receive:
- The image, attached to the request. It is the object to be analyzed.
- Instruction: instructions on what to extract from the image.

Return the complete converted Markdown through the tool.`;

export const imageToMarkdownSchema = z.object({
  markdownOutput: z.string().describe("The complete converted Markdown string."),
});
