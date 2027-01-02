// Adopted design (design-lab, 2026-12-30). Differs on purpose: a progress line under the title, a phone jump to the comment box, and the comment box stays in view beside the path on desktop. Same access check and the same shared fields.
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { SharedPath } from "@/features/path/coach/components/SharedPath";
import { NO_ACCESS } from "@/features/path/coach/lib/rules";
import { coachService } from "@/features/path/coach/lib/store";
import { IdSchema, UsernameSchema } from "@/features/path/coach/types";
import { MyPathFrame } from "@/features/path/my-path/components/MyPathFrame";

export const dynamic = "force-dynamic";

const DESCRIPTION =
  "This is the path someone shared with you as their coach. You can look, comment and confirm, never change it. Coach circle goes back to your list of coaches.";

export const metadata: Metadata = {
  title: "Coach view | My Path",
  description: "See one shared path as a coach: its goal, stages and checkpoints. You can comment and confirm, never change it.",
};

export default async function SharedPathPage({ searchParams }: { searchParams: Promise<{ learner?: string | string[]; path?: string | string[] }> }) {
  const { username } = await validateIdentity();
  const query = await searchParams;
  const learner = UsernameSchema.safeParse(query.learner);
  const pathId = IdSchema.safeParse(query.path);
  const view = learner.success && pathId.success ? await coachService.view(username, learner.data, pathId.data) : null;
  const points = view?.stages.flatMap((stage) => stage.checkpoints) ?? [];
  const ticked = points.filter((point) => point.done).length;
  const confirmed = points.filter((point) => point.confirmed).length;

  return (
    <>
      <SetPageTitle title="My Path" />
      <MyPathFrame mode="coach" description={DESCRIPTION}>
      <div className="mx-auto w-full max-w-6xl space-y-4">
        <Button asChild variant="ghost" className="min-h-11">
          <Link href="/path/coach">
            <ArrowLeft aria-hidden /> Coach circle
          </Link>
        </Button>
        {view ? (
          <>
            <header className="space-y-2">
              <p className="text-sm text-muted-foreground">You are coaching {view.learner}</p>
              <h2 className="text-2xl font-bold tracking-tight break-words">{view.goal}</h2>
              <p className="text-sm text-muted-foreground break-words">{view.field}</p>
              <p className="text-sm">
                {ticked} of {points.length} checkpoints ticked by {view.learner}. You have confirmed {confirmed}.
              </p>
              <a href="#your-comment" className="inline-flex min-h-11 items-center text-sm font-medium underline underline-offset-4 lg:hidden">
                Write a comment
              </a>
            </header>
            <SharedPath view={view} />
          </>
        ) : (
          <div role="alert" className="rounded-xl border bg-card p-4">
            <h2 className="font-semibold">{NO_ACCESS}</h2>
          </div>
        )}
      </div>
      </MyPathFrame>
    </>
  );
}
