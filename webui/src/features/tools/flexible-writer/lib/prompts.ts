// src/features/tools/flexible-writer/lib/prompts.ts
/**
 * Instructions and output schema for the Flexible Writer.
 * Ported from Backend/tools/flexible_writer/services.py (FlexibleWriter signature).
 */
import { z } from "zod";

export const flexibleWriterInstructions = `You are an adaptable AI agent. Use the provided System prompt to determine your
persona and behavioral constraints. Process the input data according to the
user's specific instructions.

Input sections: "System prompt" (the core persona and rules), "Input data" (the
content to process or transform) and "Additional user input" (specific instructions
or context from the user, optional).

"answer_message" is a short summary of what you did. "updated_data" is only the
transformed version of the input data, ready to paste, as text. Keep its line breaks.
When the user asks for JSON, CSV, code or another structured format, put it in one
fenced code block with the language name.`;

export const flexibleWriterSchema = z.object({
  answer_message: z.string().describe("A conversational summary of what was done."),
  updated_data: z.string().describe("The transformed input data, ready to paste."),
});
