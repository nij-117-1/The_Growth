// Adopted design (design-lab, 2026-12-30). Differs on purpose: one "Next step" card sits first on every width, with the full checklist folded under it; the applications show a count per stage; empty states give real examples to tap; each job shows how many of its skills you can show. Tabs and the other career pages are unchanged.
import type { Metadata } from "next";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { getDeviceDay } from "@/features/device-day/server";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { Button } from "@/components/ui/button";
import { Applications } from "@/features/career/components/Applications";
import { Targets } from "@/features/career/components/Targets";
import { leftToDo } from "@/features/career/lib/board";
import { nextStep } from "@/features/career/lib/job-board";
import { readCareer } from "@/features/career/lib/store";
import { ErrorState } from "@/features/common/components/states";
import { listProfiles } from "@/features/practice/interview/lib/profile-db";
import { CareerFrame } from "@/features/work/career/components/CareerFrame";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const dynamic = "force-dynamic";
export const maxDuration = 120;
const description = "What is left before you apply, with a way to practise each part. Track your applications and your next step.";
export const metadata: Metadata = { title: "Job board | Career", description };

const LINK = "flex min-h-11 items-center underline underline-offset-4";

export default async function CareerPage() {
  const { username } = await validateIdentity();
  const [doc, profiles] = await Promise.all([
    readCareer(username).catch((error) => {
      console.error("[career] Could not read the board:", error);
      return null;
    }),
    listProfiles(username).catch(() => []),
  ]);
  if (!doc) {
    return (
      <>
        <SetPageTitle title="Career" />
        <CareerFrame mode="jobs" description={description}>
          <ErrorState message="Your board could not be loaded. Nothing was changed. Reload the page." />
        </CareerFrame>
      </>
    );
  }
  const interviews = profiles.reduce((total, profile) => total + (profile.interviews?.length ?? 0), 0);
  const job = doc.targets[0] ?? null;
  const left = leftToDo(job, doc.cv, interviews);
  const next = nextStep(job, doc.cv, interviews);
  return (
    <>
      <SetPageTitle title="Career" />
      <CareerFrame mode="jobs" description={description}>
        <section aria-labelledby="next-step" className="space-y-3 rounded-xl border border-primary/40 bg-card p-4">
          <h2 id="next-step" className="text-base font-semibold">Next step</h2>
          {next ? (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="min-w-0 text-sm break-words">{next.text}</p>
              <Button asChild className="min-h-11 shrink-0">
                <Link href={next.href}>{next.cta}</Link>
              </Button>
            </div>
          ) : (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm">Your board has nothing left on it. Send an application.</p>
              <Button asChild variant="outline" className="min-h-11 shrink-0">
                <Link href="#applications">Add an application</Link>
              </Button>
            </div>
          )}
          {left.length > 1 && (
            <details className="group">
              <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-2 text-sm font-medium">
                All {left.length} things left to do{job ? ` for ${job.role}` : ""}
                <ChevronDown aria-hidden className="size-4 shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none" />
              </summary>
              <ul className="list-disc space-y-1 pl-5 text-sm">{left.map((item) => <li key={item}>{item}</li>)}</ul>
            </details>
          )}
        </section>
        <div className="mt-4 grid items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <div className="min-w-0 space-y-6">
            <Targets targets={doc.targets} />
            <Applications applications={doc.applications} today={await getDeviceDay()} />
            <p className="text-xs text-muted-foreground">
              Shared across all your skills on purpose: one job search can need skills from more than one. Only your account can see it.
            </p>
          </div>
          <aside className="space-y-3">
            <section className="rounded-xl border bg-card p-4 text-sm">
              <h2 className="font-semibold">Practise</h2>
              <Link className={LINK} href="/work/interview">Mock interview</Link>
              <Link className={LINK} href="/communicate/negotiation">Talking about pay</Link>
              <Link className={LINK} href="/path/known">Record work you can show</Link>
            </section>
            <section className="space-y-1 rounded-xl border bg-card p-4 text-sm">
              <h2 className="font-semibold">Away from the screen</h2>
              <p>Ask one person who does this job for 15 minutes. Ask what a good beginner can do on day one.</p>
              <p className="text-muted-foreground">An honest employer does not ask you to pay to get a job.</p>
            </section>
          </aside>
        </div>
      </CareerFrame>
    </>
  );
}
