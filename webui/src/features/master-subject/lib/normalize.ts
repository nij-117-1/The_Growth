// src/features/master-subject/lib/normalize.ts
/**
 * Pure rules for reading stored subjects. No server imports, so tests can run it in plain Node.
 * Records saved before kind and profile existed have neither; they read as a "knowledge" subject
 * with an empty profile. Nothing is migrated on disk.
 */
import {
  MASTER_SUBJECT_CONSTRAINTS_MAX,
  MASTER_SUBJECT_EQUIPMENT_MAX,
  MASTER_SUBJECT_GOAL_MAX,
  MASTER_SUBJECT_HOURS_MAX,
  MASTER_SUBJECT_KINDS,
  MASTER_SUBJECT_LEVELS,
  type MasterSubjectKind,
  type MasterSubjectLevel,
  type MasterSubjectProfile,
} from "../types";

export interface StoredMasterSubject {
  id: string;
  name: string;
  description: string;
  kind: MasterSubjectKind;
  profile: MasterSubjectProfile;
  createdAt: string;
  updatedAt: string;
}

export interface MasterSubjectFile {
  subjects: StoredMasterSubject[];
  activeId: string | null;
  /**
   * The subject that owns untagged (older) records. Stored, so removing that subject does not
   * hand its records to another subject. Files written before this field get the oldest subject.
   */
  legacyId: string | null;
}

export function normalizeKind(value: unknown): MasterSubjectKind {
  return MASTER_SUBJECT_KINDS.includes(value as MasterSubjectKind) ? (value as MasterSubjectKind) : "knowledge";
}

function text(value: unknown, max: number): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim().slice(0, max);
  return trimmed || undefined;
}

/** Keeps only valid, non-empty fields. Always returns a fresh object. */
export function normalizeProfile(value: unknown): MasterSubjectProfile {
  const raw = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
  const profile: MasterSubjectProfile = {};
  const goal = text(raw.goal, MASTER_SUBJECT_GOAL_MAX);
  if (goal) profile.goal = goal;
  if (MASTER_SUBJECT_LEVELS.includes(raw.level as MasterSubjectLevel)) profile.level = raw.level as MasterSubjectLevel;
  if (typeof raw.hoursPerWeek === "number" && Number.isFinite(raw.hoursPerWeek)) {
    profile.hoursPerWeek = Math.min(MASTER_SUBJECT_HOURS_MAX, Math.max(0, raw.hoursPerWeek));
  }
  const equipment = text(raw.equipment, MASTER_SUBJECT_EQUIPMENT_MAX);
  if (equipment) profile.equipment = equipment;
  const constraints = text(raw.constraints, MASTER_SUBJECT_CONSTRAINTS_MAX);
  if (constraints) profile.constraints = constraints;
  return profile;
}

/** Tolerates a missing or partly written file. Subjects are kept oldest first. */
export function normalizeFile(value: unknown): MasterSubjectFile {
  const record = (value ?? {}) as { subjects?: unknown; activeId?: unknown; legacyId?: unknown };
  const subjects: StoredMasterSubject[] = Array.isArray(record.subjects)
    ? record.subjects
        .filter(
          (s): s is Record<string, unknown> =>
            !!s && typeof s.id === "string" && typeof s.name === "string" && typeof s.createdAt === "string",
        )
        .map((s) => ({
          id: s.id as string,
          name: s.name as string,
          description: typeof s.description === "string" ? s.description : "",
          kind: normalizeKind(s.kind),
          profile: normalizeProfile(s.profile),
          createdAt: s.createdAt as string,
          updatedAt: typeof s.updatedAt === "string" ? s.updatedAt : (s.createdAt as string),
        }))
    : [];
  subjects.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const activeId = typeof record.activeId === "string" && subjects.some((s) => s.id === record.activeId) ? record.activeId : null;
  const legacyId = typeof record.legacyId === "string" && record.legacyId ? record.legacyId : (subjects[0]?.id ?? null);
  return { subjects, activeId, legacyId };
}
