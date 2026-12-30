// src/features/linguistic/language-profiles/components/HubNextSteps.tsx
/**
 * What to do next on the Linguistic hub: one card with today's round (the one primary action),
 * the learner's progress, Everyday Life, and shortcuts for a task they have right now.
 * Server-compatible (no hooks).
 */
import Link from "next/link";
import { ArrowRight, GraduationCap, Languages, PenLine } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { HubProgress } from "../lib/hub-progress";

const SHORTCUTS = [
  { label: "Translate something", href: "/linguistic/translator", icon: Languages },
  { label: "Improve my writing", href: "/linguistic/rewriter", icon: PenLine },
  { label: "Be taught a topic", href: "/linguistic/lesson", icon: GraduationCap },
];

const ROUND_STEPS = [
  { title: "Review", detail: "Words that are due come back first." },
  { title: "Learn", detail: "One new thing for your level." },
  { title: "Use it", detail: "Say or write it yourself." },
];

function plural(count: number, one: string, many: string) {
  return count === 1 ? one : many;
}

export function HubNextSteps({ progress }: { progress: HubProgress }) {
  const { saved, due, known } = progress;

  return (
    <div className="space-y-6 max-md:space-y-5">
      <section aria-labelledby="next-heading" className="space-y-3">
        <h2 id="next-heading" className="text-lg font-semibold">
          Today&apos;s round
        </h2>
        <div className="space-y-4 rounded-lg border bg-card p-4">
          <ol className="grid gap-3 sm:grid-cols-3">
            {ROUND_STEPS.map((step, index) => (
              <li key={step.title} className="flex gap-3 text-sm">
                <span
                  aria-hidden
                  className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold"
                >
                  {index + 1}
                </span>
                <span className="min-w-0">
                  <span className="block font-semibold">{step.title}</span>
                  <span className="block text-muted-foreground">
                    {step.title === "Review" && due > 0
                      ? `${due} saved ${plural(due, "word is", "words are")} due.`
                      : step.detail}
                  </span>
                </span>
              </li>
            ))}
          </ol>
          <p className="text-sm text-muted-foreground">About ten minutes in total.</p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button asChild className="h-11 sm:w-auto">
              <Link href="/linguistic/today">
                Start today&apos;s round
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            </Button>
            {due > 0 && (
              <Button asChild variant="outline" className="h-11 sm:w-auto">
                <Link href="/linguistic/words">Review {due} due</Link>
              </Button>
            )}
          </div>
        </div>
      </section>

      <section aria-labelledby="progress-heading" className="space-y-2">
        <div className="flex items-center justify-between gap-3">
          <h2 id="progress-heading" className="text-sm font-semibold">
            Your progress
          </h2>
          {saved > 0 && (
            <Link
              href="/linguistic/words"
              className="inline-flex min-h-11 items-center gap-1 rounded text-sm font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              All saved words
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          )}
        </div>
        {saved > 0 ? (
          <dl className="grid grid-cols-3 gap-2 rounded-lg border bg-card p-3 text-center">
            <div className="min-w-0">
              <dt className="text-xs text-muted-foreground">Saved words</dt>
              <dd className="text-xl font-semibold tabular-nums">{saved}</dd>
            </div>
            <div className="min-w-0">
              <dt className="text-xs text-muted-foreground">Due now</dt>
              <dd className="text-xl font-semibold tabular-nums">{due}</dd>
            </div>
            <div className="min-w-0">
              <dt className="text-xs text-muted-foreground">Known well</dt>
              <dd className="text-xl font-semibold tabular-nums">{known}</dd>
            </div>
          </dl>
        ) : (
          <div className="rounded-lg border border-dashed bg-card p-4 text-sm">
            <p className="font-semibold">No saved words yet</p>
            <p className="text-muted-foreground">
              Save a word from a lesson, a translation or Snap. For example, save <bdi>tienda</bdi> (shop) and it
              comes back for review just before you would forget it.
            </p>
          </div>
        )}
      </section>

      <Link
        href="/linguistic/everyday"
        className="flex min-h-11 items-center justify-between gap-3 rounded-lg border bg-card p-4 outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="min-w-0">
          <span className="block font-semibold">Everyday Life</span>
          <span className="block text-sm text-muted-foreground">
            Words, phrases, signs and likely replies for real places.
          </span>
        </span>
        <ArrowRight className="size-4 shrink-0" aria-hidden />
      </Link>

      <nav aria-labelledby="shortcuts-heading" className="space-y-2">
        <h2 id="shortcuts-heading" className="text-sm font-semibold">
          Need something else right now?
        </h2>
        <ul className="flex flex-wrap gap-2 max-md:grid max-md:grid-cols-3">
          {SHORTCUTS.map((shortcut) => (
            <li key={shortcut.href}>
              <Button
                asChild
                variant="outline"
                className="h-11 bg-card max-md:h-full max-md:min-h-20 max-md:w-full max-md:flex-col max-md:px-1 max-md:py-2 max-md:text-center max-md:text-xs max-md:whitespace-normal md:h-9"
              >
                <Link href={shortcut.href}>
                  <shortcut.icon className="md:hidden" aria-hidden />
                  {shortcut.label}
                </Link>
              </Button>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
