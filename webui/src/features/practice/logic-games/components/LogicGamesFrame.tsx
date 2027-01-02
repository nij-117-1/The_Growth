"use client";

/**
 * Logic Games frame (docs/v3.2 app.md and design_standard.md, sections 2, 4 and 5 "Stage"): one title
 * with an info button (its text opens under the title), a mode switch (Puzzles | Riddles | Guess Game), the session bar, and the place
 * (skill, subskill or General). Each mode keeps its own address and sessions; the frame is shared.
 *
 * On desktop the frame fills the window under the navbar, so the page itself does not scroll; the work
 * panel scrolls inside (see LogicStage). On phones it is normal page flow.
 *
 * Must sit inside <ToolSessions>, because the session bar and the place label read its context.
 */
import { useState, type ReactNode } from "react";
import Link from "next/link";
import { Info } from "lucide-react";
import { SessionBar } from "@/features/sessions/components/session-bar";
import { useSessions } from "@/features/sessions/components/tool-sessions";
import { placeLabel } from "@/features/sessions/lib/session-place";
import { cn } from "@/lib/utils";

export type LogicMode = "puzzle" | "riddle" | "guess-game";

const MODES: readonly { id: LogicMode; label: string; href: string }[] = [
  { id: "puzzle", label: "Puzzles", href: "/think/puzzle" },
  { id: "riddle", label: "Riddles", href: "/think/riddle" },
  { id: "guess-game", label: "Guess Game", href: "/think/guess-game" },
];

export function LogicGamesFrame({ mode, description, children }: { mode: LogicMode; description: string; children: ReactNode }) {
  const sessions = useSessions();
  const [infoOpen, setInfoOpen] = useState(false);
  const place = sessions?.active.place ?? null;
  // A session with no place is General: no skill is sent to the model.
  const placeText = place ? `For ${placeLabel(place, sessions?.places ?? [])}` : "General";

  return (
    <div
      className={cn(
        "mx-auto flex w-full max-w-[77.5rem] flex-col gap-3",
        // Desktop: fill the window under the navbar, so the work panel (not the page) scrolls.
        "-mt-6 sm:-mt-8 lg:-mb-8 lg:h-[calc(100dvh-var(--navbar-height,4rem)-1px)]",
      )}
    >
      <header className="shrink-0 space-y-1">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Logic Games</h1>
          <button
            type="button"
            aria-label="About Logic Games"
            aria-expanded={infoOpen}
            aria-controls="logic-games-info"
            onClick={() => setInfoOpen((open) => !open)}
            className="inline-flex size-11 items-center justify-center rounded-md text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none lg:size-9"
          >
            <Info className="size-4" aria-hidden />
          </button>
          <nav aria-label="Logic game mode" className="flex flex-wrap gap-1 rounded-lg bg-muted/50 p-1">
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
          <div className="ml-auto flex min-w-0 items-center gap-2">
            <span className="min-w-0 truncate text-xs text-muted-foreground" aria-live="polite">
              {placeText}
            </span>
            <SessionBar inline />
          </div>
        </div>
        {infoOpen && (
          <p id="logic-games-info" className="max-w-3xl pb-1 text-sm text-muted-foreground">
            {description}
          </p>
        )}
      </header>
      <div className="flex min-h-0 flex-1 flex-col">{children}</div>
    </div>
  );
}
