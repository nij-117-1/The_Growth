// src/features/practice/visual-feedback/lib/normalize.ts
/** Turns model output and stored JSON into clean entries. Pure and defensive. */
import { MASTER_SUBJECT_KINDS, MASTER_SUBJECT_LEVELS, type MasterSubjectKind, type MasterSubjectLevel } from "../../../master-subject/types"; // relative so plain-Node tests can load it
import { THUMBNAIL_MAX_CHARS, type CriterionResult, type VisualFeedbackEntry } from "../types";
import type { FeedbackModelOutput } from "./schema";
import { isSafeThumbnail } from "./image-check";
import { rubricById, type Rubric } from "./rubrics";

const TEXT_MAX = 1200;

function text(value: unknown, max = TEXT_MAX): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function textList(value: unknown, limit: number): string[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => text(item, 400)).filter(Boolean).slice(0, limit);
}

export function clampRating(value: unknown): number {
  const n = typeof value === "number" && Number.isFinite(value) ? Math.round(value) : 3;
  return Math.min(5, Math.max(1, n));
}

/** Aligns the model's criteria with the rubric: rubric order, unknown keys dropped, missing ones skipped. */
export function alignCriteria(rubric: Rubric, modelCriteria: FeedbackModelOutput["criteria"]): CriterionResult[] {
  const results: CriterionResult[] = [];
  for (const criterion of rubric.criteria) {
    const found = modelCriteria.find((item) => item.criterion.trim().toLowerCase() === criterion.key);
    if (!found) continue;
    results.push({
      key: criterion.key,
      label: criterion.label,
      observation: text(found.observation),
      rating: clampRating(found.rating),
    });
  }
  return results;
}

export function entryFromModel(args: {
  output: FeedbackModelOutput;
  rubric: Rubric;
  id: string;
  createdAt: string;
  skill: string;
  focus: string;
  level: MasterSubjectLevel;
  kind: MasterSubjectKind;
  masterSubjectId?: string;
  thumbnail?: string;
}): VisualFeedbackEntry {
  const { output, rubric } = args;
  const entry: VisualFeedbackEntry = {
    id: args.id,
    createdAt: args.createdAt,
    skill: args.skill,
    focus: args.focus,
    level: args.level,
    kind: args.kind,
    rubricId: rubric.id,
    overall: text(output.overall_observations),
    criteria: alignCriteria(rubric, output.criteria),
    strengths: textList(output.strengths, 3),
    fixes: textList(output.fixes, 2),
    drill: text(output.drill),
    cannotTell: text(output.cannot_tell),
  };
  if (args.masterSubjectId) entry.masterSubjectId = args.masterSubjectId;
  const sinceLast = text(output.since_last);
  if (sinceLast) entry.sinceLast = sinceLast;
  if (isSafeThumbnail(args.thumbnail, THUMBNAIL_MAX_CHARS)) entry.thumbnail = args.thumbnail;
  return entry;
}

/** Reads one stored record. Returns null when it is unusable. */
export function normalizeEntry(raw: unknown): VisualFeedbackEntry | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const id = text(r.id, 80);
  const createdAt = text(r.createdAt, 40);
  if (!id || Number.isNaN(Date.parse(createdAt))) return null;
  const rubric = rubricById(text(r.rubricId, 20));
  const criteria: CriterionResult[] = Array.isArray(r.criteria)
    ? r.criteria.flatMap((item): CriterionResult[] => {
        if (!item || typeof item !== "object") return [];
        const c = item as Record<string, unknown>;
        const known = rubric.criteria.find((k) => k.key === c.key);
        if (!known) return [];
        return [{ key: known.key, label: known.label, observation: text(c.observation), rating: clampRating(c.rating) }];
      })
    : [];
  const level = (MASTER_SUBJECT_LEVELS as readonly unknown[]).includes(r.level) ? (r.level as MasterSubjectLevel) : "beginner";
  const kind = (MASTER_SUBJECT_KINDS as readonly unknown[]).includes(r.kind) ? (r.kind as MasterSubjectKind) : "knowledge";
  const entry: VisualFeedbackEntry = {
    id,
    createdAt,
    skill: text(r.skill, 120),
    focus: text(r.focus, 400),
    level,
    kind,
    rubricId: rubric.id,
    overall: text(r.overall),
    criteria,
    strengths: textList(r.strengths, 3),
    fixes: textList(r.fixes, 2),
    drill: text(r.drill),
    cannotTell: text(r.cannotTell),
  };
  const subjectId = text(r.masterSubjectId, 80);
  if (subjectId) entry.masterSubjectId = subjectId;
  const sinceLast = text(r.sinceLast);
  if (sinceLast) entry.sinceLast = sinceLast;
  if (isSafeThumbnail(r.thumbnail, THUMBNAIL_MAX_CHARS)) entry.thumbnail = r.thumbnail;
  return entry;
}

export function normalizeEntries(raw: unknown): VisualFeedbackEntry[] {
  return Array.isArray(raw) ? raw.flatMap((item) => normalizeEntry(item) ?? []) : [];
}
