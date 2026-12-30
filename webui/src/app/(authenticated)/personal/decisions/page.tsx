import type { Metadata } from "next";
import Link from "next/link";
import { Scale } from "lucide-react";
import { PageHeader } from "@/features/common/components/page-header";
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
        <PageHeader
          icon={Scale}
          title="Decision journal"
          description="Write what you expect now, then compare with what happens. Private to your account. No AI reads it."
        />
        <p className="text-xs text-muted-foreground">Shared across all your skills on purpose. A decision is about your life, not one subject.</p>
        <Journal decisions={decisions} today={dateKey(new Date())} />
      </div>
    </>
  );
}
