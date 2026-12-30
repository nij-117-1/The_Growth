// src/features/practice/simulator/types/index.ts
/**
 * Zod schemas and types for the Virtual Simulator. A simulator is a saved profile for one
 * environment in any field (a triage desk, a kitchen, a lab, a sales call, a Kubernetes cluster).
 * A session is one run of a simulator. A learner can run many sessions of the same simulator.
 * Model-facing schemas are flat and use plain strings.
 */
import { z } from "zod";

export const SIMULATOR_DIFFICULTIES = ["easy", "medium", "hard"] as const;
export const SimulatorDifficultySchema = z.enum(SIMULATOR_DIFFICULTIES);
export type SimulatorDifficulty = z.infer<typeof SimulatorDifficultySchema>;

export const SIMULATOR_SOURCES = ["builtin", "custom"] as const;

/** The text a simulator is built from. The model drafts these fields; the learner can review them. */
export const SimulatorFieldsSchema = z.object({
  name: z.string().min(1).max(80),
  field: z.string().min(1).max(80),
  summary: z.string().min(1).max(400),
  /** Who the learner is in this environment and what they are practising. */
  role: z.string().min(1).max(1500),
  /** How the environment, people, or tools respond to the learner's inputs. */
  environmentRules: z.string().min(1).max(3000),
  /** What the environment keeps track of between inputs. */
  stateGuide: z.string().min(1).max(1500),
  /** The kinds of tasks and goals a session uses. */
  taskStyle: z.string().min(1).max(1000),
  exampleInputs: z.array(z.string().min(1).max(200)).max(5),
});
export type SimulatorFields = z.infer<typeof SimulatorFieldsSchema>;

export const SimulatorSchema = SimulatorFieldsSchema.extend({
  id: z.string().min(1).max(100),
  source: z.enum(SIMULATOR_SOURCES),
  owner: z.string().min(1).max(200).nullable().default(null),
  masterSubjectId: z.string().nullable().default(null),
  active: z.boolean().default(true),
  createdAt: z.string(),
  updatedAt: z.string(),
}).refine((value) => value.source === "builtin" || value.owner !== null, {
  message: "A custom simulator must have an owner.",
  path: ["owner"],
});
export type Simulator = z.infer<typeof SimulatorSchema>;

/** Output of the design call: the drafted fields, after a short reasoning note. */
export const DesignResponseSchema = SimulatorFieldsSchema.extend({
  reasoning: z.string().min(1).max(1200),
});

/** The shared state of an environment at one point in time. The server keeps the last good copy. */
export const SimObjectSchema = z.object({
  kind: z.string().min(1).max(60),
  name: z.string().min(1).max(120),
  namespace: z.string().max(120).default(""),
  attributes: z.record(z.string().max(120), z.string().max(400)).default({}),
});
export type SimObject = z.infer<typeof SimObjectSchema>;

export const SimStateSchema = z.object({
  /** Where the learner is right now: a namespace, a room, a shift, a file, a case. */
  session: z.string().max(300).default(""),
  objects: z.array(SimObjectSchema).max(200),
});
export type SimState = z.infer<typeof SimStateSchema>;

export const TaskSchema = z.object({
  title: z.string().min(1).max(120),
  /** What the learner sees. */
  goal: z.string().min(1).max(600),
  /** Checked by the model against the state and conversation. Not shown to the learner. */
  successCriteria: z.string().min(1).max(600),
});
export type SimTask = z.infer<typeof TaskSchema>;

/** Output of the first call: the starting state and the first task. */
export const SetupResponseSchema = z.object({
  reasoning: z.string().min(1).max(1200),
  state: SimStateSchema,
  task: TaskSchema,
});
export type SetupResponse = z.infer<typeof SetupResponseSchema>;

/** Output of each learner input: what the environment says back, and the new state. */
export const TurnResponseSchema = z.object({
  reasoning: z.string().min(1).max(1200),
  /** Whatever the environment shows or says, in its own format. Can be empty. */
  output: z.string().max(4000),
  state: SimStateSchema,
});
export type TurnResponse = z.infer<typeof TurnResponseSchema>;

/** Output of a goal check. Reasoning comes first, then the verdict. */
export const GOAL_VERDICTS = ["met", "not_met"] as const;
export const GoalCheckResponseSchema = z.object({
  reasoning: z.string().min(1).max(1200),
  verdict: z.enum(GOAL_VERDICTS),
  feedback: z.string().min(1).max(800),
});
export type GoalCheckResponse = z.infer<typeof GoalCheckResponseSchema>;

export const HintResponseSchema = z.object({
  hint: z.string().min(1).max(600),
});

export const DebriefResponseSchema = z.object({
  debrief: z.string().min(1).max(8000),
});

/** Used when the goal is met and the next task was not set in the check. */
export const NextTaskResponseSchema = z.object({
  task: TaskSchema,
});

/** One learner input and the environment's reply. */
export const TranscriptEntrySchema = z.object({
  input: z.string().max(4000),
  output: z.string().max(4000),
  at: z.string(),
});
export type TranscriptEntry = z.infer<typeof TranscriptEntrySchema>;

/** A session. The simulator is a snapshot taken when the session starts, so edits do not change it. */
export const SimRunSchema = z.object({
  id: z.string().min(1),
  owner: z.string().min(1),
  masterSubjectId: z.string().nullable().default(null),
  simulator: SimulatorSchema,
  difficulty: SimulatorDifficultySchema,
  state: SimStateSchema,
  task: TaskSchema,
  /** True after a goal check passed and before the next task is set. Input is paused. */
  taskDone: z.boolean().default(false),
  /** Titles of every task given in this session, so the model does not repeat them. */
  pastTasks: z.array(z.string().max(120)).max(100).default([]),
  /** Tasks passed so far in this session. */
  tasksPassed: z.number().int().min(0),
  hintsUsed: z.number().int().min(0),
  /** Goal checks run on the current task, reset when the task changes. */
  goalChecks: z.number().int().min(0).default(0),
  transcript: z.array(TranscriptEntrySchema),
  /** Feedback from the latest goal check. */
  feedback: z.string().max(800),
  /** The expert debrief of the current task, in Markdown. Empty until the learner asks for it. */
  debrief: z.string().max(8000).default(""),
  /** True when the learner asked to see the solution before the goal was met. */
  revealed: z.boolean().default(false),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type SimRun = z.infer<typeof SimRunSchema>;

export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };

/** Returned when no master subject is active. The page shows a guided step for it, not a generic error. */
export const NO_SUBJECT_MESSAGE = "Choose a master subject before you use the simulator.";
