/** Finished Find sets: what is stored, and the tally that says what to look for next. Pure. */
import { z } from "zod";
import { inMasterSubjectScope, type MasterSubjectScope } from "@/features/master-subject/lib/scope";
import { DRILL_KINDS, type DrillKind } from "./drill";

export const MAX_SETS = 50;

const count = z.number().int().min(0).max(20);
const score = z.object({ right: count, total: count }).refine((value) => value.right <= value.total);

export const StegoSetSchema = z.object({
  id: z.string().min(1).max(64),
  at: z.string().max(40),
  kinds: z.object({ "zero-width": score, whitespace: score, clean: score }),
});
export type StegoSet = z.infer<typeof StegoSetSchema>;
export type StoredSet = StegoSet & { masterSubjectId?: string | null };

export const inSetScope = (set: StoredSet, scope: MasterSubjectScope): boolean =>
  scope.activeId === null ? !set.masterSubjectId : inMasterSubjectScope(set, scope);

/** Puts a set first, once. Other subjects' sets are never touched and do not count towards the cap. */
export function addSet(all: readonly StoredSet[], set: StoredSet, inScope: (item: StoredSet) => boolean): StoredSet[] {
  if (all.some((item) => item.id === set.id && inScope(item))) return [...all];
  let kept = 0;
  return [set, ...all].filter((item) => !inScope(item) || ++kept <= MAX_SETS);
}

export function scoreSet(results: readonly { kind: DrillKind; right: boolean }[]): StegoSet["kinds"] {
  const kinds: StegoSet["kinds"] = {
    "zero-width": { right: 0, total: 0 },
    whitespace: { right: 0, total: 0 },
    clean: { right: 0, total: 0 },
  };
  for (const { kind, right } of results) {
    kinds[kind].total += 1;
    if (right) kinds[kind].right += 1;
  }
  return kinds;
}

export const setTotals = (set: StegoSet) =>
  DRILL_KINDS.reduce(
    (sum, kind) => ({ right: sum.right + set.kinds[kind].right, total: sum.total + set.kinds[kind].total }),
    { right: 0, total: 0 },
  );

/** Right and total per kind over all sets, and the kind missed most often. Null when nothing was missed. */
export function tallySets(sets: readonly StegoSet[]) {
  const rows = DRILL_KINDS.map((kind) =>
    sets.reduce(
      (row, set) => ({ kind, right: row.right + set.kinds[kind].right, total: row.total + set.kinds[kind].total }),
      { kind, right: 0, total: 0 },
    ),
  );
  const missed = rows.filter((row) => row.right < row.total);
  missed.sort((a, b) => a.right / a.total - b.right / b.total);
  return { rows, weakest: missed[0]?.kind ?? null };
}
