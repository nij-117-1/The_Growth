"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { INTERESTS, type Interest } from "../lib/chooser";
import { pickIdeas, reasonsFor } from "../lib/chooser-view";
import { SELECT } from "./Targets";

// One example, computed once from the same rules, so the empty state shows a real pick.
const EXAMPLE = pickIdeas(["computers"], 3, false)[0];

// Adopted design (design-lab, 2026-12-30). Differs on purpose: no submit button (the three ideas update as the answers change);
// each idea says why it is shown; "Not this one" swaps an idea for the next best; the answers sit in a side column on desktop
// and above the ideas on phones; the demand and pay links are folded away under one summary.
export function Chooser() {
  const [interests, setInterests] = useState<Interest[]>([]);
  const [hours, setHours] = useState(3);
  const [spend, setSpend] = useState(false);
  const [skipped, setSkipped] = useState<string[]>([]);

  const ideas = useMemo(() => pickIdeas(interests, hours, spend, skipped), [interests, hours, spend, skipped]);

  const summary =
    ideas.length === 0
      ? "No more ideas for these answers."
      : ideas.length < 3
        ? `${ideas.length} ideas left for these answers.`
        : "Three ideas for these answers.";

  return (
    <div className="grid gap-4 lg:grid-cols-[18rem_minmax(0,1fr)] lg:items-start">
      <section aria-labelledby="choose-answers" className="space-y-4 rounded-xl border bg-card p-4">
        <h2 id="choose-answers" className="font-semibold">Your answers</h2>
        <fieldset>
          <legend className="mb-1 text-sm font-medium">What do you like working with?</legend>
          <div className="grid grid-cols-2 gap-x-3 lg:grid-cols-1">
            {(Object.keys(INTERESTS) as Interest[]).map((key) => (
              <label key={key} className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
                <input
                  type="checkbox"
                  className="size-5 shrink-0 rounded accent-primary outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  checked={interests.includes(key)}
                  onChange={(event) => setInterests(event.target.checked ? [...interests, key] : interests.filter((item) => item !== key))}
                />
                {INTERESTS[key]}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="block space-y-1 text-sm">
          <span className="block">Hours you have each week</span>
          <select className={SELECT} value={hours} onChange={(event) => setHours(Number(event.target.value))}>
            <option value={3}>About 3</option>
            <option value={5}>5 or more</option>
          </select>
        </label>
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
          <input
            type="checkbox"
            className="size-5 rounded accent-primary outline-none focus-visible:ring-2 focus-visible:ring-ring"
            checked={spend}
            onChange={(event) => setSpend(event.target.checked)}
          />
          I can spend a little on materials
        </label>
        <Button
          type="button"
          variant="outline"
          disabled={interests.length === 0 && hours === 3 && !spend && skipped.length === 0}
          onClick={() => {
            setInterests([]);
            setHours(3);
            setSpend(false);
            setSkipped([]);
          }}
        >
          Start over
        </Button>
      </section>

      <section aria-labelledby="choose-ideas" className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="choose-ideas" className="font-semibold">Three to try</h2>
          <p role="status" className="text-sm text-muted-foreground">{summary}</p>
        </div>
        {interests.length === 0 && (
          <p className="rounded-lg border border-dashed p-3 text-sm text-muted-foreground">
            Tick what you enjoy and these change to match. For example, ticking Computers with about 3 hours puts <strong className="text-foreground">{EXAMPLE.name}</strong> first, with the trial: {EXAMPLE.trial}
          </p>
        )}
        {ideas.length > 0 && (
          <ol className="grid gap-3">
            {ideas.map((idea) => (
              <li key={idea.name}>
                <article className="space-y-2 rounded-xl border bg-card p-4">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-semibold">{idea.name}</h3>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-label={`Not this one: ${idea.name}`}
                      onClick={() => setSkipped((current) => [...current, idea.name])}
                    >
                      Not this one
                    </Button>
                  </div>
                  <p className="text-sm"><strong>One-week trial:</strong> {idea.trial}</p>
                  <ul aria-label="Why this one" className="flex flex-wrap gap-1.5">
                    {reasonsFor(idea, interests, hours, spend).map((reason) => (
                      <li key={reason} className="rounded-full border px-2 py-0.5 text-xs text-muted-foreground">{reason}</li>
                    ))}
                  </ul>
                </article>
              </li>
            ))}
          </ol>
        )}
        {skipped.length > 0 && (
          <Button type="button" variant="outline" size="sm" onClick={() => setSkipped([])}>
            Show the {skipped.length} set aside again
          </Button>
        )}
      </section>

      <details className="group rounded-xl border bg-card p-4 text-sm lg:col-span-2">
        <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring">
          Check demand and pay where you live
          <span className="font-normal text-muted-foreground group-open:hidden">Show</span>
          <span className="hidden font-normal text-muted-foreground group-open:inline">Hide</span>
        </summary>
        <div className="mt-2 space-y-2">
          <p className="text-muted-foreground">These ideas make no claim about either. These sites cover the US and UK; look for your country&apos;s official careers service.</p>
          <ul>
            {[
              ["O*NET OnLine (US)", "https://www.onetonline.org/"],
              ["Occupational Outlook Handbook (US)", "https://www.bls.gov/ooh/"],
              ["National Careers Service (UK)", "https://nationalcareers.service.gov.uk/"],
            ].map(([title, href]) => (
              <li key={href}>
                <a href={href} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center rounded underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring">{title}</a>
              </li>
            ))}
          </ul>
          <p>Then ask one person who does the work for 15 minutes of their time.</p>
          <Link href="/work/career" className="inline-flex min-h-11 items-center rounded underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring">Open the job board</Link>
        </div>
      </details>
    </div>
  );
}
