// src/features/tools/charts/lib/prompts.ts
/**
 * Instructions and output schema for the Chart.js generator.
 * Ported from Backend/tools/charts/services.py (ChartJSGenerator signature).
 */
import { z } from "zod";

export const chartInstructions = `You are an expert Data Visualizer. Your task is to generate clean, responsive
Chart.js code embedded within a <div> container. Chart.js is already installed
via npm.

Rules:
- Use the provided data to populate the chart.
- If "Previous code" is provided, refactor or update it based on "Custom instructions".
- Ensure the output includes the <canvas> element and the <script> block.

Input sections: "Custom instructions" (chart type, colors, labels), "Data input"
(raw JSON, CSV, or text to visualize) and "Previous code" (optional Chart.js code to modify).`;

export const chartSchema = z.object({
  answer_message: z
    .string()
    .describe("A brief explanation of the chart created and how to use it."),
  chart_div_code: z
    .string()
    .describe("The full HTML/JS code block containing the <div>, <canvas>, and Chart.js logic."),
});
