"use client";

/**
 * The two Promises modes (To other people | To myself), shown under the Tasks title. Each mode
 * keeps its own address. The title and the info button belong to the Tasks frame.
 */
import Link from "next/link";
import { cn } from "@/lib/utils";

export type PromisesMode = "others" | "myself";

const MODES: readonly { id: PromisesMode; label: string; href: string }[] = [
  { id: "others", label: "To other people", href: "/tasks/promises" },
  { id: "myself", label: "To myself", href: "/tasks/promise-land" },
];

export function PromisesSwitch({ mode }: { mode: PromisesMode }) {
  return (
    <nav aria-label="Promises mode" className="flex flex-wrap gap-1 self-start rounded-lg bg-muted/50 p-1">
      {MODES.map((item) => {
        const current = item.id === mode;
        return (
          <Link
            key={item.id}
            href={item.href}
            aria-current={current ? "page" : undefined}
            className={cn(
              "inline-flex min-h-11 items-center rounded-md px-3 text-sm font-medium lg:min-h-9",
              "focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
              current ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
