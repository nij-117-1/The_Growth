"use client";
/** The library column: every concept with its three rungs, the smart test and "make a lesson". */
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { accuracy, medianMs, type CoachProgress } from "../lib/progress";
import type { Concept } from "../lib/concept";
import { BUILTIN_CONCEPTS } from "../lib/builtin";

const isBuiltin = (c: Concept) => BUILTIN_CONCEPTS.some((b) => b.id === c.id);

/** Three rungs: filled up to the current level. Screen readers get the words. */
export function Rungs({ level }: { level: number }) {
  return (
    <span className="inline-flex items-center gap-1" aria-label={`Level ${level} of 3`}>
      {[1, 2, 3].map((n) => (
        <span key={n} aria-hidden="true" className={`h-2 w-6 rounded-full ${n <= level ? "bg-primary" : "bg-muted"}`} />
      ))}
    </span>
  );
}

export function LibraryPanel({
  library,
  progress,
  activeId,
  onOpen,
  onSmart,
  onTeach,
  onDelete,
}: {
  library: Concept[];
  progress: CoachProgress;
  activeId: string | null;
  onOpen: (concept: Concept) => void;
  onSmart: () => void;
  onTeach: () => void;
  onDelete: (concept: Concept) => Promise<void>;
}) {
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <aside aria-label="Concept library" className="space-y-4 rounded-lg border border-border bg-card p-4 lg:sticky lg:top-4 lg:self-start">
      <div className="space-y-2">
        <Button className="min-h-11 w-full" onClick={onSmart}>
          Smart test (10 questions)
        </Button>
        <p className="text-xs text-muted-foreground">Mixes the concepts that need the most work. Names are hidden until the end.</p>
        <Button variant="outline" className="min-h-11 w-full" onClick={onTeach}>
          Ask the coach for a new concept
        </Button>
      </div>

      <ul className="space-y-2">
        {library.map((concept) => {
          const p = progress[concept.id];
          const rate = accuracy(p);
          const typical = medianMs(p?.times ?? []);
          const active = concept.id === activeId;
          const confirming = confirmId === concept.id;
          return (
            <li key={concept.id} className={`rounded-md border p-3 ${active ? "border-primary" : "border-border"}`}>
              <button
                type="button"
                onClick={() => onOpen(concept)}
                className="block w-full min-h-11 rounded text-left focus-visible:ring-2 focus-visible:ring-ring"
                aria-current={active ? "true" : undefined}
              >
                <span className="block font-medium">{concept.title}</span>
                <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                  <Rungs level={p?.level ?? 1} />
                  <span>{p && p.answered ? `${p.right} of ${p.answered} right` : "Not tried yet"}</span>
                  {typical !== null && <span>usually {(typical / 1000).toFixed(1)} s</span>}
                  {isBuiltin(concept) ? <span>Built in</span> : <span>Saved by you · AI-made</span>}
                  {rate !== null && rate < 0.6 && p && p.answered >= 3 && <span>needs work</span>}
                </span>
              </button>
              {!isBuiltin(concept) && (
                <div className="mt-2">
                  {confirming ? (
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <span>Delete "{concept.title}" and its progress?</span>
                      <Button
                        variant="destructive"
                        size="sm"
                        disabled={busy}
                        onClick={async () => {
                          setBusy(true);
                          await onDelete(concept);
                          setBusy(false);
                          setConfirmId(null);
                        }}
                      >
                        Yes, delete
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => setConfirmId(null)}>
                        Keep it
                      </Button>
                    </div>
                  ) : (
                    <Button variant="ghost" size="sm" className="min-h-11 md:min-h-8" onClick={() => setConfirmId(concept.id)}>
                      Delete
                    </Button>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
