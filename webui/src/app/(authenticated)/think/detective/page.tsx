import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, FileSearch, MessagesSquare } from "lucide-react";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Detective | Think",
  description: "Work out what cluttered evidence shows, or question witnesses until the liar gives themselves away.",
};

const MODES = [
  {
    href: "/think/deduction",
    title: "Case File",
    blurb: "Work out what cluttered evidence really shows, and pin the scraps that prove it.",
    icon: FileSearch,
  },
  {
    href: "/think/cross-examine",
    title: "Cross-Examine",
    blurb: "Three witnesses, one lie. Question them and prove who is lying.",
    icon: MessagesSquare,
  },
] as const;

/** Start page for Detective (docs/v3.2 design_standard.md, section 4: a start page with cards). */
export default function DetectiveStartPage() {
  return (
    <>
      <SetPageTitle title="Detective" />
      <div className="mx-auto w-full max-w-3xl space-y-4">
        <header className="space-y-1">
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Detective</h1>
          <p className="text-sm text-muted-foreground">Pick a mode. Each mode keeps its own sessions.</p>
        </header>
        <nav aria-label="Choose a detective mode">
          <ul className="grid gap-3 sm:grid-cols-2">
            {MODES.map((mode) => (
              <li key={mode.href}>
                <Link
                  href={mode.href}
                  className={cn(
                    "flex h-full min-h-11 flex-col gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/50",
                    "focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                  )}
                >
                  <mode.icon className="h-5 w-5 text-muted-foreground" aria-hidden />
                  <span className="text-base font-semibold">{mode.title}</span>
                  <span className="text-sm text-muted-foreground">{mode.blurb}</span>
                  <span className="mt-auto inline-flex items-center gap-1 text-sm font-medium text-primary">
                    Open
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
