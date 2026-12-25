"use client";
// src/features/gym/journey/components/TodayPick.tsx
/** One exercise, one obvious button. "Show another" walks down the ranked list. */
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Clock, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { APP_INFO } from "../../catalog";
import type { Exercise } from "../../types";

export type PickView = Pick<Exercise, "id" | "app" | "title" | "blurb" | "minutes"> & { href: string };

export function TodayPick({ picks, doneToday }: { picks: PickView[]; doneToday: boolean }) {
  const [index, setIndex] = useState(0);
  const pick = picks[index % picks.length];

  if (!pick) {
    return (
      <section className="rounded-2xl border bg-card p-5 sm:p-8">
        <h2 className="text-lg font-semibold">No exercises yet</h2>
        <p className="text-sm text-muted-foreground">They are still being added. Look at the four areas below.</p>
      </section>
    );
  }

  return (
    <section aria-labelledby="gym-today" className="flex flex-col gap-4 rounded-2xl border border-primary/30 bg-primary/5 p-5 sm:p-8">
      <p className="text-sm font-medium text-muted-foreground">
        {doneToday ? "You practised today. Here is one more, only if you want it." : "Do this one thing today:"}
      </p>
      <div aria-live="polite" className="space-y-2">
        <h2 id="gym-today" className="text-2xl font-bold tracking-tight break-words">{pick.title}</h2>
        <p className="break-words">{pick.blurb}</p>
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <Clock className="size-4" aria-hidden="true" />
          About {pick.minutes} minutes · {APP_INFO[pick.app].title}
        </p>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button asChild variant="outline" className="h-12 px-8 text-base sm:h-11">
          <Link href={pick.href}>
            Start
            <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
        {picks.length > 1 && (
          <Button variant="ghost" className="h-11" onClick={() => setIndex((value) => (value + 1) % picks.length)}>
            <RefreshCw aria-hidden="true" />
            Show another
          </Button>
        )}
      </div>
    </section>
  );
}
