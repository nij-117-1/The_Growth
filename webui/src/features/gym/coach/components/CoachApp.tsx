"use client";
// Adopted design (design-lab, 2026-12-31). Differs on purpose: the library is a column beside the working
// panel on desktop (stacked on a phone), each concept shows its level as three rungs, the lesson is shown
// before any practice starts, and a smart test hides concept names until the end.
/** Maths Coach: pick or make a concept, learn it, train it, test it, or take a smart mixed test. */
import { useState } from "react";
import { deleteConceptAction, saveCoachRoundAction } from "../actions";
import { BUILTIN_CONCEPTS } from "../lib/builtin";
import type { Concept } from "../lib/concept";
import { smartTestPlan, type CoachProgress } from "../lib/progress";
import { roundResults, startRound, type Mode, type Round } from "../lib/round";
import { LessonPanel } from "./LessonPanel";
import { LibraryPanel } from "./LibraryPanel";
import { RoundPanel } from "./RoundPanel";
import { SummaryPanel, type SaveState } from "./SummaryPanel";
import { TeachPanel } from "./TeachPanel";

export interface Initial {
  concepts: Concept[];
  progress: CoachProgress;
}

/** `concept` is null for the smart test, which mixes several concepts. */
type View =
  | { name: "library" }
  | { name: "teach" }
  | { name: "lesson"; concept: Concept }
  | { name: "round"; round: Round; concept: Concept | null }
  | { name: "summary"; round: Round; concept: Concept | null; before: CoachProgress; save: SaveState };

const random = () => crypto.getRandomValues(new Uint32Array(1))[0];

export function CoachApp({ initial }: { initial: Initial }) {
  const [saved, setSaved] = useState<Concept[]>(initial.concepts);
  const [progress, setProgress] = useState<CoachProgress>(initial.progress);
  const [view, setView] = useState<View>({ name: "library" });
  const [notice, setNotice] = useState<string | null>(null);
  const library = [...BUILTIN_CONCEPTS, ...saved];

  const levelOf = (c: Concept) => progress[c.id]?.level ?? 1;

  const start = (mode: Mode, concept: Concept | null) => {
    const picks = concept
      ? Array.from({ length: mode === "train" ? 5 : mode === "test" ? 5 : 10 }, () => ({ concept, level: levelOf(concept) }))
      : smartTestPlan(library.map((c) => c.id), progress, 10).map((id) => {
          const c = library.find((x) => x.id === id)!;
          return { concept: c, level: levelOf(c) };
        });
    const round = startRound(crypto.randomUUID(), mode, picks, random());
    if (round) {
      setNotice(null);
      setView({ name: "round", round, concept });
    }
  };

  const finish = async (round: Round, concept: Concept | null) => {
    setView({ name: "summary", round, concept, before: progress, save: "saving" });
    const result = await saveCoachRoundAction({ id: round.id, mode: round.mode, results: roundResults(round) }).catch(() => ({
      ok: false as const,
      error: "",
    }));
    if (result.ok) {
      setProgress(result.data.progress);
      setSaved(result.data.concepts);
    }
    setView((current) =>
      current.name === "summary" && current.round.id === round.id ? { ...current, save: result.ok ? "saved" : "failed" } : current,
    );
  };

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
      <LibraryPanel
        library={library}
        progress={progress}
        activeId={view.name === "lesson" ? view.concept.id : null}
        onOpen={(concept) => setView({ name: "lesson", concept })}
        onSmart={() => start("smart", null)}
        onTeach={() => setView({ name: "teach" })}
        onDelete={async (concept) => {
          const result = await deleteConceptAction(concept.id).catch(() => ({ ok: false as const, error: "Could not delete. Try again." }));
          if (result.ok) {
            setSaved(result.data.concepts);
            setProgress(result.data.progress);
            setNotice(`Deleted "${concept.title}".`);
            if (view.name === "lesson" && view.concept.id === concept.id) setView({ name: "library" });
          } else {
            setNotice(result.error);
          }
        }}
      />

      <main className="min-w-0 space-y-4" aria-live="polite">
        <header>
          <p className="text-sm text-muted-foreground">
            <a href="/think" className="rounded underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring">
              ← Think
            </a>
          </p>
          <h1 className="text-2xl font-bold tracking-tight">Maths Coach</h1>
        </header>
        {notice && (
          <p role="status" className="rounded-md border border-border bg-card p-3 text-sm">
            {notice}
          </p>
        )}

        {view.name === "library" && (
          <div className="rounded-lg border border-border bg-card p-6">
            <h2 className="text-lg font-semibold">Pick a concept on the left</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Read the lesson, then train it with hints, or test yourself without them. The smart test mixes the concepts that need the most work, and
              hides their names until the end.
            </p>
          </div>
        )}

        {view.name === "teach" && (
          <TeachPanel
            onCancel={() => setView({ name: "library" })}
            onSaved={(concept, data) => {
              setSaved(data.concepts);
              setProgress(data.progress);
              setNotice(`Saved "${concept.title}" to your library.`);
              setView({ name: "lesson", concept });
            }}
          />
        )}

        {view.name === "lesson" && (
          <LessonPanel
            concept={view.concept}
            level={levelOf(view.concept)}
            onTrain={() => start("train", view.concept)}
            onTest={() => start("test", view.concept)}
          />
        )}

        {view.name === "round" && (
          <RoundPanel
            round={view.round}
            concept={view.concept}
            onFinish={(round) => void finish(round, view.concept)}
            onStop={() => {
              setNotice("Stopped. Nothing from that round was saved.");
              setView({ name: "library" });
            }}
          />
        )}

        {view.name === "summary" && (
          <SummaryPanel
            round={view.round}
            concept={view.concept}
            before={view.before}
            after={progress}
            library={library}
            save={view.save}
            onRetry={() => void finish(view.round, view.concept)}
            onAgain={() => start(view.round.mode, view.concept)}
            onLibrary={() => setView({ name: "library" })}
          />
        )}
      </main>
    </div>
  );
}
