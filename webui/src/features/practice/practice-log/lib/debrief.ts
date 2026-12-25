// src/features/practice/practice-log/lib/debrief.ts
/**
 * Server-only AI debrief for one practice session. The model sees the session fields and a few
 * recent weekly totals, plus the master subject background that runStructured adds (kind, goal,
 * level, equipment, constraints). It never sees other users' data. Never throws.
 */
import "server-only";
import { z } from "zod";
import { getLlmForCurrentUser } from "@/features/ai/lib/llm";
import { runStructured } from "@/features/ai/lib/structured";
import { newSeed } from "@/lib/seed";
import { PRACTICE_TYPE_LABEL, type PracticeDebrief, type PracticeInsights, type PracticeSession } from "../types";
import { isUnrated } from "./insights";

const INSTRUCTIONS = `You write a short reflection on one practice session for a learner of a physical or creative skill.

Use only the session details and weekly totals given. Do not invent what happened. If the notes are thin, say so briefly and keep the advice general.

Write:
- reflection: 2 to 3 plain sentences that connect the focus, effort, feel, and notes.
- keep: ONE thing worth keeping, as one sentence.
- adjust: ONE concrete thing to adjust next time, as one sentence, that fits the learner's level and constraints. If the learner wrote a plan for next time, build on it instead of replacing it. Keep it under 30 words, because it is shown as the next session's goal.

Rules: no medical claims, no diagnosis, no treatment advice. Never assess technique or form from text; the learner trains alone without a coach, so if form matters, suggest a self-check such as a mirror, slow motion, filming themselves, or comparing with an instructional video. Never claim their form is safe, and do not suggest partner work. If the notes mention pain, dizziness, or an injury, say to rest and see a doctor or health professional rather than training through it. If the weekly load looks sharply higher than before, suggest an easier session. Keep a calm, encouraging tone.`;

const schema = z.object({
  reflection: z.string(),
  keep: z.string(),
  adjust: z.string(),
});

function describeSession(s: PracticeSession): string {
  return [
    `Date: ${s.date}`,
    `Skill: ${s.subject}`,
    `Type: ${PRACTICE_TYPE_LABEL[s.type]}`,
    `Duration: ${s.minutes} min`,
    `Focus: ${s.focus || "not given"}`,
    `Effort (1 to 10): ${isUnrated(s) ? "not rated" : s.effort}`,
    `Feel (1 poor to 5 great): ${isUnrated(s) ? "not rated" : s.feel}`,
    `Notes: ${s.notes || "none"}`,
    `Learner's own plan for next time: ${s.next || "not given"}`,
  ].join("\n");
}

function describeWeeks(insights: PracticeInsights): string {
  return insights.weeks
    .slice(-4)
    .map((w) => `Week of ${w.weekStart}: ${w.minutes} min, ${w.sessions} sessions, average effort ${w.avgEffort ?? "n/a"}`)
    .join("\n");
}

export type DebriefOutcome = { ok: true; debrief: PracticeDebrief } | { ok: false; error: string };

export async function debriefSession(session: PracticeSession, insights: PracticeInsights): Promise<DebriefOutcome> {
  try {
    const { client, modelName } = await getLlmForCurrentUser({ tier: "light" });
    const result = await runStructured({
      client,
      modelName,
      instructions: INSTRUCTIONS,
      sections: [
        { label: "Variation seed (use it to vary the wording on every run)", value: newSeed("practice-debrief") },
        { label: "Session", value: describeSession(session) },
        { label: "Recent weeks", value: describeWeeks(insights) },
      ],
      schema,
      toolName: "return_practice_debrief",
      toolDescription: "Return a short reflection, one thing to keep, and one thing to adjust.",
      temperature: 0.5,
      maxTokens: 600,
    });
    if (!result.ok) return { ok: false, error: result.error };
    const d = result.data;
    if (!d.keep.trim() && !d.adjust.trim()) return { ok: false, error: "The AI returned an empty debrief. Try again." };
    return {
      ok: true,
      debrief: {
        reflection: d.reflection.trim().slice(0, 1200),
        keep: d.keep.trim().slice(0, 600),
        adjust: d.adjust.trim().slice(0, 600),
        generatedAt: new Date().toISOString(),
      },
    };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "The AI debrief failed." };
  }
}
