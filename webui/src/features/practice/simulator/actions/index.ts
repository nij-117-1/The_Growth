// src/features/practice/simulator/actions/index.ts
/**
 * Server Actions for the Virtual Simulator. Each returns { ok, data } or { ok: false, error } so the
 * UI can show a readable message (production builds replace thrown server errors with a generic one).
 */
"use server";

import { z } from "zod";
import {
  listSimulatorRuns,
  removeRun,
  requestHint,
  requestNextTask,
  runCommand,
  startRun,
} from "../lib/engine";
import {
  SimulatorDifficultySchema,
  SimulatorEnvironmentSchema,
  type ActionResult,
  type SimRun,
} from "../types";

const StartSchema = z
  .object({
    environment: SimulatorEnvironmentSchema,
    customTool: z.string().trim().max(60).default(""),
    difficulty: SimulatorDifficultySchema,
  })
  .refine((value) => value.environment !== "custom" || value.customTool.length > 0, {
    message: "Name the tool you want to practise.",
    path: ["customTool"],
  });

const CommandSchema = z.object({
  runId: z.string().min(1).max(100),
  command: z.string().trim().min(1, "Type a command first.").max(500, "Keep the command under 500 characters."),
});

function issues(error: z.ZodError): string {
  return error.issues.map((issue) => issue.message).join(" ");
}

export async function startSimulatorRunAction(input: unknown): Promise<ActionResult<SimRun>> {
  const parsed = StartSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: issues(parsed.error) };
  return startRun(parsed.data);
}

export async function runSimulatorCommandAction(input: unknown): Promise<ActionResult<SimRun>> {
  const parsed = CommandSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: issues(parsed.error) };
  return runCommand(parsed.data.runId, parsed.data.command);
}

export async function requestSimulatorHintAction(runId: string): Promise<ActionResult<{ run: SimRun; hint: string }>> {
  if (!runId || runId.length > 100) return { ok: false, error: "This simulation was not found." };
  return requestHint(runId);
}

export async function requestSimulatorNextTaskAction(runId: string): Promise<ActionResult<SimRun>> {
  if (!runId || runId.length > 100) return { ok: false, error: "This simulation was not found." };
  return requestNextTask(runId);
}

export async function listSimulatorRunsAction(): Promise<ActionResult<SimRun[]>> {
  return listSimulatorRuns();
}

export async function deleteSimulatorRunAction(runId: string): Promise<ActionResult<true>> {
  if (!runId || runId.length > 100) return { ok: false, error: "This simulation was not found." };
  return removeRun(runId);
}
