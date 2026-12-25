/** Facts about the reviewed week, to answer the three questions from. */
import Link from "next/link";
import type { WeekRecap } from "../lib/recap";

const LINK = "flex min-h-11 items-center font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring sm:min-h-0";

function Finished({ title, href, items, none }: { title: string; href: string; items: string[] | null; none: string }) {
  return (
    <div>
      <Link href={href} className={LINK}>
        {title}
      </Link>
      {items === null ? (
        <p className="text-muted-foreground">Could not load</p>
      ) : items.length === 0 ? (
        <p className="text-muted-foreground">{none}</p>
      ) : (
        <ul className="list-disc pl-5">
          {items.map((item, index) => (
            <li key={index} className="break-words">
              {item}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function WeekRecapPanel({ recap }: { recap: WeekRecap }) {
  const { path, gymDays, milestones, goals } = recap;
  return (
    <section aria-labelledby="week-recap" className="space-y-3 rounded-xl border border-border bg-card p-4 text-sm">
      <h2 id="week-recap" className="text-lg font-semibold">
        What happened this week
      </h2>
      {(path === null || path.active || path.sessions > 0) && (
        <div>
          <Link href="/path" className={LINK}>
            My Path
          </Link>
          {path === null ? (
            <p className="text-muted-foreground">Could not load</p>
          ) : (
            <p className="break-words">
              Sessions finished this week: {path.sessions}
              {path.sessions > 0 ? ` (on ${path.days} ${path.days === 1 ? "day" : "days"})` : ""}.
              {path.active ? ` Checkpoints ticked so far: ${path.active.done} of ${path.active.total} for “${path.active.goal}”.` : ""}
            </p>
          )}
        </div>
      )}
      <div>
        <Link href="/gym" className={LINK}>
          Mind Gym
        </Link>
        <p className={gymDays ? undefined : "text-muted-foreground"}>
          {gymDays === null ? "Could not load" : `Days practised: ${gymDays} of 7`}
        </p>
      </div>
      <Finished title="Milestones achieved" href="/learning/milestones" items={milestones} none="None this week." />
      <Finished title="Goals and promises completed" href="/tasks/promise-land" items={goals} none="None this week." />
    </section>
  );
}
