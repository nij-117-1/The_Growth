/** Sounds and Script: the letters in small groups, confusable pairs, and two code-checked drills. */
"use client";

import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePersistedState } from "@/features/learning/explainer/hooks/usePersistedState";
import { useLanguagePair } from "@/features/linguistic/language-profiles/components/LanguagePairProvider";
import { ToolLanguagePair } from "@/features/linguistic/language-profiles/components/ToolLanguagePair";
import { speechLang } from "@/features/voice/lib/speech-lang";
import { loadSoundsAction } from "../actions/sounds";
import { fromChart, fromFixedSet } from "../lib/drill";
import { fixedSetsFor } from "../lib/fixed-sets";
import { learnedCount, mergeRound, nextGroup, summariseRound, type Answer, type SetProgress } from "../lib/progress";
import type { SoundChart, SoundNotes } from "../lib/prompt";
import { Chart, Pairs } from "./Chart";
import { Drill } from "./Drill";

type Loaded = { kind: "notes"; notes: SoundNotes } | { kind: "chart"; chart: SoundChart };
type View = "letters" | "pairs" | "drill";

const VIEWS: { id: View; label: string }[] = [
  { id: "letters", label: "Letters" },
  { id: "pairs", label: "Easy to confuse" },
  { id: "drill", label: "Practise" },
];

