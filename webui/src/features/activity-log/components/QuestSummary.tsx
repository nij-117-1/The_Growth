import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import type { score } from "../lib/xp";
import { AREA_LABELS, AREAS } from "../types";

export interface Quest {
  id: string;
  title: string;
  detail: string;
  href: string;
}

/** `quests` is null when today's list could not be read. */
export function QuestSummary({ result, quests }: { result: ReturnType<typeof score>; quests: Quest[] | null }) {
  const { level, into, needed, total, areas } = result;
  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <section aria-labelledby="quest-status" className="space-y-3 rounded-2xl border border-primary/30 bg-primary/5 p-4 sm:p-5">
        <h2 id="quest-status" className="text-2xl font-bold">
          Level {level}
        </h2>
        <Progress value={(into / needed) * 100} aria-label={`Progress to level ${level + 1}`} />
        <p className="text-sm text-muted-foreground">
          {into} of {needed} XP to level {level + 1}. {total} XP in total.
        </p>
        <dl className="grid grid-cols-2 gap-2 sm:grid-cols-5 lg:grid-cols-3 xl:grid-cols-5">
          {AREAS.map((area) => (
            <div key={area} className="rounded-lg border border-border bg-card p-2">
              <dt className="text-xs text-muted-foreground">{AREA_LABELS[area]}</dt>
              <dd className="font-semibold tabular-nums">{areas[area]} XP</dd>
            </div>
          ))}
        </dl>
      </section>
      <section aria-labelledby="quest-daily" className="rounded-2xl border border-border bg-card p-4 sm:p-5">
        <h2 id="quest-daily" className="mb-2 font-semibold">
          Daily quests
        </h2>
        {quests === null ? (
          <p className="text-sm text-destructive">Today&apos;s quests could not be loaded.</p>
        ) : quests.length === 0 ? (
          <p className="text-sm text-muted-foreground">No quests waiting. Rest counts too.</p>
        ) : (
          <ul className="divide-y divide-border">
            {quests.map((quest) => (
              <li key={quest.id}>
                <Link href={quest.href} className="flex min-h-14 items-center gap-3 py-2 outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring">
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{quest.title}</span>
                    <span className="block text-sm text-muted-foreground">{quest.detail}</span>
                  </span>
                  <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
