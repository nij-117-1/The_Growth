// src/features/practice/simulator/lib/engine.ts
/**
 * Server-only session steps. Each model step is one forced tool call through runStructured.
 *  - startSession: starting state and first task, for a chosen simulator.
 *  - sendInput: the environment's reply to any learner input, and the new state.
 *  - checkGoal: a separate judgement, run only when the learner asks for it.
 *  - requestHint: one hint that does not give the answer.
 *  - requestDebrief: how an expert would do the task. Before the goal is met, this ends the task.
 *  - requestNextTask: the next task after the current one is finished.
 * The stored state changes only when the model's answer passes the zod schema.
 */
import "server-only";
import { randomUUID } from "crypto";
import { runStructured } from "@/features/ai/lib/structured";
import { caller, modelFailure, modelOrError, type EngineResult } from "./caller";
import { simulatorForSession } from "./builder";
import {
  debriefInstructions,
  debriefSections,
  goalCheckSections,
  hintInstructions,
  hintSections,
  inputSections,
  judgeInstructions,
  nextTaskSections,
  setupSections,
  simulatorInstructions,
} from "./prompts";
import { appendTranscript } from "./transcript";
import { deleteRun, getRun, listRuns, saveRun } from "./store";
import {
  DebriefResponseSchema,
  GoalCheckResponseSchema,
  HintResponseSchema,
  NextTaskResponseSchema,
  SetupResponseSchema,
  TurnResponseSchema,
  type GoalCheckResponse,
  type SimRun,
  type SimulatorDifficulty,
  type SimTask,
  type TranscriptEntry,
} from "../types";

const SETUP_TEMPERATURE = 0.7;
const TURN_TEMPERATURE = 0.3;
const CHECK_TEMPERATURE = 0;
const TEXT_TEMPERATURE = 0.4;
const MAX_TOKENS = 2000;

export interface StartInput {
  simulatorId: string;
  difficulty: SimulatorDifficulty;
}

function nowIso(): string {
  return new Date().toISOString();
}

/** Starts a new session of a simulator. Each session keeps its own state and transcript. */
export async function startSession(input: StartInput): Promise<EngineResult<SimRun>> {
  const who = await caller();
  if ("error" in who) return { ok: false, error: who.error };
  const simulator = await simulatorForSession(input.simulatorId);
  if (!simulator.ok) return simulator;
  const llm = await modelOrError();
  if ("error" in llm) return { ok: false, error: llm.error };

  const result = await runStructured({
    client: llm.client,
    modelName: llm.modelName,
    instructions: simulatorInstructions(simulator.data),
    sections: setupSections({ simulator: simulator.data, difficulty: input.difficulty, previousTasks: [] }),
    schema: SetupResponseSchema,
    toolName: "start_session",
    toolDescription: "Return the starting state of the environment and the first task.",
    temperature: SETUP_TEMPERATURE,
    maxTokens: MAX_TOKENS,
  });
  if (!result.ok) return modelFailure(result);

  const time = nowIso();
  const run: SimRun = {
    id: randomUUID(),
    owner: who.owner,
    masterSubjectId: who.scope.activeId,
    simulator: simulator.data,
    difficulty: input.difficulty,
    state: result.data.state,
    task: result.data.task,
    taskDone: false,
    pastTasks: [result.data.task.title],
    tasksPassed: 0,
    hintsUsed: 0,
    goalChecks: 0,
    transcript: [],
    feedback: "",
    debrief: "",
    revealed: false,
    createdAt: time,
    updatedAt: time,
  };
  await saveRun(run, who.owner, who.scope);
  return { ok: true, data: run };
}

/** Sends one learner input (any text) and saves the environment's reply and the new state. */
export async function sendInput(runId: string, input: string): Promise<EngineResult<SimRun>> {
  const who = await caller();
  if ("error" in who) return { ok: false, error: who.error };
  const run = await getRun(who.owner, who.scope, runId);
  if (!run) return { ok: false, error: "This session was not found." };
  if (run.taskDone) return { ok: false, error: "This task is finished. Get the next task first." };
  const llm = await modelOrError();
  if ("error" in llm) return { ok: false, error: llm.error };

  const result = await runStructured({
    client: llm.client,
    modelName: llm.modelName,
    instructions: simulatorInstructions(run.simulator),
    sections: inputSections(run, input),
    schema: TurnResponseSchema,
    toolName: "respond_to_input",
    toolDescription: "Return the environment's reply to the learner's input and the new state.",
    temperature: TURN_TEMPERATURE,
    maxTokens: MAX_TOKENS,
  });
  if (!result.ok) return modelFailure(result);

  const at = nowIso();
  const entry: TranscriptEntry = { input, output: result.data.output, at };
  const updated: SimRun = {
    ...run,
    state: result.data.state,
    transcript: appendTranscript(run.transcript, entry),
    updatedAt: at,
  };
  await saveRun(updated, who.owner, who.scope);
  return { ok: true, data: updated };
}