// Adopted design (design-lab, 2026-12-30). Differs on purpose: a "next group" card leads the page, each group shows
// whether it is learned and can be checked on its own, and a round ends with the letters missed and the next group, instead of a reference chart and a separate drill with no progress.
export function SoundsPage() {
  const { profile, chosen } = useLanguagePair();
  const target = profile.targetLanguage;
  const sets = chosen ? fixedSetsFor(target) : [];
  const [picked, setPicked] = useState("");
  const set = sets.find((item) => item.id === picked) ?? sets[0];
  const [view, setView] = useState<View>("letters");
  const [drillGroups, setDrillGroups] = useState<number[]>([0]);
  const [drillRun, setDrillRun] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const saved = usePersistedState<Record<string, Loaded>>({ key: "linguistic.sounds.v1", initialValue: {} });
  const savedProgress = usePersistedState<Record<string, SetProgress>>({ key: "linguistic.sounds.progress.v1", initialValue: {} });
  const key = [target, profile.nativeLanguage, profile.level ?? "A1", set?.id ?? "chart"].join("|");
  const loaded = saved.value[key];

  const soundSet = set
    ? fromFixedSet(set, loaded?.kind === "notes" ? loaded.notes : undefined)
    : loaded?.kind === "chart"
      ? fromChart(loaded.chart)
      : null;

  // Progress is kept for the fixed sets only: their group titles never change.
  const progress: SetProgress = (set && savedProgress.value[key]) || {};
  const titles = set && soundSet ? soundSet.groups.map((group) => group.title) : [];
  const learned = learnedCount(titles, progress);
  const next = set ? nextGroup(titles, progress) : null;

  function checkGroups(indexes: number[]) {
    setDrillGroups(indexes);
    setDrillRun((n) => n + 1);
    setView("drill");
  }

  function finishRound(answers: Answer[]) {
    if (!soundSet) return;
    const groupOf = (char: string) => soundSet.groups.find((group) => group.items.some((item) => item.char === char))?.title;
    const rounds = summariseRound(answers, groupOf);
    savedProgress.setValue((all) => {
      const mine: SetProgress = all[key] ?? {};
      const updated: SetProgress = { ...mine };
      for (const [title, round] of Object.entries(rounds)) updated[title] = mergeRound(mine[title], round);
      return { ...all, [key]: updated };
    });
  }

  function load(fresh: boolean) {
    setError(null);
    startTransition(async () => {
      try {
        const result = await loadSoundsAction({ setId: set?.id ?? "", fresh });
        if (result.ok) saved.setValue((all) => ({ ...all, [key]: result.data }));
        else setError(result.error);
      } catch {
        setError("Could not reach the server. Try again.");
      }
    });
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4">
      <header className="space-y-1">
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Sounds and Script</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">Learn a few letters at a time, hear them, and check yourself.</p>
      </header>
      <ToolLanguagePair />

      {chosen && (
        <>
          {sets.length > 1 && (
            <div role="group" aria-label="Script" className="flex flex-wrap gap-2">
              {sets.map((item) => (
                <Button key={item.id} type="button" className="h-11 md:h-9" variant={item.id === set?.id ? "default" : "outline"} aria-pressed={item.id === set?.id} onClick={() => setPicked(item.id)}>
                  {item.title}
                </Button>
              ))}
            </div>
          )}

          {set && soundSet && (
            <section aria-label="Your next group" className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-center">
              {next !== null ? (
                <>
                  <div className="min-w-0 flex-1 space-y-2">
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      Next · {learned} of {titles.length} groups learned
                    </p>
                    <div role="progressbar" aria-label="Groups learned" aria-valuemin={0} aria-valuemax={titles.length} aria-valuenow={learned} className="h-2 w-full overflow-hidden rounded-full bg-muted">
                      <div className="h-full rounded-full bg-primary motion-safe:transition-[width]" style={{ width: `${(learned / titles.length) * 100}%` }} />
                    </div>
                    <p className="text-lg font-semibold"><span lang={speechLang(target)} dir="auto">{titles[next]}</span></p>
                    <p className="text-sm text-muted-foreground">
                      {set.groups[next].map((item) => item.reading).join(" · ")}. Learn them on the Letters tab, then check them here.
                    </p>
                  </div>
                  <Button type="button" className="h-11 w-full sm:w-auto md:h-9" onClick={() => checkGroups([next])}>
                    Check these {set.groups[next].length} letters
                  </Button>
                </>
              ) : (
                <>
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="text-sm font-semibold">All {titles.length} groups learned.</p>
                    <p className="text-sm text-muted-foreground">Mix them all in one round to keep them fresh.</p>
                  </div>
                  <Button type="button" className="h-11 w-full sm:w-auto md:h-9" onClick={() => checkGroups(titles.map((_, i) => i))}>
                    Mixed round
                  </Button>
                </>
              )}
            </section>
          )}

          <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3 sm:flex-row sm:items-center">
            <p className="min-w-0 flex-1 text-sm text-muted-foreground">
              {loaded
                ? "Explanations and examples are AI-generated and saved. Check anything that looks odd."
                : set
                  ? "The letters and readings are built in. AI can add how to say each one, example words and tips. Your language pair, level and goal are sent to the model."
                  : `AI builds the chart for ${target} once and saves it. Your language pair, level and goal are sent to the model.`}
            </p>
            <Button type="button" className="h-11 w-full sm:w-auto md:h-9" variant={soundSet ? "outline" : "default"} disabled={isPending} onClick={() => load(Boolean(loaded))}>
              {isPending && <Loader2 className="size-4 motion-safe:animate-spin" aria-hidden />}
              {isPending ? (set ? "Writing examples and tips…" : "Building your chart…") : loaded ? "Regenerate" : set ? "Add examples and tips" : "Build my chart"}
            </Button>
            {error && <p role="alert" className="w-full text-sm text-destructive">{error}</p>}
          </div>

          {soundSet ? (
            <>
              <div role="group" aria-label="View" className="flex flex-wrap gap-2">
                {VIEWS.map((item) => (
                  <Button key={item.id} type="button" className="h-11 md:h-9" variant={view === item.id ? "secondary" : "ghost"} aria-pressed={view === item.id} onClick={() => setView(item.id)}>
                    {item.label}
                  </Button>
                ))}
              </div>
              {view === "letters" && <Chart set={soundSet} language={target} progress={progress} onCheck={set ? (index) => checkGroups([index]) : undefined} />}
              {view === "pairs" && <Pairs set={soundSet} lang={speechLang(target)} language={target} />}
              {view === "drill" && (
                <Drill
                  key={`${key}|${Boolean(loaded)}|${drillRun}`}
                  set={soundSet}
                  language={target}
                  startGroups={drillGroups}
                  nextGroup={next}
                  onFinish={set ? finishRound : undefined}
                />
              )}
            </>
          ) : (
            <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
              Your chart will appear here: for example, the letters of the alphabet in groups of five, each with its sound and a word.
            </p>
          )}
        </>
      )}
    </div>
  );
}
