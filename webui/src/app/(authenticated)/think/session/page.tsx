import type { Metadata } from "next";
import Link from "next/link";
import { Check, Circle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { checkInDue, sessionSteps } from "@/features/gym/practice/lib/session";
import { readPracticeLog } from "@/features/gym/practice/lib/store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { listQuestions } from "@/features/learning/memory-questions/lib/db";
import { isDue } from "@/features/learning/memory-questions/lib/review";
import { getMemorySummary } from "@/features/learning/memory-revision/lib/summary";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { dateKey } from "@/features/tools/tasks/lib/dates";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Daily brain session | Mind Gym" };

async function dueReviews(username: string, now: Date): Promise<number | null> {
  try {
    const scope = await getMasterSubjectScope(username);
    const [sets, questions] = await Promise.all([getMemorySummary(username, scope, now), listQuestions(username, scope)]);
    return sets.dueNow + questions.filter((question) => isDue(question, now)).length;
  } catch (error) {
    console.error("[gym] Could not read due reviews:", error);
    return null;
  }
}

export default async function SessionPage() {
  const { username } = await validateIdentity();
  const now = new Date();
  const [log, due] = await Promise.all([
    readPracticeLog(username).catch((error) => {
      console.error("[gym] Could not read the practice log:", error);
      return null;
    }),
    dueReviews(username, now),
  ]);
  const steps = sessionSteps(log ?? [], due, dateKey(now));
  const next = steps.find((step) => !step.done);

  return (
    <>
      <SetPageTitle title="" />
      <div className="mx-auto w-full max-w-2xl space-y-4">
        <header className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">Daily brain session</h1>
          <p className="text-sm text-muted-foreground">Three short steps, about 15 minutes. Missed a day? Just carry on.</p>
        </header>
        {log === null && (
          <p role="alert" className="text-sm text-destructive">
            Your practice history could not be loaded, so finished steps may not be marked.
          </p>
        )}
        <ol className="space-y-2">
          {steps.map((step) => (
            <li key={step.id}>
              <Link
                href={step.href}
                aria-current={step === next ? "step" : undefined}
                className={`flex min-h-14 items-center gap-3 rounded-xl border bg-card p-4 outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring ${step === next ? "border-primary" : ""}`}
              >
                {step.done ? <Check className="size-5 shrink-0 text-primary" aria-hidden="true" /> : <Circle className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />}
                <span className="min-w-0">
                  <span className="block font-medium">{step.title}</span>
                  <span className="block text-sm text-muted-foreground">
                    {step.done ? "Done. " : ""}
                    {step.detail}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
        {next ? (
          <Button asChild className="h-12 w-full sm:h-11 sm:w-auto">
            <Link href={next.href}>Start: {next.title.toLowerCase()}</Link>
          </Button>
        ) : (
          <p role="status" className="font-medium">All done for today.</p>
        )}
        {log !== null && checkInDue(log, now) && (
          <p className="rounded-xl border bg-card p-4 text-sm">
            Want to see whether you are improving? Take the{" "}
            <Link href="/test-yourself/brain-check-in" className="inline-flex min-h-11 items-center font-medium underline underline-offset-4 sm:min-h-6">
              5-minute brain check-in
            </Link>
            . Once a month is enough.
          </p>
        )}
      </div>
    </>
  );
}
