import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ListChecks } from "lucide-react";
import { PageHeader } from "@/features/common/components/page-header";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { LadderView } from "@/features/skills/components/LadderView";
import { findLadder } from "@/features/skills/ladders";
import { EMPTY, summarizeLadder } from "@/features/skills/lib/progress";
import { readSkills } from "@/features/skills/lib/store";
import { dateKey } from "@/features/tools/tasks/lib/dates";

export const dynamic = "force-dynamic";

export default async function LadderPage({ params }: { params: Promise<{ id: string }> }) {
  const [{ username }, { id }] = await Promise.all([validateIdentity(), params]);
  const ladder = findLadder(id);
  if (!ladder) notFound();
  const progress = await readSkills(username).catch((error) => {
    console.error("[skills] Could not read:", error);
    return null;
  });
  const mine = progress?.[ladder.id];
  const summary = summarizeLadder(ladder, mine, dateKey(new Date()));
  return (
    <div className="mx-auto w-full max-w-3xl space-y-4">
      <SetPageTitle title="" />
      <Link href="/skills" className="inline-flex min-h-11 items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden="true" /> All skills
      </Link>
      <PageHeader icon={ListChecks} title={ladder.title} description={ladder.blurb} />
      {progress === null ? (
        <p role="alert" className="rounded-xl border border-destructive/40 p-4 text-sm text-destructive">Your progress could not be loaded. Nothing was changed. Reload to try again.</p>
      ) : (
        <LadderView ladder={ladder} progress={mine ?? EMPTY} nextId={summary.next?.id ?? null} dueIds={summary.due.map((step) => step.id)} />
      )}
    </div>
  );
}
