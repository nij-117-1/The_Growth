/** Three rungs, filled up to the level. Decoration: always shown next to the level in words. */
import { MATHS_LEVELS } from "../lib/topics";

export function LevelBar({ level }: { level: number }) {
  return (
    <span aria-hidden="true" className="flex shrink-0 items-end gap-1">
      {Array.from({ length: MATHS_LEVELS }, (_, i) => (
        <span key={i} className={`w-2.5 rounded-sm ${i < level ? "bg-primary" : "bg-muted-foreground/25"}`} style={{ height: `${0.6 + i * 0.35}rem` }} />
      ))}
    </span>
  );
}
