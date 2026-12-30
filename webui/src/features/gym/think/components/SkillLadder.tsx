/** Level and latest answers as shapes. Decoration only: the text beside it says the same. */
import { MAX_LEVEL, type SkillProgress } from "../lib/progress";

const SHOWN = 10;

export function SkillLadder({ progress }: { progress: SkillProgress }) {
  const level = progress.answered ? progress.level : 0;
  return (
    <span aria-hidden="true" className="flex items-end justify-between gap-3">
      <span className="flex items-end gap-1">
        {Array.from({ length: MAX_LEVEL }, (_, i) => (
          <span key={i} className={`w-4 rounded-sm ${i < level ? "bg-primary" : "bg-muted"}`} style={{ height: `${8 + i * 4}px` }} />
        ))}
      </span>
      <span className="flex items-center gap-0.5">
        {progress.recent.slice(-SHOWN).map((right, i) => (
          <span key={i} className={`size-2 rounded-full border ${right ? "border-primary bg-primary" : "border-muted-foreground"}`} />
        ))}
      </span>
    </span>
  );
}
