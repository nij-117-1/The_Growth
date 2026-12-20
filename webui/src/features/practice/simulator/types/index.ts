// src/features/practice/simulator/types/index.ts
/**
 * Zod schemas and types for the Virtual Simulator. Model-facing schemas are flat and use plain
 * strings and numbers. Reasoning keys come before numeric keys, so the orderRule in runStructured
 * can check them.
 */
import { z } from "zod";

export const SIMULATOR_ENVIRONMENTS = ["kubernetes", "linux", "docker", "custom"] as const;
export const SimulatorEnvironmentSchema = z.enum(SIMULATOR_ENVIRONMENTS);
export type SimulatorEnvironment = z.infer<typeof SimulatorEnvironmentSchema>;

export const SIMULATOR_DIFFICULTIES = ["easy", "medium", "hard"] as const;
export const SimulatorDifficultySchema = z.enum(SIMULATOR_DIFFICULTIES);
export type SimulatorDifficulty = z.infer<typeof SimulatorDifficultySchema>;

/** A resource or item in the simulated environment, such as a pod, a file, or a container. */
export const SimObjectSchema = z.object({
  kind: z.string().min(1).max(60),
  name: z.string().min(1).max(120),
  namespace: z.string().max(120).default(""),
  attributes: z.record(z.string().max(120), z.string().max(400)).default({}),
});
export type SimObject = z.infer<typeof SimObjectSchema>;

/** The whole environment at one point in time. The server keeps the last good copy. */
export const SimStateSchema = z.object({
  /** Shell context: the current namespace, working directory, or active context. */
  session: z.string().max(300).default(""),
  objects: z.array(SimObjectSchema).max(200),
});
export type SimState = z.infer<typeof SimStateSchema>;

export const TaskSchema = z.object({
  title: z.string().min(1).max(120),
  /** What the learner sees. */
  goal: z.string().min(1).max(600),
  /** Checked by the model against the state. Not shown to the learner. */
  successCriteria: z.string().min(1).max(600),
});
export type SimTask = z.infer<typeof TaskSchema>;

export const TASK_STATUSES = ["in_progress", "passed"] as const;

/** Output of the first call: the starting state and the first task. */
export const SetupResponseSchema = z.object({
  reasoning: z.string().min(1).max(1200),
  state: SimStateSchema,
  task: TaskSchema,
});
export type SetupResponse = z.infer<typeof SetupResponseSchema>;

/** Output of each command: what the terminal prints, the new state, and the task result. */
export const TurnResponseSchema = z.object({
  reasoning: z.string().min(1).max(1200),
  stdout: z.string().max(4000),
  stderr: z.string().max(2000),
  exitCode: z.number().int().min(0).max(255),
  state: SimStateSchema,
  taskStatus: z.enum(TASK_STATUSES),
  feedback: z.string().max(800),
  /** Set only when taskStatus is "passed" and more practice is wanted. */
  nextTask: TaskSchema.nullable(),
});
export type TurnResponse = z.infer<typeof TurnResponseSchema>;

export const HintResponseSchema = z.object({
  hint: z.string().min(1).max(600),
});

/** Used when a task passed but the turn did not include the next one. */
export const NextTaskResponseSchema = z.object({
  task: TaskSchema,
});

export const TranscriptEntrySchema = z.object({
  command: z.string().max(1000),
  stdout: z.string().max(4000),
  stderr: z.string().max(2000),
  exitCode: z.number().int(),
  at: z.string(),
});
export type TranscriptEntry = z.infer<typeof TranscriptEntrySchema>;

export const SimRunSchema = z.object({
  id: z.string().min(1),
  owner: z.string().min(1),
  masterSubjectId: z.string().nullable().default(null),
  environment: SimulatorEnvironmentSchema,
  customTool: z.string().max(60).default(""),
  difficulty: SimulatorDifficultySchema,
  state: SimStateSchema,
  task: TaskSchema,
  /** True after the current task passed and before the next one is set. Commands are paused. */
  taskDone: z.boolean().default(false),
  /** Titles of every task given in this run, so the model does not repeat them. */
  pastTasks: z.array(z.string().max(120)).max(100).default([]),
  /** Tasks finished so far in this run. */
  tasksPassed: z.number().int().min(0),
  hintsUsed: z.number().int().min(0),
  transcript: z.array(TranscriptEntrySchema),
  feedback: z.string().max(800),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type SimRun = z.infer<typeof SimRunSchema>;

export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };
