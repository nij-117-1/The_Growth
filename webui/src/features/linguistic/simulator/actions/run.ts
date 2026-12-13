// src/features/linguistic/simulator/actions/run.ts
/**
 * Server Action for a one-shot behavioral simulation (replaces POST /linguistic/simulator/run).
 */
"use server";

import { randomUUID } from "node:crypto";
import { generateSimulator } from "../lib/generate";
import { parseOrThrow } from "../lib/input";
import { SIMULATION_INSTRUCTIONS, simulationSchema } from "../lib/signatures";
import {
  SimulationFormSchema,
  type SimulationFormValues,
  type SimulationResponse,
} from "../types";

export async function simulatorRunAction(input: SimulationFormValues): Promise<SimulationResponse> {
  const form = parseOrThrow(SimulationFormSchema, input, "Invalid simulation request");
  const simulationId = randomUUID();

  const data = await generateSimulator({
    instructions: SIMULATION_INSTRUCTIONS,
    sections: [
      { label: "Persona", value: form.persona },
      { label: "Scenario", value: form.scenario },
      { label: "User input", value: form.user_input },
      { label: "Additional context", value: form.additional_context.trim() },
      { label: "Run ID", value: simulationId },
    ],
    schema: simulationSchema,
    toolName: "write_simulation_run",
    toolDescription: "Return the persona's thought process, chosen action, spoken dialogue, and emotional state.",
  });

  return { simulation_id: simulationId, ...data };
}
