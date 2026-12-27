/**
 * Server Action for the Diagram Generator.
 * Generates or edits Mermaid / Draw.io diagram code.
 * Failures are returned as values: production builds hide thrown messages.
 */
"use server";

import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import { DiagramActionInputSchema, type DiagramActionInput, type DiagramActionResult } from "../types";
import { diagramInstructions, diagramSchema } from "../lib/prompts";
import { stripCodeFence } from "../lib/code";

const TEMPERATURE = 0.4;

export async function generateDiagramAction(input: DiagramActionInput): Promise<DiagramActionResult> {
  const parsed = DiagramActionInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues.map((issue) => issue.message).join(". ") };
  }
  const values = parsed.data;
  const existingCode = values.format === "drawio" ? values.existing_drawio : values.existing_mermaid;

  try {
    const { client, modelName } = await getLlmForCurrentUser();
    const result = await runStructured({
      client,
      modelName,
      instructions: diagramInstructions[values.format],
      sections: [
        { label: "Instruction", value: values.instruction },
        { label: "Context", value: values.context },
        { label: "Existing code", value: existingCode },
        { label: "Render error", value: values.render_error },
      ],
      schema: diagramSchema,
      toolName: values.format === "drawio" ? "return_drawio_diagram" : "return_mermaid_diagram",
      toolDescription: `Return the ${values.format === "drawio" ? "Draw.io XML" : "Mermaid.js code"} for the diagram and a short explanation.`,
      temperature: TEMPERATURE,
    });
    if (!result.ok) {
      console.error("Diagram generation failed:", result.error);
      return { ok: false, error: `The diagram could not be generated. ${result.error}` };
    }
    return {
      ok: true,
      data: {
        message: result.data.answer_message,
        code: stripCodeFence(result.data.updated_code),
        format: values.format,
        status: "success",
      },
    };
  } catch (error) {
    console.error("Diagram generation failed:", error);
    return { ok: false, error: error instanceof Error ? error.message : "The AI request failed. Try again." };
  }
}
