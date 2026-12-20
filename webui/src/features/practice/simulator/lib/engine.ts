// src/features/practice/simulator/lib/engine.ts
/**
 * Server-only simulator steps. Each model step is one forced tool call through runStructured.
 *  - startRun: starting state and first task.
 *  - runCommand: terminal output, new state, and task result for one command.
 *  - requestHint: one hint that does not give the answer.
 *  - requestNextTask: the next task after a pass, if the command turn did not include one.
 * The stored state is replaced only when the model's answer passes the zod schema.
 */
import "server-only";
import { randomUUID } from "crypto";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured, type OrderRule, type StructuredResult } from "@/features/ai/lib/structured";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import type { MasterSubjectScope } from "@/features/master-subject/lib/scope";
import { ENVIRONMENTS } from "./environments";
import { commandSections, hintSections, nextTaskSections, setupSections } from "./prompts";
import { appendTranscript } from "./transcript";
import { deleteRun, getRun, listRuns, saveRun } from "./store";
import {
  HintResponseSchema,
  NextTaskResponseSchema,
  SetupResponseSchema,
  TurnResponseSchema,
  type SimRun,
  type SimulatorDifficulty,
  type SimulatorEnvironment,
  type SimTask,
  type TranscriptEntry,
  type TurnResponse,
} from "../types";

const SETUP_TEMPERATURE = 0.7;
const TURN_TEMPERATURE = 0.2;
const TEXT_TEMPERATURE = 0.4;
const MAX_TOKENS = 2000;

/** The command's reasoning must come before its exit code. */
const TURN_ORDER: OrderRule = { reasoning: ["reasoning"], numeric: ["exitCode"] };

export interface StartInput {
  environment: SimulatorEnvironment;
  customTool: string;
  difficulty: SimulatorDifficulty;
}

export type EngineResult<T> = { ok: true; data: T } | { ok: false; error: string };

interface Caller {
  owner: string;
  scope: MasterSubjectScope;
}

/** Owner and active subject for the signed-in user. Fails when no subject is active. */
async function caller(): Promise<Caller | { error: string }> {
  const identity = await validateIdentity();
  const scoped = await getMasterSubjectScope(identity.username);
  if (!scoped.subject) return { error: "Choose a master subject before you start a simulation." };
  return { owner: identity.username, scope: { activeId: scoped.activeId, legacyId: scoped.legacyId } };
}

async function modelOrError(): Promise<{ client: Awaited<ReturnType<typeof getLlmForCurrentUser>>["client"]; modelName: string } | { error: string }> {
  try {
    const llm = await getLlmForCurrentUser();
    return { client: llm.client, modelName: llm.modelName };
  } catch (error) {
    console.error("[simulator] model not available:", error);
    return { error: "No AI profile is set up for your account, so the simulator cannot run. Set one up, then try again." };
  }
}

function failure<T>(result: Exclude<StructuredResult<unknown>, { ok: true }>): EngineResult<T> {
  console.error("[simulator] model step failed:", result.error);
  return { ok: false, error: "The simulator could not answer. Your progress is kept, so try again." };
}

function nowIso(): string {
  return new Date().toISOString();
}

export async function startRun(input: StartInput): Promise<EngineResult<SimRun>> {
  const who = await caller();
  if ("error" in who) return { ok: false, error: who.error };
  const llm = await modelOrError();
  if ("error" in llm) return { ok: false, error: llm.error };

  const profile = ENVIRONMENTS[input.environment];
  const result = await runStructured({
    client: llm.client,
    modelName: llm.modelName,
    instructions: profile.instructions,
    sections: setupSections({ ...input, previousTasks: [] }),
    schema: SetupResponseSchema,
    toolName: "start_simulation",
    toolDescription: "Return the starting state of the simulated environment and the first task.",
    temperature: SETUP_TEMPERATURE,
    maxTokens: MAX_TOKENS,
  });
  if (!result.ok) return failure(result);

  const time = nowIso();
  const run: SimRun = {
    id: randomUUID(),
    owner: who.owner,
    masterSubjectId: who.scope.activeId,
    environment: input.environment,
    customTool: input.environment === "custom" ? input.customTool.trim() : "",
    difficulty: input.difficulty,
    state: result.data.state,
    task: result.data.task,
    taskDone: false,
    pastTasks: [result.data.task.title],
    tasksPassed: 0,
    hintsUsed: 0,
    transcript: [],
    feedback: "",
    createdAt: time,
    updatedAt: time,
  };
  await saveRun(run, who.owner, who.scope);
  return { ok: true, data: run };
}

