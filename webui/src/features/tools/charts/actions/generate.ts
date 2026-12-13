// src/features/tools/charts/actions/generate.ts
/**
 * Server Action for the Chart.js generator.
 * Generates a Chart.js HTML/JS visualization from raw data + instructions.
 */
"use server";

import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import { ChartsFormSchema, type ChartResponse, type ChartsFormValues } from "../types";
import { chartInstructions, chartSchema } from "../lib/prompts";

const TEMPERATURE = 0.4;

export async function generateChartAction(input: ChartsFormValues): Promise<ChartResponse> {
  const parsed = ChartsFormSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(`Invalid chart request: ${parsed.error.issues.map((i) => i.message).join(", ")}`);
  }
  const values = parsed.data;

  const { client, modelName } = await getLlmForCurrentUser();
  const result = await runStructured({
    client,
    modelName,
    instructions: chartInstructions,
    sections: [
      { label: "Custom instructions", value: values.custom_instructions },
      { label: "Data input", value: values.data_input },
      { label: "Previous code", value: values.previous_code },
    ],
    schema: chartSchema,
    toolName: "return_chart_code",
    toolDescription: "Return a short explanation of the chart and the full HTML/JS code for it.",
    temperature: TEMPERATURE,
  });
  if (!result.ok) {
    console.error("Chart generation failed:", result.error);
    throw new Error(result.error);
  }

  return {
    answer_message: result.data.answer_message,
    chart_div_code: result.data.chart_div_code,
    status: "success",
  };
}
