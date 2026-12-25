/** Pure rules for saved check-ins. No I/O. */
import { checkInSchema, type CheckIn } from "../types";

export const MAX_CHECK_INS = 500;

/** Keeps well-formed check-ins, newest first, capped. */
export function normalizeCheckIns(value: unknown): CheckIn[] {
  if (!Array.isArray(value)) return [];
  const list: CheckIn[] = [];
  for (const item of value) {
    const parsed = checkInSchema.safeParse(item);
    if (parsed.success && typeof item.id === "string" && typeof item.createdAt === "string") {
      list.push({ ...parsed.data, id: item.id, createdAt: item.createdAt });
    }
  }
  return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, MAX_CHECK_INS);
}
