// src/features/linguistic/language-profiles/components/HubNextSteps.tsx
/**
 * What to do next on the Linguistic hub: a three-step daily loop, then shortcuts for a task
 * the learner has right now. Server-compatible (no hooks).
 */
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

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
  { label: "Translate something", href: "/linguistic/translator" },
  { label: "Improve my writing", href: "/linguistic/rewriter" },
  { label: "Be taught a topic", href: "/linguistic/lesson" },
];

export function HubNextSteps() {
  return (
    <div className="space-y-6">
      <section aria-labelledby="next-heading" className="space-y-3">
        <h2 id="next-heading" className="text-lg font-semibold">
          Today, in three steps
        </h2>
        <ol className="grid gap-3 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <li key={step.href} className="flex flex-col gap-3 rounded-lg border bg-card p-4">
              <div className="space-y-1">
                <h3 className="font-semibold">
                  {index + 1}. {step.title}
                </h3>
                <p className="text-sm text-muted-foreground">{step.detail}</p>
              </div>
              {/* Only the first step is filled, so there is one clear place to start. */}
              <Button asChild variant={index === 0 ? "default" : "outline"} className="mt-auto h-11 md:h-9">
                <Link href={step.href}>
                  {step.action}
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
        <ul className="flex flex-wrap gap-2">
          {SHORTCUTS.map((shortcut) => (
            <li key={shortcut.href}>
              <Button asChild variant="secondary" className="h-11 sm:h-9">
                <Link href={shortcut.href}>{shortcut.label}</Link>
              </Button>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
