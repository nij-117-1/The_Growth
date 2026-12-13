// src/features/tools/flexible-writer/actions/transform.ts
/**
 * Server Action for the Flexible Writer.
 * Transforms input data under a system-prompt-defined persona.
 */
"use server";

import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import {
  FlexibleWriterFormSchema,
  type FlexibleWriterFormValues,
  type FlexibleWriterResponse,
} from "../types";
import { flexibleWriterInstructions, flexibleWriterSchema } from "../lib/prompts";

const TEMPERATURE = 0.7;

export async function transformDataAction(
  input: FlexibleWriterFormValues,
): Promise<FlexibleWriterResponse> {
  const parsed = FlexibleWriterFormSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(
      `Invalid flexible writer request: ${parsed.error.issues.map((i) => i.message).join(", ")}`,
    );
  }
  const values = parsed.data;

  const { client, modelName } = await getLlmForCurrentUser();
  const result = await runStructured({
    client,
    modelName,
    instructions: flexibleWriterInstructions,
    sections: [
      { label: "System prompt", value: values.system_prompt },
      { label: "Input data", value: values.input_data },
      { label: "Additional user input", value: values.additional_user_input },
    ],
    schema: flexibleWriterSchema,
    toolName: "return_transformed_data",
    toolDescription: "Return a short summary of what was done and the transformed data.",
    temperature: TEMPERATURE,
  });
  if (!result.ok) {
    console.error("Flexible writer transformation failed:", result.error);
    throw new Error(result.error);
  }

  return {
    answer_message: result.data.answer_message,
    updated_data: result.data.updated_data,
    status: "success",
  };
}