export async function runCommand(runId: string, command: string): Promise<EngineResult<SimRun>> {
  const who = await caller();
  if ("error" in who) return { ok: false, error: who.error };
  const run = await getRun(who.owner, who.scope, runId);
  if (!run) return { ok: false, error: "This simulation was not found." };
  if (run.taskDone) return { ok: false, error: "This task is complete. Get the next task first." };
  const llm = await modelOrError();
  if ("error" in llm) return { ok: false, error: llm.error };

  const result = await runStructured({
    client: llm.client,
    modelName: llm.modelName,
    instructions: ENVIRONMENTS[run.environment].instructions,
    sections: commandSections(run, command),
    schema: TurnResponseSchema,
    toolName: "run_command",
    toolDescription: "Return the terminal output, the new state, and whether the current task passed.",
    orderRule: TURN_ORDER,
    temperature: TURN_TEMPERATURE,
    maxTokens: MAX_TOKENS,
  });
  if (!result.ok) return failure(result);

  const turn: TurnResponse = result.data;
  const at = nowIso();
  const entry: TranscriptEntry = {
    command,
    stdout: turn.stdout,
    stderr: turn.stderr,
    exitCode: turn.exitCode,
    at,
  };
  const updated: SimRun = {
    ...run,
    state: turn.state,
    transcript: appendTranscript(run.transcript, entry),
    feedback: turn.feedback,
    updatedAt: at,
  };

  if (turn.taskStatus === "passed") {
    updated.tasksPassed = run.tasksPassed + 1;
    updated.taskDone = true;
    if (turn.nextTask) {
      updated.task = turn.nextTask;
      updated.pastTasks = [...run.pastTasks, turn.nextTask.title].slice(-100);
      updated.taskDone = false;
    }
  }

  await saveRun(updated, who.owner, who.scope);
  return { ok: true, data: updated };
}

export async function requestHint(runId: string): Promise<EngineResult<{ run: SimRun; hint: string }>> {
  const who = await caller();
  if ("error" in who) return { ok: false, error: who.error };
  const run = await getRun(who.owner, who.scope, runId);
  if (!run) return { ok: false, error: "This simulation was not found." };
  if (run.taskDone) return { ok: false, error: "This task is complete. Get the next task first." };
  const llm = await modelOrError();
  if ("error" in llm) return { ok: false, error: llm.error };

  const result = await runStructured({
    client: llm.client,
    modelName: llm.modelName,
    instructions: ENVIRONMENTS[run.environment].instructions,
    sections: hintSections(run),
    schema: HintResponseSchema,
    toolName: "give_hint",
    toolDescription: "Return one hint for the current task.",
    temperature: TEXT_TEMPERATURE,
    maxTokens: 400,
  });
  if (!result.ok) return failure(result);

  const updated: SimRun = { ...run, hintsUsed: run.hintsUsed + 1, updatedAt: nowIso() };
  await saveRun(updated, who.owner, who.scope);
  return { ok: true, data: { run: updated, hint: result.data.hint } };
}

export async function requestNextTask(runId: string): Promise<EngineResult<SimRun>> {
  const who = await caller();
  if ("error" in who) return { ok: false, error: who.error };
  const run = await getRun(who.owner, who.scope, runId);
  if (!run) return { ok: false, error: "This simulation was not found." };
  if (!run.taskDone) return { ok: false, error: "The current task is not complete yet." };
  const llm = await modelOrError();
  if ("error" in llm) return { ok: false, error: llm.error };

  const result = await runStructured({
    client: llm.client,
    modelName: llm.modelName,
    instructions: ENVIRONMENTS[run.environment].instructions,
    sections: nextTaskSections(run, run.pastTasks),
    schema: NextTaskResponseSchema,
    toolName: "next_task",
    toolDescription: "Return the next task for the simulated environment.",
    temperature: SETUP_TEMPERATURE,
    maxTokens: MAX_TOKENS,
  });
  if (!result.ok) return failure(result);

  const task: SimTask = result.data.task;
  const updated: SimRun = {
    ...run,
    task,
    taskDone: false,
    pastTasks: [...run.pastTasks, task.title].slice(-100),
    feedback: "",
    updatedAt: nowIso(),
  };
  await saveRun(updated, who.owner, who.scope);
  return { ok: true, data: updated };
}

export async function listSimulatorRuns(): Promise<EngineResult<SimRun[]>> {
  const who = await caller();
  if ("error" in who) return { ok: false, error: who.error };
  return { ok: true, data: await listRuns(who.owner, who.scope) };
}

export async function removeRun(runId: string): Promise<EngineResult<true>> {
  const who = await caller();
  if ("error" in who) return { ok: false, error: who.error };
  const removed = await deleteRun(who.owner, who.scope, runId);
  return removed ? { ok: true, data: true } : { ok: false, error: "This simulation was not found." };
}
