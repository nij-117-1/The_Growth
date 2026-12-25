// src/features/path/lib/paths.ts
/** Pure helpers for stored paths. */
import { PathSchema, type CareerPath, type PathDoc } from "../types";

/** Drops records that do not parse, and keeps `activeId` pointing at a real path. */
export function normalizePathDoc(stored: unknown): PathDoc {
  const raw = (stored ?? {}) as { activeId?: unknown; paths?: unknown };
  const paths = (Array.isArray(raw.paths) ? raw.paths : []).flatMap((item) => {
    const parsed = PathSchema.safeParse(item);
    return parsed.success ? [parsed.data] : [];
  });
  const activeId = paths.find((path) => path.id === raw.activeId)?.id ?? paths[0]?.id ?? null;
  return { activeId, paths };
}

export function activePath(doc: PathDoc): CareerPath | null {
  return doc.paths.find((path) => path.id === doc.activeId) ?? null;
}

export function currentStage(path: CareerPath) {
  return path.stages.find((stage) => stage.id === path.stageId) ?? path.stages[0] ?? null;
}
