// src/features/tools/diagram/actions/generate.ts
/**
 * Server Action for the Diagram Generator.
 * Generates or edits Mermaid / Draw.io diagram code.
 */
"use server";

import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import { DiagramFormSchema, type DiagramFormValues, type DiagramResponse } from "../types";
import { diagramInstructions, diagramSchema } from "../lib/prompts";

const TEMPERATURE = 0.4;

export async function generateDiagramAction(input: DiagramFormValues): Promise<DiagramResponse> {
  const parsed = DiagramFormSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(`Invalid diagram request: ${parsed.error.issues.map((i) => i.message).join(", ")}`);
  }
  const values = parsed.data;
  const existingCode =
    values.format === "drawio" ? values.existing_drawio : values.existing_mermaid;

  const { client, modelName } = await getLlmForCurrentUser();
  const result = await runStructured({
    client,
    modelName,
    instructions: diagramInstructions[values.format],
    sections: [
      { label: "Instruction", value: values.instruction },
      { label: "Context", value: values.context },
      { label: "Existing code", value: existingCode },
    ],
    schema: diagramSchema,
    toolName: values.format === "drawio" ? "return_drawio_diagram" : "return_mermaid_diagram",
    toolDescription: `Return the ${values.format === "drawio" ? "Draw.io XML" : "Mermaid.js code"} for the diagram and a short explanation.`,
    temperature: TEMPERATURE,
  });
  if (!result.ok) {
    console.error("Diagram generation failed:", result.error);
    throw new Error(result.error);
  }

  return {
    message: result.data.answer_message,
    code: result.data.updated_code,
    format: values.format,
    status: "success",
  };
}
