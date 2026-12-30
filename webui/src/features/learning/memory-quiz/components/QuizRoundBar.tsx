// src/features/learning/memory-quiz/components/QuizRoundBar.tsx
/**
 * A thin bar showing this round's answers: knew, missed and skipped, in proportion. It is
 * decorative (aria-hidden): the counts are already announced as text above it.
 */
import type { QuizSessionCounts } from "@/features/learning/memory-questions/lib/quiz-session";

export function QuizRoundBar({ counts }: { counts: QuizSessionCounts }) {
  const total = counts.knew + counts.missed + counts.skipped;
  // Nothing answered yet: an empty track would read as finished progress, so show nothing.
  if (total === 0) return null;
  const share = (value: number) => `${(value / total) * 100}%`;

  return (
    <div aria-hidden className="flex h-2 w-full overflow-hidden rounded-full bg-muted">
      <div className="h-full bg-primary" style={{ width: share(counts.knew) }} />
      <div className="h-full bg-destructive" style={{ width: share(counts.missed) }} />
      <div className="h-full bg-muted-foreground/40" style={{ width: share(counts.skipped) }} />
    </div>
  );
}
