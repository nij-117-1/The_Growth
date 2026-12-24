/**
 * Server Action for the Chart.js generator.
 * Generates a Chart.js HTML/JS visualization from raw data + instructions.
 * Failures are returned as values: production builds hide thrown messages.
 */
"use server";

import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import { ChartsActionInputSchema, type ChartsActionInput, type ChartsActionResult } from "../types";
import { chartInstructions, chartSchema } from "../lib/prompts";
import { stripCodeFence } from "../lib/document";

const TEMPERATURE = 0.4;

export async function generateChartAction(input: ChartsActionInput): Promise<ChartsActionResult> {
  const parsed = ChartsActionInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues.map((issue) => issue.message).join(". ") };
  }
  const values = parsed.data;

  try {
    const { client, modelName } = await getLlmForCurrentUser();
    const result = await runStructured({
      client,
      modelName,
      instructions: chartInstructions,
      sections: [
        { label: "Custom instructions", value: values.custom_instructions },
        { label: "Data input", value: values.data_input },
        { label: "Previous code", value: values.previous_code },
        { label: "Render error", value: values.render_error },
      ],
      schema: chartSchema,
      toolName: "return_chart_code",
      toolDescription: "Return a short explanation of the chart and the full HTML/JS code for it.",
      temperature: TEMPERATURE,
    });
    if (!result.ok) {
      console.error("Chart generation failed:", result.error);
      return { ok: false, error: `The chart could not be generated. ${result.error}` };
    }
    return {
      ok: true,
      data: {
        answer_message: result.data.answer_message,
        chart_div_code: stripCodeFence(result.data.chart_div_code),
        status: "success",
      },
    };
  } catch (error) {
    console.error("Chart generation failed:", error);
    return { ok: false, error: error instanceof Error ? error.message : "The AI request failed. Try again." };
  }
}
