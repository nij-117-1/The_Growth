/** Server-only AI writer of today's choices. Returns null when the AI fails. Never throws. */
import "server-only";
import { z } from "zod";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
// The learning runner adds the master subject, so goals, injuries and limits reach the model.
import { runStructured } from "@/features/learning/lib/structured";
import type { MasterSubjectKind } from "@/features/master-subject/types";
import { newSeed } from "@/lib/seed";
import type { PracticeSession } from "../../practice-log/types";
import type { DailyTask, Direction, Pain, TaskForm, TaskOption } from "../types";
import { cleanOptions } from "./tasks";

const INSTRUCTIONS = `You set one small practice task for today for a learner who practises alone with you. There is no human teacher, coach or partner: never tell them to find one and never plan partner work, unless the subject background says in-person training is needed for safety; then you may say so. You cannot see or hear them: never claim you checked their work. Every task has a self-check they can do alone (recording, mirror, metronome, comparing with a reference, answering from memory).

Offer three different choices, one of each kind:
- review: something the history shows was hard, skipped, or is fading
- next: one small new step
- light: a 5 minute task for a tired day

Rules:
- If an adjustment is asked for, return exactly one choice: that task made harder or easier. Use kind "next" for harder and "light" or "review" for easier.
- Do not repeat a recent task unchanged, except as a smaller review.
- After "hard" step back. After two "easy" ratings move up.
- Match the level, time, focus, equipment and custom instructions. Custom instructions never override safety.
- With mild pain: slow and gentle, nothing that loads the painful area. Never diagnose or give treatment advice.
- title: short and concrete, with a count or time where it helps. why: one sentence. steps: 2 to 5 short plain sentences.`;

const schema = z.object({
  planReasoning: z.string(),
  choices: z.array(
    z.object({
      kind: z.enum(["review", "next", "light"]),
      title: z.string(),
      why: z.string(),
      steps: z.array(z.string()),
      selfCheck: z.string(),
    }),
  ),
});

export interface GenerateInput {
  kind: MasterSubjectKind;
  form: TaskForm;
  pain: Pain;
  history: readonly DailyTask[];
  recent: readonly PracticeSession[];
  adjust?: { task: DailyTask; direction: Direction };
}

export async function generateOptions({ kind, form, pain, history, recent, adjust }: GenerateInput): Promise<TaskOption[] | null> {
  const past = (t: DailyTask) =>
    `${t.date} | ${t.title} | ${t.status === "open" ? "not done" : t.status}${t.feel ? `, felt ${t.feel}` : ""}${t.note ? ` | note: ${t.note}` : ""}`;
  try {
    const { client, modelName } = await getLlmForCurrentUser();
    const result = await runStructured({
      client,
      modelName,
      instructions: INSTRUCTIONS,
      sections: [
        { label: "Variation seed (use it to vary the tasks)", value: newSeed("daily-task") },
        { label: "Level", value: form.level },
        { label: "Minutes available", value: String(form.minutes) },
        { label: "Focus wanted", value: form.focus },
        { label: "What the learner has", value: form.have },
        { label: "Custom instructions", value: form.custom },
        { label: "Pain today", value: pain.level === "none" ? "none" : `${pain.level}: ${pain.where || "place not given"}` },
        { label: "Last tasks given, newest first", value: history.map(past).join("\n") },
        {
          label: "Recent practice log, newest first",
          value: recent.slice(0, 5).map((s) => `${s.date} | ${s.focus || "no focus"} | notes: ${s.notes || "none"}`).join("\n"),
        },
        { label: "Adjustment asked for", value: adjust ? `Make this ${adjust.direction}: ${adjust.task.title}. Steps: ${adjust.task.steps.join(" ")}` : "" },
      ],
      schema,
      toolName: "return_daily_tasks",
      toolDescription: "Return the choices for today's practice task.",
      temperature: 0.7,
      maxTokens: 1500,
    });
    if (!result.ok) return null;
    const options = cleanOptions(result.data.choices, kind, form, Boolean(adjust));
    return options.length ? options : null;
  } catch (error) {
    console.warn("[daily-task] AI failed:", error instanceof Error ? error.message : error);
    return null;
  }
}
