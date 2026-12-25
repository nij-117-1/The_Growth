"use client";

/** Pick a situation to practise, with saved feedback beside it. */
import { useState } from "react";
import Link from "next/link";
import { ChevronRight, PenLine } from "lucide-react";
import { Chip } from "@/features/gym/feel/components/Chip";
import { PACK_IDS, PACKS, type PackId } from "../../types";
import { SCENARIOS, TEAM_SCENARIOS, type Scenario } from "../scenarios";
import type { ActivePathInfo, SavedFeedback } from "../types";
import { Practice } from "./Practice";
import { SavedList } from "./SavedList";

interface SituationsProps {
  path: ActivePathInfo | null;
  initialSaved: SavedFeedback[];
  savedFailed: boolean;
}

const CARD =
  "flex h-full w-full items-center justify-between gap-3 rounded-xl border bg-card p-4 text-left outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-3 focus-visible:ring-ring";

export function Situations({ path, initialSaved, savedFailed }: SituationsProps) {
  const [pack, setPack] = useState<PackId>(path?.pack ?? "general");
  const [chosen, setChosen] = useState<{ scenario: Scenario | null } | null>(null);
  const [saved, setSaved] = useState(initialSaved);

  if (chosen) {
    return (
      <Practice
        pack={pack}
        scenario={chosen.scenario}
        field={path?.pack === pack ? path.field : ""}
        onBack={() => setChosen(null)}
        onSaved={(item) => setSaved((list) => [item, ...list])}
      />
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-5">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">Real situations</h1>
        <p className="text-sm text-muted-foreground">
          Practise the moments that count before they happen. Pick one, talk it through, and get short AI feedback.
        </p>
      </header>

      {path ? (
        <p className="text-sm break-words">Your path: <span className="font-medium">{path.goal}</span></p>
      ) : (
        <p className="text-sm">
          No path yet. Choose your kind of field below, or{" "}
          <Link href="/path/map" className="inline-flex min-h-11 items-center font-medium underline underline-offset-4">make your path</Link>.
        </p>
      )}

      <fieldset>
        <legend className="mb-2 font-medium">Kind of field</legend>
        <div className="flex flex-wrap gap-2">
          {PACK_IDS.map((id) => (
            <Chip key={id} name="pack" label={PACKS[id].name} checked={pack === id} onChange={() => setPack(id)} />
          ))}
        </div>
      </fieldset>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <section aria-labelledby="pick-heading" className="space-y-3">
          <h2 id="pick-heading" className="font-semibold">Pick a moment to practise</h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {SCENARIOS[pack].map((scenario) => (
              <li key={scenario.id}>
                <button type="button" className={CARD} onClick={() => setChosen({ scenario })}>
                  <span>
                    <span className="block font-medium">{scenario.title}</span>
                    <span className="block text-sm text-muted-foreground">{scenario.goal}</span>
                  </span>
                  <ChevronRight className="size-4 shrink-0" aria-hidden="true" />
                </button>
              </li>
            ))}
            <li className="sm:col-span-2">
              <button type="button" className={`${CARD} border-dashed`} onClick={() => setChosen({ scenario: null })}>
                <span>
                  <span className="block font-medium">Describe your own situation</span>
                  <span className="block text-sm text-muted-foreground">Any field, any conversation you are preparing for.</span>
                </span>
                <PenLine className="size-4 shrink-0" aria-hidden="true" />
              </button>
            </li>
          </ul>
          <h2 className="pt-2 font-semibold">Teams and leading</h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {TEAM_SCENARIOS.map((scenario) => (
              <li key={scenario.id}>
                <button type="button" className={CARD} onClick={() => setChosen({ scenario })}>
                  <span>
                    <span className="block font-medium">{scenario.title}</span>
                    <span className="block text-sm text-muted-foreground">{scenario.goal}</span>
                  </span>
                  <ChevronRight className="size-4 shrink-0" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted-foreground">
            All people here are invented. {PACKS[pack].safety}
            {pack === "medicine" && " Never type real patient details."}
          </p>
        </section>

        {savedFailed ? (
          <p role="alert" className="rounded-xl border bg-card p-4 text-sm">
            Your saved feedback could not be loaded. You can still practise. Reload the page to try again.
          </p>
        ) : (
          <SavedList items={saved} onDeleted={(id) => setSaved((list) => list.filter((item) => item.id !== id))} />
        )}
      </div>
    </div>
  );
}