/** Judges the attempt against the goal. Runs only when the learner presses the check button. */
export async function checkGoal(runId: string): Promise<EngineResult<{ run: SimRun; check: GoalCheckResponse }>> {
  const who = await caller();
  if ("error" in who) return { ok: false, error: who.error };
  const run = await getRun(who.owner, who.scope, runId);
  if (!run) return { ok: false, error: "This session was not found." };
  if (run.taskDone) return { ok: false, error: "This task is finished. Get the next task first." };
  if (run.transcript.length === 0) return { ok: false, error: "Try something in the environment first, then check the goal." };
  const llm = await modelOrError();
  if ("error" in llm) return { ok: false, error: llm.error };

  const result = await runStructured({
    client: llm.client,
    modelName: llm.modelName,
    instructions: judgeInstructions(run.simulator),
    sections: goalCheckSections(run),
    schema: GoalCheckResponseSchema,
    toolName: "judge_goal",
    toolDescription: "Return whether the goal is met, with feedback on what is done and what is missing.",
    temperature: CHECK_TEMPERATURE,
    maxTokens: MAX_TOKENS,
  });
  if (!result.ok) return modelFailure(result);

  const check = result.data;
  const met = check.verdict === "met";
  const updated: SimRun = {
    ...run,
    feedback: check.feedback,
    goalChecks: run.goalChecks + 1,
    taskDone: met,
    tasksPassed: met ? run.tasksPassed + 1 : run.tasksPassed,
    updatedAt: nowIso(),
  };
  await saveRun(updated, who.owner, who.scope);
  return { ok: true, data: { run: updated, check } };
}

export async function requestHint(runId: string): Promise<EngineResult<{ run: SimRun; hint: string }>> {
  const who = await caller();
  if ("error" in who) return { ok: false, error: who.error };
  const run = await getRun(who.owner, who.scope, runId);
  if (!run) return { ok: false, error: "This session was not found." };
  if (run.taskDone) return { ok: false, error: "This task is finished. Get the next task first." };
  const llm = await modelOrError("light");
  if ("error" in llm) return { ok: false, error: llm.error };

  const result = await runStructured({
    client: llm.client,
    modelName: llm.modelName,
    instructions: hintInstructions(run.simulator),
    sections: hintSections(run),
    schema: HintResponseSchema,
    toolName: "give_hint",
    toolDescription: "Return one hint for the current task.",
    temperature: TEXT_TEMPERATURE,
    maxTokens: 400,
  });
  if (!result.ok) return modelFailure(result);

  const updated: SimRun = { ...run, hintsUsed: run.hintsUsed + 1, updatedAt: nowIso() };
  await saveRun(updated, who.owner, who.scope);
  return { ok: true, data: { run: updated, hint: result.data.hint } };
}

/** Explains how an expert would do the task. Asked before the goal is met, it ends the task without a pass. */
export async function requestDebrief(runId: string): Promise<EngineResult<SimRun>> {
  const who = await caller();
  if ("error" in who) return { ok: false, error: who.error };
  const run = await getRun(who.owner, who.scope, runId);
  if (!run) return { ok: false, error: "This session was not found." };
  if (run.debrief) return { ok: true, data: run };
  const llm = await modelOrError();
  if ("error" in llm) return { ok: false, error: llm.error };

  const result = await runStructured({
    client: llm.client,
    modelName: llm.modelName,
    instructions: debriefInstructions(run.simulator),
    sections: debriefSections(run),
    schema: DebriefResponseSchema,
    toolName: "debrief_task",
    toolDescription: "Return the debrief of the task as Markdown.",
    temperature: TEXT_TEMPERATURE,
    maxTokens: MAX_TOKENS,
  });
  if (!result.ok) return modelFailure(result);

  const updated: SimRun = {
    ...run,
    debrief: result.data.debrief,
    revealed: run.revealed || !run.taskDone,
    taskDone: true,
    updatedAt: nowIso(),
  };
  await saveRun(updated, who.owner, who.scope);
  return { ok: true, data: updated };
}

export async function requestNextTask(runId: string): Promise<EngineResult<SimRun>> {
  const who = await caller();
  if ("error" in who) return { ok: false, error: who.error };
  const run = await getRun(who.owner, who.scope, runId);
  if (!run) return { ok: false, error: "This session was not found." };
  if (!run.taskDone) return { ok: false, error: "The current task is not finished yet." };
  const llm = await modelOrError();
  if ("error" in llm) return { ok: false, error: llm.error };

  const result = await runStructured({
    client: llm.client,
    modelName: llm.modelName,
    instructions: simulatorInstructions(run.simulator),
    sections: nextTaskSections(run, run.pastTasks),
    schema: NextTaskResponseSchema,
    toolName: "next_task",
    toolDescription: "Return the next task for the environment.",
    temperature: SETUP_TEMPERATURE,
    maxTokens: MAX_TOKENS,
  });
  if (!result.ok) return modelFailure(result);

  const task: SimTask = result.data.task;
  const updated: SimRun = {
    ...run,
    task,
    taskDone: false,
    pastTasks: [...run.pastTasks, task.title].slice(-100),
    goalChecks: 0,
    feedback: "",
    debrief: "",
    revealed: false,
    updatedAt: nowIso(),
  };
  await saveRun(updated, who.owner, who.scope);
  return { ok: true, data: updated };
}

export async function listSessions(): Promise<EngineResult<SimRun[]>> {
  const who = await caller();
  if ("error" in who) return { ok: false, error: who.error };
  return { ok: true, data: await listRuns(who.owner, who.scope) };
}

export async function removeSession(runId: string): Promise<EngineResult<true>> {
  const who = await caller();
  if ("error" in who) return { ok: false, error: who.error };
  const removed = await deleteRun(who.owner, who.scope, runId);
  return removed ? { ok: true, data: true } : { ok: false, error: "This session was not found." };
}
