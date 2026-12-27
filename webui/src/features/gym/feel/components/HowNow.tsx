"use client";

/** The calm front door: a feeling, how strong, one two-minute action. */
import Link from "next/link";
import { useState } from "react";
import type { FamilyId } from "../lib/calm";
import { FAMILIES, INTENSITY } from "../types";
import { Chip } from "./Chip";
import { MatchedAction } from "./MatchedAction";
import { HelpNow } from "./SafetyNote";

const LINK = "inline-flex min-h-11 items-center rounded-md text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring";

export function HowNow() {
  const [family, setFamily] = useState<FamilyId | null>(null);
  const [intensity, setIntensity] = useState<number | null>(null);

  return (
    <section aria-labelledby="how-now" className="space-y-3 rounded-2xl border border-border bg-card p-4 sm:p-5">
      <h2 id="how-now" className="text-lg font-semibold">How are you right now?</h2>
      <fieldset>
        <legend className="sr-only">Feeling</legend>
        <div className="flex flex-wrap gap-2">
          {FAMILIES.map((item) => (
            <Chip key={item.id} name="now-family" label={item.label} checked={family === item.id}
              onChange={() => { setFamily(item.id); setIntensity(null); }} />
          ))}
        </div>
      </fieldset>
      {family && (
        <fieldset>
          <legend className="mb-2 text-sm font-medium">How strong is it?</legend>
          <div className="flex flex-wrap gap-2">
            {INTENSITY.map((label, index) => (
              <Chip key={label} name="now-strength" label={label} checked={intensity === index + 1} onChange={() => setIntensity(index + 1)} />
            ))}
          </div>
        </fieldset>
      )}
      {family && intensity !== null && <MatchedAction key={`${family}-${intensity}`} family={family} intensity={intensity} />}
      <div className="flex flex-wrap gap-x-4">
        <Link href="/wellbeing/feel/check-in" className={LINK}>Write it down</Link>
        <Link href="/wellbeing/feel/stress" className={LINK}>Stressed now</Link>
        <Link href="/wellbeing/feel/patterns" className={LINK}>What helps me</Link>
      </div>
      <HelpNow />
    </section>
  );
}
