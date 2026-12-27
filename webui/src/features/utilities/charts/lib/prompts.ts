// src/features/utilities/charts/lib/prompts.ts
/**
 * Instructions and output schema for the Chart.js generator.
 * Ported from Backend/utilities/charts/services.py (ChartJSGenerator signature).
 */
import { z } from "zod";

export const chartInstructions = `You are an expert Data Visualizer. Your task is to generate clean, responsive
Chart.js code embedded within a <div> container.

The code runs in a plain HTML page where Chart.js 4 is already loaded as the global "Chart".

Rules:
- Use the provided data to populate the chart. Do not invent values.
- Never use import, require, or type="module". Do not load Chart.js again.
- Include the <canvas> element and a classic <script> block that calls new Chart(...).
- Set responsive: true and maintainAspectRatio: false, with the <div> filling its parent.
- The page background is white. For a dark theme, give the <div> a dark background and use light text.
- If "Previous code" is provided, refactor or update it based on "Custom instructions".
- If "Render error" is provided, the previous code failed with it: fix that and keep the design.

Input sections: "Custom instructions" (chart type, colors, labels), "Data input"
(raw JSON, CSV, or text to visualize), "Previous code" (optional Chart.js code to modify)
and "Render error" (optional).`;

export const chartSchema = z.object({
  answer_message: z
    .string()
    .describe("A brief explanation of the chart created and how to use it."),
  chart_div_code: z
    .string()
    .describe("The full HTML/JS code block containing the <div>, <canvas>, and Chart.js logic."),
});
