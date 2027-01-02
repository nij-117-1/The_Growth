/**
 * One skill on Dashboard v2: its level and last work, and its subskills. Reads the v3.2 layout.
 * Server component. The skill must belong to the signed-in person, or the page is not found.
 */
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { readActivity } from "@/features/activity-log/lib/store";
import { score } from "@/features/activity-log/lib/xp";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { skillEntries } from "@/features/skill-workspace/lib/progress";
import { skillStatus } from "@/features/skill-workspace/lib/skill-status";
import { dateKey } from "@/features/tools/tasks/lib/dates";
import { readSkill } from "@/features/user-data/lib/skill-store";
import { KIND_HELP, KIND_LABEL } from "../lib/labels";
import { SubskillManager } from "./SubskillManager";

const CARD = "rounded-2xl border border-border bg-card p-4 sm:p-5";
const LINK =
  "inline-flex min-h-11 items-center rounded-md font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring";

export async function SkillPageV2({ skillId }: { skillId: string }) {
  const { username } = await validateIdentity();
  // An id that is not a safe name, or not one of this person's skills, is simply not found.
  const skill = await readSkill(username, skillId).catch(() => null);
  if (!skill) notFound();

  const log = await readActivity(username).catch((error) => {
    console.error("[dashboard-v2] Could not read the activity log:", error);
    return null;
  });
  // Null legacyId: older entries belong to the first skill of the old layout, not to this one.
  const mine = log ? skillEntries(log, skill.id, null) : null;
  const points = mine ? score(mine) : null;
  const status = mine ? skillStatus(mine, dateKey(new Date())) : null;
  const subskills = skill.subskills.map(({ id, name, archived }) => ({ id, name, archived }));

  return (
    <div className="mx-auto w-full max-w-4xl space-y-4">
      <Link href="/dashboardv2" className={`${LINK} gap-1`}>
        <ArrowLeft className="size-4" aria-hidden="true" />
        Dashboard
      </Link>

      <header className="space-y-1">
        <h1 className="break-words text-2xl font-bold">{skill.name}</h1>
        <p className="text-sm text-muted-foreground">
          {KIND_LABEL[skill.kind]}. {KIND_HELP[skill.kind]}
        </p>
      </header>

      <section aria-labelledby="skill-level" className={`${CARD} space-y-3`}>
        <h2 id="skill-level" className="text-sm text-muted-foreground">Level</h2>
        {points === null ? (
          <p role="alert" className="text-sm text-destructive">The level could not be loaded. Nothing was changed.</p>
        ) : (
          <>
            <p className="text-3xl font-bold tabular-nums">Level {points.level}</p>
            <Progress value={(points.into / points.needed) * 100} aria-label={`Progress to level ${points.level + 1}`} />
            <p className="text-sm text-muted-foreground tabular-nums">
              {points.into} of {points.needed} XP to level {points.level + 1} · {status?.week ?? 0} this week ·{" "}
              {status?.lastDay ? `last work ${status.lastDay}` : "no work yet"}
            </p>
          </>
        )}
      </section>

      <section aria-labelledby="skill-subskills" className={`${CARD} space-y-4`}>
        <div>
          <h2 id="skill-subskills" className="text-lg font-semibold">Subskills</h2>
          <p className="text-sm text-muted-foreground">
            The parts of this skill. Each one keeps its own stage later. Archived subskills keep their work.
          </p>
        </div>
        <SubskillManager skillId={skill.id} subskills={subskills} />
      </section>

      <section aria-labelledby="skill-practice" className={`${CARD} space-y-3`}>
        <div>
          <h2 id="skill-practice" className="text-lg font-semibold">Practise with MCQs</h2>
          <p className="text-sm text-muted-foreground">
            Each link opens a new session for that skill or subskill. Its topic starts as the subskill. Other apps move to this layout one at a time.
          </p>
        </div>
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <li>
            <Link href={`/test-yourself/mcq?skill=${skill.id}&new=1`} className="flex min-h-11 items-center rounded-lg border border-border p-3 font-medium text-primary hover:border-primary/40">
              Whole skill
            </Link>
          </li>
          {subskills
            .filter((item) => !item.archived)
            .map((item) => (
              <li key={item.id}>
                <Link
                  href={`/test-yourself/mcq?skill=${skill.id}&sub=${item.id}&new=1`}
                  className="flex min-h-11 items-center rounded-lg border border-border p-3 font-medium text-primary hover:border-primary/40"
                >
                  {item.name}
                </Link>
              </li>
            ))}
        </ul>
      </section>
    </div>
  );
}
