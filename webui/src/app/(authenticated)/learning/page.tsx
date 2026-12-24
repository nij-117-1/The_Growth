// src/app/(authenticated)/learning/page.tsx
/**
 * Learning entry point. The learner picks a master subject here, then goes to the dashboard.
 * The full list of learning tools lives at /learning/tools.
 */
import { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { MasterSubjectPicker } from "@/features/master-subject/components/master-subject-picker";
import { getMasterSubjectsForUser } from "@/features/master-subject/lib/context";
import { validateIdentity } from "@/features/identity/lib/auth-guard";

export const metadata: Metadata = {
  title: "Learning",
  description: "Choose the master subject you are studying. The AI uses it as background in every learning tool.",
};

export default async function LearningPage() {
  const identity = await validateIdentity();
  const initial = await getMasterSubjectsForUser(identity.username);

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 sm:space-y-8">
      <SetPageTitle title="Learning" />

      <header className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Learning</h1>
        <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
          Pick the subject you are studying. The AI uses it as background in every learning tool, and
          your saved roadmaps, tasks, and topics follow it.
        </p>
      </header>

      <MasterSubjectPicker initial={initial} />

      <nav aria-label="Next step" className="flex flex-wrap gap-2 border-t border-border pt-4 max-md:flex-col">
        <Button asChild variant="outline" className="min-h-11">
          <Link href="/learning/tools">Find a learning tool</Link>
        </Button>
        <Button asChild variant="ghost" className="min-h-11">
          <Link href="/learning/sessions">Continue a saved session</Link>
        </Button>
      </nav>
    </div>
  );
}
