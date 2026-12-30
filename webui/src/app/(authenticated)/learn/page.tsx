// Adopted design (design-lab, 2026-12-30). Differs on purpose: a start card at the top says which subject is
// active (or gives three steps when none is), the device's recent pages are offered to pick up, and the
// subject picker moves below them, so the page starts with what to do next instead of a setup form.

// src/app/(authenticated)/learn/page.tsx
/**
 * Learn entry point. The learner picks a master subject here, then goes to the dashboard.
 * The full list of learning tools lives at /learn/tools.
 */
import { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { MasterSubjectPicker } from "@/features/master-subject/components/master-subject-picker";
import { getMasterSubjectsForUser } from "@/features/master-subject/lib/context";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { RecentLearning } from "./RecentLearning";

export const metadata: Metadata = {
  title: "Learn",
  description: "Choose the master subject you are studying. The AI uses it as background in every learning tool.",
};

export default async function LearnPage() {
  const identity = await validateIdentity();
  const initial = await getMasterSubjectsForUser(identity.username);
  const active = initial.subjects.find((subject) => subject.id === initial.activeId) ?? null;

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 sm:space-y-8">
      <SetPageTitle title="Learn" />

      <header className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Learn</h1>
        <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
          Pick the subject you are studying. The AI uses it as background in every learning tool, and
          your saved roadmaps, tasks, and topics follow it.
        </p>
      </header>

      <section
        aria-labelledby="learn-start-heading"
        className="space-y-4 rounded-xl border border-border bg-card p-4 sm:p-6"
      >
        {active ? (
          <>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Studying now</p>
              <h2 id="learn-start-heading" className="break-words text-xl font-semibold">
                {active.name}
              </h2>
              <p className="text-sm text-muted-foreground">
                Saved plans, tasks, and topics for this subject are kept under it. Switch below at any time.
              </p>
            </div>
          </>
        ) : (
          <div className="space-y-3">
            <h2 id="learn-start-heading" className="text-xl font-semibold">
              Start with a subject
            </h2>
            <ol className="list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
              <li>Add the subject you are studying.</li>
              <li>Pick a tool for what you want to do now.</li>
              <li>Your plans, tasks, and topics stay under that subject.</li>
            </ol>
            <Button asChild className="min-h-11">
              <a href="#subjects">Choose a subject</a>
            </Button>
          </div>
        )}

        <nav aria-label="Next step" className="flex flex-wrap gap-2 border-t border-border pt-4 max-md:flex-col">
          {/* One primary action per card: the subject button leads until a subject exists. */}
          <Button asChild variant={active ? "default" : "outline"} className="min-h-11">
            <Link href="/learn/tools">Find a learning tool</Link>
          </Button>
          <Button asChild variant="ghost" className="min-h-11">
            <Link href="/learn/sessions">Continue a saved session</Link>
          </Button>
        </nav>
      </section>

      <RecentLearning />

      <div id="subjects" className="scroll-mt-24">
        <MasterSubjectPicker initial={initial} />
      </div>
    </div>
  );
}
