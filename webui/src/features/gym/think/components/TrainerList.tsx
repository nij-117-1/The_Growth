/** The trainers on the Think page: Daily Mix first, then one card per skill with its progress. */
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DRILLS, type DrillId } from "../lib/drills";
import { describeSkill, type Progress } from "../lib/progress";
import type { Skill } from "../lib/types";

export function TrainerList({ progress }: { progress: Progress }) {
  const { daily, ...rest } = DRILLS;
  return (
    <section className="space-y-3">
      <div className="flex flex-col gap-3 rounded-xl border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold">{daily.title}</h2>
          <p className="text-sm text-muted-foreground">{daily.blurb} About 5 minutes.</p>
        </div>
        <Button asChild className="h-11">
          <Link href={daily.href}>Start today&apos;s mix</Link>
        </Button>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {(Object.keys(rest) as Exclude<DrillId, "daily">[]).map((id) => {
          const drill = DRILLS[id];
          const skill: Skill = drill.skills[0] as Skill;
          return (
            <li key={id} className="min-w-0">
              <Link href={drill.href} className="flex h-full flex-col gap-2 rounded-xl border bg-card p-4 outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none">
                <span className="flex items-center justify-between gap-2 font-semibold">
                  {drill.title}
                  <ArrowRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                </span>
                <span className="text-sm text-muted-foreground">{drill.blurb}</span>
                <span className="mt-auto text-xs text-muted-foreground">{describeSkill(progress[skill])}</span>
              </Link>
            </li>
          );
        })}
      </ul>
      <p className="text-xs text-muted-foreground">
        These train specific skills. They do not measure or raise IQ. Your results are saved to your account and are shared across these four skills, not kept per master subject, because the trainers are the same for everyone.
      </p>
    </section>
  );
}
