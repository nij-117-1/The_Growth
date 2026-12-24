// src/features/practice/simulator/actions/index.ts
/**
 * Server Actions for the Virtual Simulator. Each returns { ok, data } or { ok: false, error } so the
 * UI can show a readable message (production builds replace thrown server errors with a generic one).
 */
"use server";

import { z } from "zod";
import { createSimulator, draftSimulator, listSimulators, removeSimulator, setSimulatorActive } from "../lib/builder";
import {
  checkGoal,
  listSessions,
  removeSession,
  requestDebrief,
  requestHint,
  requestNextTask,
  sendInput,
  startSession,
} from "../lib/engine";
import {
  SimulatorDifficultySchema,
  SimulatorFieldsSchema,
  type ActionResult,
  type GoalCheckResponse,
  type Simulator,
  type SimulatorFields,
  type SimRun,
} from "../types";

const DraftSchema = z.object({
  description: z.string().trim().min(10, "Describe the environment in a few sentences.").max(2000, "Keep the description under 2000 characters."),
  name: z.string().trim().max(80).default(""),
});

const StartSchema = z.object({
  simulatorId: z.string().min(1).max(100),
  difficulty: SimulatorDifficultySchema,
});

const InputSchema = z.object({
  runId: z.string().min(1).max(100),
  input: z.string().trim().min(1, "Type something first.").max(4000, "Keep the message under 4000 characters."),
});

const IdSchema = z.string().min(1).max(100);

function issues(error: z.ZodError): string {
  return error.issues.map((issue) => issue.message).join(" ");
}

function badId(): ActionResult<never> {
  return { ok: false, error: "This was not found." };
}

export async function listSimulatorsAction(): Promise<ActionResult<Simulator[]>> {
  return listSimulators();
}

export async function draftSimulatorAction(input: unknown): Promise<ActionResult<SimulatorFields>> {
  const parsed = DraftSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: issues(parsed.error) };
  return draftSimulator(parsed.data.description, parsed.data.name);
}

export async function createSimulatorAction(input: unknown): Promise<ActionResult<Simulator>> {
  return createSimulator(input);
}

export async function setSimulatorActiveAction(id: unknown, active: unknown): Promise<ActionResult<Simulator>> {
  const parsed = IdSchema.safeParse(id);
  if (!parsed.success || typeof active !== "boolean") return badId();
  return setSimulatorActive(parsed.data, active);
}

export async function deleteSimulatorAction(id: unknown): Promise<ActionResult<true>> {
  const parsed = IdSchema.safeParse(id);
  if (!parsed.success) return badId();
  return removeSimulator(parsed.data);
}

export async function startSessionAction(input: unknown): Promise<ActionResult<SimRun>> {
  const parsed = StartSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: issues(parsed.error) };
  return startSession(parsed.data);
}

export async function listSessionsAction(): Promise<ActionResult<SimRun[]>> {
  return listSessions();
}

export async function sendSessionInputAction(input: unknown): Promise<ActionResult<SimRun>> {
  const parsed = InputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: issues(parsed.error) };
  return sendInput(parsed.data.runId, parsed.data.input);
}

export async function checkSessionGoalAction(runId: unknown): Promise<ActionResult<{ run: SimRun; check: GoalCheckResponse }>> {
  const parsed = IdSchema.safeParse(runId);
  if (!parsed.success) return badId();
  return checkGoal(parsed.data);
}

export async function sessionHintAction(runId: unknown): Promise<ActionResult<{ run: SimRun; hint: string }>> {
  const parsed = IdSchema.safeParse(runId);
  if (!parsed.success) return badId();
  return requestHint(parsed.data);
}

export async function sessionDebriefAction(runId: unknown): Promise<ActionResult<SimRun>> {
  const parsed = IdSchema.safeParse(runId);
  if (!parsed.success) return badId();
  return requestDebrief(parsed.data);
}

export async function sessionNextTaskAction(runId: unknown): Promise<ActionResult<SimRun>> {
  const parsed = IdSchema.safeParse(runId);
  if (!parsed.success) return badId();
  return requestNextTask(parsed.data);
}

export async function deleteSessionAction(runId: unknown): Promise<ActionResult<true>> {
  const parsed = IdSchema.safeParse(runId);
  if (!parsed.success) return badId();
  return removeSession(parsed.data);
}
