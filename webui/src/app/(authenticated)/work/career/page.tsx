import type { Metadata } from "next";
import Link from "next/link";
import { getDeviceDay } from "@/features/device-day/server";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { Applications } from "@/features/career/components/Applications";
import { CareerShell } from "@/features/career/components/CareerShell";
import { Targets } from "@/features/career/components/Targets";
import { leftToDo } from "@/features/career/lib/board";
import { readCareer } from "@/features/career/lib/store";
import { listProfiles } from "@/features/practice/interview/lib/profile-db";

export const dynamic = "force-dynamic";
export const maxDuration = 120;
export const metadata: Metadata = { title: "Job-ready board" };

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
  const shell = { here: "/work/career", title: "Job-ready board", intro: "What is left before you apply, with a way to practise each part." };
  if (!doc) {
    return (
      <CareerShell {...shell}>
        <p role="alert" className="rounded-xl border bg-card p-4 text-sm">Your board could not be loaded. Nothing was changed. Reload the page.</p>
      </CareerShell>
    );
  }
  const interviews = profiles.reduce((total, profile) => total + (profile.interviews?.length ?? 0), 0);
  const left = leftToDo(doc.targets[0] ?? null, doc.cv, interviews);
  return (
    <CareerShell {...shell}>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-6">
          <Targets targets={doc.targets} />
          <Applications applications={doc.applications} today={await getDeviceDay()} />
          <p className="text-xs text-muted-foreground">
            Shared across all your skills on purpose: one job search can need skills from more than one. Only your account can see it.
          </p>
        </div>
        <aside className="space-y-3">
          <section className="space-y-2 rounded-xl border bg-card p-4 text-sm">
            <h2 className="font-semibold">Left to do{doc.targets[0] ? ` for ${doc.targets[0].role}` : ""}</h2>
            {left.length ? (
              <ul className="list-disc space-y-1 pl-5">{left.map((item) => <li key={item}>{item}</li>)}</ul>
            ) : (
              <p>Nothing on this list. Send an application.</p>
            )}
          </section>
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
    </CareerShell>
  );
}
