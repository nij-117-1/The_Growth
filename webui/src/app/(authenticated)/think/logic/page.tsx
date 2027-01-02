import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Gamepad2, Puzzle, Sparkles } from "lucide-react";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Logic Games | Think",
  description: "Choose a puzzle, a riddle or the guess game. Each one can be for a skill, a subskill or General.",
};

const GAMES = [
  {
    href: "/think/puzzle",
    title: "Puzzles",
    blurb: "Solve a puzzle at your level, with hints when you need them.",
    icon: Puzzle,
  },
  {
    href: "/think/riddle",
    title: "Riddles",
    blurb: "Work out a riddle step by step, and learn the twist you missed.",
    icon: Sparkles,
  },
  {
    href: "/think/guess-game",
    title: "Guess Game",
    blurb: "Find the hidden answer by asking yes or no questions.",
    icon: Gamepad2,
  },
] as const;

/** Start page for Logic Games (docs/v3.2 design_standard.md, section 4: a start page with cards). */
export default function LogicGamesStartPage() {
  return (
    <>
      <SetPageTitle title="Logic Games" />
      <div className="mx-auto w-full max-w-3xl space-y-4">
        <header className="space-y-1">
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Logic Games</h1>
          <p className="text-sm text-muted-foreground">Pick a game. Each game keeps its own sessions, and you can choose a skill or subskill inside it.</p>
        </header>
        <nav aria-label="Choose a logic game">
          <ul className="grid gap-3 sm:grid-cols-3">
            {GAMES.map((game) => (
              <li key={game.href}>
                <Link
                  href={game.href}
                  className={cn(
                    "flex h-full min-h-11 flex-col gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/50",
                    "focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                  )}
                >
                  <game.icon className="h-5 w-5 text-muted-foreground" aria-hidden />
                  <span className="text-base font-semibold">{game.title}</span>
                  <span className="text-sm text-muted-foreground">{game.blurb}</span>
                  <span className="mt-auto inline-flex items-center gap-1 text-sm font-medium text-primary">
                    Play
                    <ChevronRight className="h-4 w-4" aria-hidden />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </>
  );
}
