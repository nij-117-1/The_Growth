// src/features/learning/one-percent/components/SectionDiff.tsx
/**
 * Shows the change between two versions of one section. On wide screens the text is inline,
 * with removed words struck through and added words highlighted. On phones the before and
 * after texts stack. Colour is never the only signal: each change has a visible or screen
 * reader label.
 */
import { changeRatio, diffWords, LARGE_CHANGE_RATIO } from "../lib/diff";

interface SectionDiffProps {
  before: string;
  after: string;
}

export function SectionDiff({ before, after }: SectionDiffProps) {
  const pieces = diffWords(before, after);
  const largeChange = changeRatio(pieces) > LARGE_CHANGE_RATIO;
  const unchanged = before.trim() === after.trim();

  if (unchanged) {
    return <p className="text-sm text-muted-foreground">No changes yet.</p>;
  }

  return (
    <div className="space-y-3 text-sm">
      {largeChange && (
        <p role="note" className="rounded-md bg-amber-500/10 p-2 text-amber-800 dark:text-amber-200">
          Most of this section changed. Read it in full before you keep it.
        </p>
      )}

      <div className="hidden whitespace-pre-wrap leading-relaxed sm:block">
        {pieces.map((piece, index) => {
          if (piece.kind === "same") return <span key={index}>{piece.text}</span>;
          if (piece.kind === "removed") {
            return (
              <del key={index} className="rounded bg-red-500/10 text-red-700 dark:text-red-300">
                <span className="sr-only">Removed: </span>
                {piece.text}
              </del>
            );
          }
          return (
            <ins key={index} className="rounded bg-emerald-500/10 text-emerald-700 no-underline dark:text-emerald-300">
              <span className="sr-only">Added: </span>
              {piece.text}
            </ins>
          );
        })}
      </div>

      <div className="space-y-2 sm:hidden">
        <div className="rounded-md border border-border p-3">
          <p className="mb-1 text-xs font-medium text-muted-foreground">Before</p>
          <p className="whitespace-pre-wrap leading-relaxed">{before}</p>
        </div>
        <div className="rounded-md border border-border p-3">
          <p className="mb-1 text-xs font-medium text-muted-foreground">After</p>
          <p className="whitespace-pre-wrap leading-relaxed">{after}</p>
        </div>
      </div>
    </div>
  );
}
