// src/features/learning/topic-suggestions/components/TopicHandoffs.tsx
/** "What can I do with this topic?" links, shared by the tools that list topics. */
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { breakDownHref, dailyHref, paretoHref } from "../lib/handoffs";

type Target = "breakDown" | "pareto" | "daily";

const TARGETS: Record<Target, { label: string; href: (topic: string) => string }> = {
  breakDown: { label: "Break down", href: breakDownHref },
  pareto: { label: "Find the 20%", href: paretoHref },
  daily: { label: "Study daily", href: dailyHref },
};

export function TopicHandoffs({
  topic,
  targets = ["breakDown", "pareto", "daily"],
}: {
  topic: string;
  targets?: Target[];
}) {
  return (
    <div className="flex flex-wrap gap-1">
      {targets.map((target) => (
        <Link
          key={target}
          href={TARGETS[target].href(topic)}
          aria-label={`${TARGETS[target].label}: ${topic}`}
          className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "h-11 sm:h-11 px-2 text-xs text-primary md:h-7")}
        >
          {TARGETS[target].label}
        </Link>
      ))}
    </div>
  );
}
