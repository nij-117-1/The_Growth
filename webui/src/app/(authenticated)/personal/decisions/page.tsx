import type { Metadata } from "next";
import Link from "next/link";
import { Info, Scale } from "lucide-react";
import { Journal } from "@/features/gym/decisions/components/Journal";
import { readDecisions } from "@/features/gym/decisions/lib/store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { dateKey } from "@/features/tools/tasks/lib/dates";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Decision journal | Mind Gym" };

export default async function DecisionsPage() {
  const { username } = await validateIdentity();
  const decisions = await readDecisions(username);
  return (
    <>
      <SetPageTitle title="" />
      <div className="mx-auto w-full max-w-5xl space-y-5">
        <nav aria-label="Back" className="text-sm">
          <Link href="/think" className="inline-flex min-h-11 items-center text-muted-foreground underline-offset-4 hover:underline sm:min-h-6">
            ← Think
          </Link>
        </nav>
        <header className="flex items-center gap-3 border-b border-border pb-4 sm:pb-5">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-border bg-primary/10 sm:size-11">
            <Scale className="size-5 text-primary" aria-hidden="true" />
          </span>
          <h1 className="min-w-0 text-2xl font-semibold tracking-tight break-words">Decision journal</h1>
          <details className="relative">
            <summary
              aria-label="About Decision journal"
              className="inline-flex size-11 cursor-pointer list-none items-center justify-center rounded-md text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:size-9 [&::-webkit-details-marker]:hidden"
            >
              <Info className="size-4" aria-hidden="true" />
            </summary>
            <div className="absolute left-0 top-full z-20 mt-1 w-72 space-y-2 rounded-md border bg-card p-3 text-sm text-muted-foreground shadow-md">
              <p>Write what you expect now, then compare with what happens. Private to your account. No AI reads it.</p>
              <p className="text-xs">Shared across all your skills on purpose. A decision is about your life, not one subject.</p>
            </div>
          </details>
        </header>
        <Journal decisions={decisions} today={dateKey(new Date())} />
      </div>
    </>
  );
}
