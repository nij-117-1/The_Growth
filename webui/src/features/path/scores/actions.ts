/** Server Actions for the Scoreboard. The owner comes from validateIdentity(). */
"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { recordActivity, removeActivity } from "@/features/activity-log/lib/store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { addDays, dateKey } from "@/features/tools/tasks/lib/dates";
import { readPaths, updateScores } from "../lib/store";
import type { ActionResult, Metric, Score, ScoreDoc } from "../types";
import { beats } from "./lib/stats";
import { isValidDay, parseValue, SCORE_LIMITS } from "./lib/values";

/** A message that is safe and useful to show to the person. */
class UserError extends Error {}

const id = z.string().min(1).max(64);

const metricSchema = z.object({
  pathId: id,
  id: id.optional(),
  name: z.string().trim().min(1, "Give the measure a name.").max(SCORE_LIMITS.name),
  unit: z.string().trim().max(SCORE_LIMITS.unit),
  better: z.enum(["higher", "lower"]),
  target: z.string().trim().max(SCORE_LIMITS.value),
});

const scoreSchema = z.object({
  metricId: id,
  id: id.optional(),
  value: z.string().max(SCORE_LIMITS.value),
  date: z.string().max(10),
  note: z.string().trim().max(SCORE_LIMITS.note),
});

async function run<T>(owner: string, change: (doc: ScoreDoc) => { doc: ScoreDoc; data: T }): Promise<ActionResult<T>> {
  try {
    let data!: T;
    await updateScores(owner, (current) => {
      const next = change(current);
      data = next.data;
      return next.doc;
    });
    revalidatePath("/test-yourself/scores");
    return { ok: true, data };
  } catch (error) {
    if (error instanceof UserError) return { ok: false, error: error.message };
    console.error("Scoreboard save failed", error);
    return { ok: false, error: "That could not be saved. Please try again." };
  }
}

function invalid(error: z.ZodError): { ok: false; error: string } {
  return { ok: false, error: error.issues[0]?.message ?? "Check what you typed." };
}

export async function saveMetricAction(input: z.input<typeof metricSchema>): Promise<ActionResult<string>> {
  const { username } = await validateIdentity();
  const parsed = metricSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const { pathId, id: metricId, name, unit, better, target } = parsed.data;
  const paths = await readPaths(username).catch(() => null);
  if (!paths?.paths.some((path) => path.id === pathId)) return { ok: false, error: "That path was not found. Reload the page." };

  return run(username, (doc) => {
    const old = metricId ? doc.metrics.find((m) => m.id === metricId && m.pathId === pathId) : undefined;
    if (metricId && !old) throw new UserError("That measure was not found. Reload the page.");
    const own = doc.metrics.filter((m) => m.pathId === pathId);
    if (!old && own.length >= SCORE_LIMITS.metrics) throw new UserError(`You can have up to ${SCORE_LIMITS.metrics} measures on one path.`);
    if (own.some((m) => m.id !== metricId && m.name.toLowerCase() === name.toLowerCase())) {
      throw new UserError(`You already have a measure called “${name}”.`);
    }
    // The unit is fixed once made, because saved numbers would change their meaning.
    const fixedUnit = old ? old.unit : unit;
    let targetValue: number | null = null;
    if (target) {
      const read = parseValue(target, fixedUnit);
      if (!read.ok) throw new UserError(`Target: ${read.error}`);
      targetValue = read.value;
    }
    const metric: Metric = { id: old?.id ?? randomUUID(), pathId, name, unit: fixedUnit, better, target: targetValue };
    return {
      doc: { ...doc, metrics: old ? doc.metrics.map((m) => (m.id === old.id ? metric : m)) : [...doc.metrics, metric] },
      data: metric.id,
    };
  });
}

export async function deleteMetricAction(metricId: string): Promise<ActionResult<null>> {
  const { username } = await validateIdentity();
  const parsed = id.safeParse(metricId);
  if (!parsed.success) return invalid(parsed.error);
  let removed: string[] = [];
  const result = await run(username, (doc) => {
    removed = doc.scores.filter((s) => s.metricId === parsed.data).map((s) => `score:${s.id}`);
    return { doc: {
      metrics: doc.metrics.filter((m) => m.id !== parsed.data),
      scores: doc.scores.filter((s) => s.metricId !== parsed.data),
    },
    data: null,
  }; });
  if (result.ok) await removeActivity(username, removed);
  return result;
}

export async function saveScoreAction(input: z.input<typeof scoreSchema>): Promise<ActionResult<{ newBest: boolean }>> {
  const { username } = await validateIdentity();
  const parsed = scoreSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const { metricId, id: scoreId, value, date, note } = parsed.data;
  // One day of slack for people whose time zone is ahead of the server.
  if (!isValidDay(date, dateKey(addDays(new Date(), 1)))) return { ok: false, error: "Pick a date that is today or earlier." };

  let saved: Score | undefined;
  const result = await run(username, (doc) => {
    const metric = doc.metrics.find((m) => m.id === metricId);
    if (!metric) throw new UserError("That measure was not found. Reload the page.");
    const read = parseValue(value, metric.unit);
    if (!read.ok) throw new UserError(read.error);
    const old = scoreId ? doc.scores.find((s) => s.id === scoreId && s.metricId === metricId) : undefined;
    if (scoreId && !old) throw new UserError("That result was not found. Reload the page.");
    const own = doc.scores.filter((s) => s.metricId === metricId);
    if (!old && (own.length >= SCORE_LIMITS.perMetric || doc.scores.length >= SCORE_LIMITS.total)) {
      throw new UserError("The scoreboard is full. Download your results, then delete some old ones.");
    }
    const score: Score = (saved = { id: old?.id ?? randomUUID(), pathId: metric.pathId, metricId, value: read.value, date, note });
    const newBest = !old && own.length > 0 && own.every((s) => beats(score.value, s.value, metric.better));
    return {
      doc: { ...doc, scores: old ? doc.scores.map((s) => (s.id === old.id ? score : s)) : [...doc.scores, score] },
      data: { newBest },
    };
  });
  if (result.ok && saved) {
    const path = (await readPaths(username).catch(() => null))?.paths.find((item) => item.id === saved?.pathId);
    const area = path?.pack === "sport" ? "body" : path?.pack === "medicine" ? "knowledge" : "craft";
    await recordActivity(username, [{ key: `score:${saved.id}`, day: saved.date, at: null, source: "path", area, proof: "measured", label: "Scoreboard result" }]);
  }
  return result;
}

export async function deleteScoreAction(scoreId: string): Promise<ActionResult<null>> {
  const { username } = await validateIdentity();
  const parsed = id.safeParse(scoreId);
  if (!parsed.success) return invalid(parsed.error);
  const result = await run(username, (doc) => ({ doc: { ...doc, scores: doc.scores.filter((s) => s.id !== parsed.data) }, data: null }));
  if (result.ok) await removeActivity(username, [`score:${parsed.data}`]);
  return result;
}
