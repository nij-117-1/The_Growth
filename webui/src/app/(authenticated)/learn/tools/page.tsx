import { Metadata } from "next";
import Link from "next/link";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { getMasterSubjectsForUser } from "@/features/master-subject/lib/context";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { ToolsSearchDirectory } from "./ToolsSearchDirectory";

export const metadata: Metadata = {
  title: "Learning Tools",
  description: "Every Learn tool in one directory: plan, learn, choose what is next, remember, and build.",
};

export default async function LearningToolsPage() {
  const identity = await validateIdentity();
  const { subjects, activeId } = await getMasterSubjectsForUser(identity.username);
  const active = subjects.find((subject) => subject.id === activeId) ?? null;

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 sm:space-y-8">
      <SetPageTitle title="Learning Tools" />

      <header className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Learning Tools</h1>
        <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
          Find the right tool for what you want to do right now.
        </p>
        <p className="max-w-2xl text-sm text-muted-foreground">
          {active ? (
            <>
              The tools use <span className="font-medium text-foreground break-words">{active.name}</span> as
              background.{" "}
            </>
          ) : (
            <>No master subject yet. The tools still work, but they fit better once you add what you study. </>
          )}
          <Link
            href="/learn#subjects"
            className="inline-flex min-h-11 items-center font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:min-h-0"
          >
            {active ? "Change subject" : "Choose a subject"}
          </Link>
        </p>
      </header>

      <ToolsSearchDirectory />
    </div>
  );
}
