// src/features/linguistic/language-profiles/components/HubNextSteps.tsx
/**
 * What to do next on the Linguistic hub: a three-step daily loop, then shortcuts for a task
 * the learner has right now. Server-compatible (no hooks).
 */
import Link from "next/link";
import { ArrowRight, GraduationCap, Languages, PenLine } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const STEPS = [
  {
    title: "Learn something new",
    detail: "One word a day: hear it, use it, and recall it later.",
    action: "Get today's word",
    href: "/linguistic/word-of-the-day",
  },
  {
    title: "Use it",
    detail: "Hold a short conversation in a scene and try your new word.",
    action: "Start a conversation",
    href: "/linguistic/roleplay",
  },
  {
    title: "Check what stuck",
    detail: "Answer a few questions and see what to work on.",
    action: "Take a quick test",
    href: "/linguistic/language-tester",
  },
];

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
          Today, in three steps
        </h2>
        {/* Phones: step 1 keeps its button; the later steps are rows that open on a tap anywhere. */}
        <ol className="grid gap-3 max-md:gap-2 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <li
              key={step.href}
              className={cn(
                "flex flex-col gap-3 rounded-lg border bg-card p-4",
                index > 0 &&
                  "max-md:relative max-md:flex-row max-md:items-center max-md:py-3 max-md:pr-2 max-md:focus-within:ring-2 max-md:focus-within:ring-ring max-md:active:bg-muted",
              )}
            >
              <div className="min-w-0 space-y-1 max-md:flex-1">
                <h3 className="font-semibold">
                  {index + 1}. {step.title}
                </h3>
                <p className="text-sm text-muted-foreground">{step.detail}</p>
              </div>
              {/* Only the first step is filled, so there is one clear place to start. */}
              <Button
                asChild
                variant={index === 0 ? "default" : "outline"}
                className={cn(
                  "mt-auto h-11 md:h-9",
                  // No press offset on phones: a moved button would shrink the stretched tap area.
                  index > 0 &&
                    "max-md:mt-0 max-md:size-11 max-md:border-0 max-md:bg-transparent max-md:px-0 max-md:after:absolute max-md:after:inset-0 max-md:active:not-aria-[haspopup]:translate-none max-md:dark:bg-transparent",
                )}
              >
                <Link href={step.href}>
                  <span className={cn(index > 0 && "max-md:sr-only")}>{step.action}</span>
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
              </Button>
            </li>
          ))}
        </ol>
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
