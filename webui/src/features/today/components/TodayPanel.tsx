/** "What should I do today?": the one next step with its primary button, then today's list. */
import Link from "next/link";
import { ArrowRight, Check, Circle, CircleHelp, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { NextStep, TodayItem } from "../lib/today";

const CARD = "rounded-2xl border border-border bg-card p-4 sm:p-5";
const LINK =
  "inline-flex min-h-11 items-center rounded-md font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring";
const STATUS: Record<TodayItem["status"], { icon: typeof Check; label: string; tone: string }> = {
  todo: { icon: Circle, label: "To do", tone: "text-primary" },
  done: { icon: Check, label: "Done", tone: "text-muted-foreground" },
  info: { icon: Info, label: "For information", tone: "text-muted-foreground" },
  unknown: { icon: CircleHelp, label: "Unknown", tone: "text-destructive" },
};

interface TodayPanelProps {
  items: TodayItem[];
  next: NextStep | null;
  /** One line about the last 7 days. */
  week: string;
  quest: boolean;
  /** While there is no goal, setting it is the primary action, so this one steps back. */
  secondary: boolean;
}

export function TodayPanel({ items, next, week, quest, secondary }: TodayPanelProps) {
  const hasUnknown = items.some((item) => item.status === "unknown");

  return (
    <>
      <section aria-labelledby="today-next" className={`${CARD} space-y-3 border-primary/30`}>
        <h2 id="today-next" className="text-sm text-muted-foreground">Next step</h2>
        {next ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="break-words text-xl font-semibold">{next.title}</p>
              <p className="text-sm text-muted-foreground">{next.reason}</p>
            </div>
            <Button asChild size="lg" variant={secondary ? "outline" : "default"} className="min-h-11 max-sm:w-full">
              <Link href={next.href}>
                {next.action}
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          </div>
        ) : (
          <p role="status" className="font-medium">
            {hasUnknown ? "Some of today's items could not be loaded. Reload the page to check again." : "All clear for today."}
          </p>
        )}
      </section>

      <section aria-labelledby="today-list" className={CARD}>
        <h2 id="today-list" className="mb-2 text-lg font-semibold">{quest ? "Daily quests" : "Today's list"}</h2>
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Nothing is scheduled. Add a habit or a task, for example &ldquo;Read 10 pages&rdquo;, and it shows here.{" "}
            <Link href="/tasks" className={LINK}>Open Tasks</Link>
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {items.map((item) => {
              const status = STATUS[item.status];
              return (
                <li key={item.id}>
                  <Link
                    href={item.href}
                    className="flex min-h-14 items-center gap-3 rounded-lg px-1 py-2 outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                  >
                    <status.icon className={`size-5 shrink-0 ${status.tone}`} aria-hidden="true" />
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">{item.title}</span>
                      <span className="block text-sm text-muted-foreground">
                        <span className="sr-only">{status.label}: </span>
                        {item.detail}
                      </span>
                    </span>
                    <ArrowRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
        <p className="mt-3 border-t border-border pt-2 text-sm text-muted-foreground">
          This week: {week}. <Link href="/growth" className={LINK}>See My Growth</Link>
        </p>
      </section>
    </>
  );
}
