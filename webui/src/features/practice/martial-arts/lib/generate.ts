/**
 * Server-only AI session planner. The model sees the unlocked techniques, their progress, recent
 * practice-log sessions of this subject, the pain answer and the minutes. Its answer is cleaned by
 * the same rules as the fixed plan, which is used when the AI fails. Never throws.
 */
import "server-only";
import { z } from "zod";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
// The learning runner adds the master subject, so injuries and limits in the profile reach the model.
import { runStructured } from "@/features/learning/lib/structured";
import { newSeed } from "@/lib/seed";
import type { PracticeSession } from "../../practice-log/types";
import { LIMITS, type SessionPlan, type TechniqueView } from "../types";
import { allowedTechniques, buildBasicPlan, sanitizeAiPlan, type PlanContent, type PlanRequest } from "./plan";

const INSTRUCTIONS = `You are the only coach of a learner who trains boxing completely alone, at home. Plan one solo session.

Never include partner work or sparring. Do not tell the learner to get a coach, with one exception: you may say that sparring, contact and self-defence must be learned in person with a qualified instructor. Give checks the learner can do alone: a mirror, slow motion, or their own video. You cannot see the learner: never claim or imply that you watched, checked or certified their form. Never diagnose pain or give treatment advice.

Rules:
- Use only technique ids from the allowed list, each at most once, in a sensible teaching order.
- Build on what the progress and recent sessions show, including the learner's own notes and plan for next time.
- If pain is mild: fewer rounds, slow movements, no power, and nothing that loads the painful area.
- rounds ${LIMITS.rounds.min} to ${LIMITS.rounds.max}, workSec ${LIMITS.workSec.min} to ${LIMITS.workSec.max}, restSec ${LIMITS.restSec.min} to ${LIMITS.restSec.max}. Rounds with rests, plus warm-up and cool-down, must fit in the available minutes.
- intro: 1 to 3 plain sentences on what today is for. warmup and cooldown: short solo steps. instructions: 2 to 5 short steps per block. selfCheck: one thing the learner can verify alone.`;

const schema = z.object({
  planReasoning: z.string(),
  intro: z.string(),
  warmup: z.array(z.string()),
  blocks: z.array(
    z.object({
      techniqueId: z.string(),
      rounds: z.number(),
      workSec: z.number(),
      restSec: z.number(),
      instructions: z.array(z.string()),
      selfCheck: z.string(),
    }),
  ),
  cooldown: z.array(z.string()),
});

function describeTechnique(t: TechniqueView): string {
  return [
    `- ${t.id} | ${t.name} (${t.kind}, stage ${t.stage}) | ${t.status}, drilled ${t.progress.timesDrilled} times, last ${t.progress.lastDrilledOn ?? "never"}`,
    `  cues: ${t.cues.join("; ")}`,
    `  mistakes: ${t.mistakes.join("; ")}`,
    `  drill: ${t.drill}`,
    `  self-check: ${t.passTest}`,
  ].join("\n");
}

function describeRecent(sessions: readonly PracticeSession[]): string {
  return sessions
    .slice(0, 6)
    .map((s) => `${s.date} | focus: ${s.focus || "none"} | effort ${s.effort}/10 | notes: ${s.notes || "none"} | next: ${s.next || "none"}`)
    .join("\n");
}

export async function generatePlan(
  request: PlanRequest,
  recent: readonly PracticeSession[],
): Promise<(PlanContent & { source: SessionPlan["source"] }) | null> {
  const basic = buildBasicPlan(request);
  if (!basic) return null;
  const fallback = { ...basic, source: "basic" as const };
  const { views, pain, painWhere, minutes } = request;
  try {
    const { client, modelName } = await getLlmForCurrentUser();
    const result = await runStructured({
      client,
      modelName,
      instructions: INSTRUCTIONS,
      sections: [
        { label: "Variation seed (use it to vary the session on every run)", value: newSeed("solo-boxing") },
        { label: "Minutes available", value: String(minutes) },
        { label: "Pain today", value: pain === "none" ? "none" : `${pain}: ${painWhere || "place not given"}` },
        { label: "Allowed techniques and progress", value: allowedTechniques(views, pain, painWhere).map(describeTechnique).join("\n") },
        { label: "Recent practice sessions, newest first", value: describeRecent(recent) },
      ],
      schema,
      toolName: "return_solo_session",
      toolDescription: "Return one solo boxing session: intro, warm-up, technique blocks and cool-down.",
      orderRule: { reasoning: ["planReasoning"], numeric: ["rounds", "workSec", "restSec"] },
      temperature: 0.6,
      maxTokens: 2500,
    });
    if (!result.ok) return fallback;
    const clean = sanitizeAiPlan(result.data, request);
    return clean ? { ...clean, source: "ai" } : fallback;
  } catch (error) {
    console.warn("[martial-arts] AI plan failed:", error instanceof Error ? error.message : error);
    return fallback;
  }
}
