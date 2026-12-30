/**
 * The coach grades as small chips, oldest first. Shown in the meeting header so progress is visible
 * without opening the progress panel. Each chip reads out its date and status for screen readers.
 */
import type { ProgressEntry } from "../../types";

interface GradeTrailProps {
  entries: ProgressEntry[];
  className?: string;
}

export function GradeTrail({ entries, className }: GradeTrailProps) {
  if (entries.length === 0) return null;
  return (
    <ol aria-label="Coach grades, oldest first" className={`flex flex-wrap gap-1.5 ${className ?? ""}`}>
      {entries.map((entry, index) => {
        const date = new Date(entry.at).toLocaleDateString();
        return (
          <li
            key={`${entry.at}-${index}`}
            title={`${date}: grade ${entry.grade}, ${entry.status}`}
            className="flex h-7 w-7 items-center justify-center rounded-full border border-border text-xs font-bold"
          >
            {entry.grade}
            <span className="sr-only">{`, ${date}: ${entry.status}`}</span>
          </li>
        );
      })}
    </ol>
  );
}
