"use client";

/**
 * Learn a topic frame: one title with an info button (its text opens under the title), a mode switch
 * (Explain | Key Points | Course), and, on the two modes that use ToolSessions, the session bar.
 * Each mode keeps its own address, as Codes and Speaking do.
 *
 * The session bar reads ToolSessions context, so the Key Points and Course routes wrap this frame in
 * <ToolSessions>. Explain keeps its ToolSessions inside the tutor's tab hub, so its session bar is
 * rendered in the tutor page's header instead (see TutorPage).
 */
import { useState, type ReactNode } from "react";
import Link from "next/link";
import { Info } from "lucide-react";
import { SessionBar } from "@/features/sessions/components/session-bar";
import { cn } from "@/lib/utils";

export type LearnATopicMode = "explain" | "key-points" | "course";

const MODES: readonly { id: LearnATopicMode; label: string; href: string }[] = [
  { id: "explain", label: "Explain", href: "/learn/adaptive-tutor" },
  { id: "key-points", label: "Key Points", href: "/learn/key-points" },
  { id: "course", label: "Course", href: "/learn/course-builder" },
];

export function LearnATopicFrame({ mode, description, children }: { mode: LearnATopicMode; description: string; children: ReactNode }) {
  const [infoOpen, setInfoOpen] = useState(false);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-3">
      <header className="space-y-1">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Learn a topic</h1>
          <button
            type="button"
            aria-label="About Learn a topic"
            aria-expanded={infoOpen}
            aria-controls="learn-a-topic-info"
            onClick={() => setInfoOpen((open) => !open)}
            className="inline-flex size-11 items-center justify-center rounded-md text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none lg:size-9"
          >
            <Info className="size-4" aria-hidden />
          </button>
          <nav aria-label="Learn a topic mode" className="flex flex-wrap gap-1 rounded-lg bg-muted/50 p-1">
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
          {mode !== "explain" && (
            <div className="ml-auto flex min-w-0 items-center gap-2">
              <SessionBar inline />
            </div>
          )}
        </div>
        {infoOpen && (
          <p id="learn-a-topic-info" className="max-w-3xl pb-1 text-sm text-muted-foreground">
            {description}
          </p>
        )}
      </header>
      <div className="flex min-w-0 flex-col">{children}</div>
    </div>
  );
}
