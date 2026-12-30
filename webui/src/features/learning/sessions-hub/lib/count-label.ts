// src/features/learning/sessions-hub/lib/count-label.ts
/** Pure: "1 level", "3 levels", "1 root skill", "5 root skills". No I/O. */
export function countLabel(count: number, singular: string, plural: string = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`;
}
