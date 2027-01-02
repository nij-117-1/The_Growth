"use client";

/**
 * Conversations frame: one title with an info button (its text opens under the title), and a mode switch
 * (Everyday | Real situations | Senior meeting | Compliments | Prepare a hard talk). Each mode keeps its own
 * address, as Codes and Detective do.
 *
 * The session bar shows only for the modes that use ToolSessions (Senior meeting and Compliments). Those pages
 * must sit inside <ToolSessions>, because the session bar reads its context.
 */
import { useState, type ReactNode } from "react";
import Link from "next/link";
import { Info } from "lucide-react";
import { SessionBar } from "@/features/sessions/components/session-bar";
import { cn } from "@/lib/utils";

export type ConversationsMode = "everyday" | "situations" | "senior" | "compliments" | "hard-talk";

const MODES: readonly { id: ConversationsMode; label: string; href: string }[] = [
  { id: "everyday", label: "Everyday", href: "/communicate/everyday-talk" },
  { id: "situations", label: "Real situations", href: "/communicate/real-situations" },
  { id: "senior", label: "Senior meeting", href: "/communicate/executive-eq" },
  { id: "compliments", label: "Compliments", href: "/communicate/flattery-trainer" },
  { id: "hard-talk", label: "Prepare a hard talk", href: "/communicate/hard-talk" },
];

/** Modes whose page sits inside <ToolSessions>. */
const SESSION_MODES: readonly ConversationsMode[] = ["senior", "compliments"];

export function ConversationsFrame({ mode, description, children }: { mode: ConversationsMode; description: string; children: ReactNode }) {
  const [infoOpen, setInfoOpen] = useState(false);
  const withSessions = SESSION_MODES.includes(mode);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-3">
      <header className="space-y-1">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Conversations</h1>
          <button
            type="button"
            aria-label="About Conversations"
            aria-expanded={infoOpen}
            aria-controls="conversations-info"
            onClick={() => setInfoOpen((open) => !open)}
            className="inline-flex size-11 items-center justify-center rounded-md text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none lg:size-9"
          >
            <Info className="size-4" aria-hidden />
          </button>
          <nav aria-label="Conversation mode" className="flex flex-wrap gap-1 rounded-lg bg-muted/50 p-1">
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
          {withSessions && (
            <div className="ml-auto flex min-w-0 items-center gap-2">
              <SessionBar inline />
            </div>
          )}
        </div>
        {infoOpen && (
          <p id="conversations-info" className="max-w-3xl pb-1 text-sm text-muted-foreground">
            {description}
          </p>
        )}
      </header>
      <div className="flex min-w-0 flex-col">{children}</div>
    </div>
  );
}
