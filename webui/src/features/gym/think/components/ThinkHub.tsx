// Adopted design (design-lab, 2026-12-30). Differs on purpose: one "today" panel beside a skill board with
// level ladders, a 14 day practice strip, and the other tools as a compact three column directory, not cards.
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { APP_INFO } from "@/features/gym/catalog";
import { DRILLS, SKILL_NAMES, type DrillId } from "../lib/drills";
import { suggestSkill } from "../lib/hub";
import { describeSkill, type Progress } from "../lib/progress";
import { SKILLS, type Skill } from "../lib/types";
import { SkillLadder } from "./SkillLadder";

export interface ToolLink {
  title: string;
  blurb: string;
  href: string;
  group: string;
  minutes?: number;
}

const FOCUS = "outline-none focus-visible:ring-2 focus-visible:ring-ring";

/** Which skill each single-skill drill trains. */
const SKILL_DRILLS = (Object.keys(DRILLS) as DrillId[]).filter((id) => id !== "daily");

/** `days` is null when the practice log could not be read. */
function Today({ days, started }: { days: boolean[] | null; started: boolean }) {
  const { daily } = DRILLS;
  const done = days?.at(-1) ?? false;
  const count = days?.filter(Boolean).length ?? 0;
  return (
    <div className="flex min-w-0 flex-col gap-4 rounded-xl border-2 border-primary bg-card p-5 xl:col-span-2">
      <div className="space-y-1">
        <h2 className="text-xl font-semibold">{daily.title}</h2>
        <p className="text-sm text-muted-foreground">
          {daily.blurb} {daily.length} questions, about 5 minutes.
        </p>
      </div>
      {done && (
        <p className="flex items-center gap-2 text-sm font-medium">
          <Check className="size-4" aria-hidden="true" /> You have finished a set today.
        </p>
      )}
      {!started && (
        <div className="rounded-lg bg-muted p-3 text-sm">
          <p className="font-medium">For example</p>
          <p className="font-mono text-base">3, 6, 12, 24, ?</p>
          <p className="text-muted-foreground">You pick the answer, then read why. Here it is 48: each number doubles.</p>
        </div>
      )}
      <Button asChild className="h-11 w-full" variant={done ? "outline" : "default"}>
        <Link href={daily.href}>{done ? "Do another mix" : "Start today's mix"}</Link>
      </Button>
      {days && (
        <div className="mt-auto space-y-2">
          <div aria-hidden="true" className="flex gap-1">
            {days.map((practised, i) => (
              <span
                key={i}
                className={`h-5 min-w-0 flex-1 rounded-sm border ${practised ? "border-primary bg-primary" : "border-border bg-muted"} ${i === days.length - 1 ? "ring-2 ring-ring ring-offset-1 ring-offset-card" : ""}`}
              />
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            {count ? `You finished a set on ${count} of the last ${days.length} days.` : `Days you finish a set show here, for the last ${days.length} days.`}
          </p>
        </div>
      )}
    </div>
  );
}

function SkillBoard({ progress }: { progress: Progress }) {
  const next = suggestSkill(progress);
  return (
    <ul aria-label="Your four skills" className="grid min-w-0 gap-3 sm:grid-cols-2 xl:col-span-3">
      {SKILL_DRILLS.map((id) => {
        const drill = DRILLS[id];
        const skill: Skill = drill.skills[0] as Skill;
        return (
          <li key={id} className="min-w-0">
            <Link href={drill.href} className={`flex h-full flex-col gap-2 rounded-xl border bg-card p-4 transition-colors hover:bg-accent motion-reduce:transition-none ${FOCUS}`}>
              <span className="flex items-center justify-between gap-2 font-semibold">
                {drill.title}
                <ArrowRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              </span>
              <span className="text-sm text-muted-foreground">{drill.blurb}</span>
              <span className="mt-auto space-y-2 pt-1">
                <span className={progress[skill].answered ? "block" : "hidden sm:block"}>
                  <SkillLadder progress={progress[skill]} />
                </span>
                <span className="block text-xs text-muted-foreground">{describeSkill(progress[skill])}</span>
                {next === skill && (
                  <span className="inline-block rounded-md bg-accent px-2 py-0.5 text-xs font-medium text-accent-foreground">
                    {progress[skill].answered ? `Suggested next: your lowest level` : `Suggested next: ${SKILL_NAMES[skill].toLowerCase()} is new to you`}
                  </span>
                )}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function ThinkHub({ progress, days, tools }: { progress: Progress; days: boolean[] | null; tools: ToolLink[] }) {
  const groups = [...new Set(tools.map((tool) => tool.group))];
  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">{APP_INFO.think.title}</h1>
        <p className="text-sm text-muted-foreground">{APP_INFO.think.tagline}</p>
      </header>
      <section aria-label="Drills" className="space-y-3">
        <div className="grid gap-3 xl:grid-cols-5">
          <Today days={days} started={SKILLS.some((skill) => progress[skill].answered > 0)} />
          <SkillBoard progress={progress} />
        </div>
        <p className="text-xs text-muted-foreground">
          These train specific skills. They do not measure or raise IQ. Your results are saved to your account and are shared across these four skills, not kept per master subject, because the trainers are the same for everyone.
        </p>
      </section>
      <div className="grid items-start gap-x-6 gap-y-6 md:grid-cols-2 xl:grid-cols-3">
        {groups.map((group) => (
          <section key={group} className="min-w-0 space-y-2">
            <h2 className="text-lg font-semibold">{group}</h2>
            <ul className="divide-y divide-border overflow-hidden rounded-xl border bg-card">
              {tools.filter((tool) => tool.group === group).map((tool) => (
                <li key={tool.href}>
                  <Link href={tool.href} className={`block min-h-11 px-4 py-2.5 transition-colors hover:bg-accent focus-visible:ring-inset motion-reduce:transition-none ${FOCUS}`}>
                    <span className="block text-sm font-semibold">{tool.title}</span>
                    <span className="block text-xs text-muted-foreground">
                      {tool.blurb}
                      {tool.minutes ? ` About ${tool.minutes} min.` : ""}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
