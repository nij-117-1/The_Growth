// src/features/linguistic/language-profiles/components/HubNextSteps.tsx
/**
 * What to do next on the Linguistic hub: today's session first, then Everyday Life, then
 * shortcuts for a task the learner has right now. Server-compatible (no hooks).
 */
import Link from "next/link";
import { ArrowRight, GraduationCap, Languages, PenLine } from "lucide-react";
import { Button } from "@/components/ui/button";

const SHORTCUTS = [
  { label: "Translate something", href: "/linguistic/translator", icon: Languages },
  { label: "Improve my writing", href: "/linguistic/rewriter", icon: PenLine },
  { label: "Be taught a topic", href: "/linguistic/lesson", icon: GraduationCap },
];

export function HubNextSteps({ dueCount }: { dueCount: number }) {
  return (
    <div className="space-y-6 max-md:space-y-5">
      {dueCount > 0 && (
        <div className="flex items-center justify-between gap-3 rounded-lg border bg-muted p-3">
          <p className="text-sm font-medium">
            {dueCount === 1 ? "1 saved word is" : `${dueCount} saved words are`} ready to review
          </p>
          <Button asChild variant="outline" size="sm" className="h-11 md:h-8">
            <Link href="/linguistic/words">Review</Link>
          </Button>
        </div>
      )}
      <section aria-labelledby="next-heading" className="space-y-3">
        <h2 id="next-heading" className="text-lg font-semibold">
          Start here
        </h2>
        <div className="flex flex-col gap-3 rounded-lg border bg-card p-4 md:flex-row md:items-center md:justify-between">
          <p className="text-sm text-muted-foreground">
            About ten minutes: review your words, learn one new thing, and use it.
          </p>
          <Button asChild className="h-11 shrink-0">
            <Link href="/linguistic/today">
              Start today&apos;s session
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </Button>
        </div>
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
      </section>

      <nav aria-labelledby="shortcuts-heading" className="space-y-2">
        <h2 id="shortcuts-heading" className="text-sm font-semibold">
          Need something else right now?
        </h2>
        <ul className="flex flex-wrap gap-2 max-md:grid max-md:grid-cols-3">
          {SHORTCUTS.map((shortcut) => (
            <li key={shortcut.href}>
              <Button
                asChild
                variant="secondary"
                className="h-11 max-md:h-full max-md:min-h-20 max-md:w-full max-md:flex-col max-md:px-1 max-md:py-2 max-md:text-center max-md:text-xs max-md:whitespace-normal md:h-9"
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
