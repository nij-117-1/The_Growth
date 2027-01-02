"use client";

/**
 * Creative Exercises frame: one title with an info button (its text opens under the title), and a mode switch
 * (Exercises | Idea Gym | Idea Mixer). Each mode keeps its own address, as Think's Codes does.
 *
 * No session bar: none of the three create routes uses ToolSessions.
 */
import { useState, type ReactNode } from "react";
import Link from "next/link";
import { Info } from "lucide-react";
import { cn } from "@/lib/utils";

export type CreativeExercisesMode = "exercises" | "idea-gym" | "mixer";

const MODES: readonly { id: CreativeExercisesMode; label: string; href: string }[] = [
  { id: "exercises", label: "Exercises", href: "/create" },
  { id: "idea-gym", label: "Idea Gym", href: "/create/idea-gym" },
  { id: "mixer", label: "Idea Mixer", href: "/create/mixer" },
];

export function CreativeExercisesFrame({
  mode,
  description,
  children,
}: {
  mode: CreativeExercisesMode;
  description: string;
  children: ReactNode;
}) {
  const [infoOpen, setInfoOpen] = useState(false);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-3">
      <header className="space-y-1">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Creative Exercises</h1>
          <button
            type="button"
            aria-label="About Creative Exercises"
            aria-expanded={infoOpen}
            aria-controls="creative-exercises-info"
            onClick={() => setInfoOpen((open) => !open)}
            className="inline-flex size-11 items-center justify-center rounded-md text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none lg:size-9"
          >
            <Info className="size-4" aria-hidden />
          </button>
          <nav aria-label="Creative exercises mode" className="flex flex-wrap gap-1 rounded-lg bg-muted/50 p-1">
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
        </div>
        {infoOpen && (
          <p id="creative-exercises-info" className="max-w-3xl pb-1 text-sm text-muted-foreground">
            {description}
          </p>
        )}
      </header>
      <div className="flex min-w-0 flex-col">{children}</div>
    </div>
  );
}
