// Adopted design (design-lab, 2026-12-30). Differs on purpose: status first (invitations to you and each coach's progress come before the invite form), the invite form folds away once you already have a coach, each coach has a progress bar and a count of new comments, and phones show the same order as the desktop columns. Same actions, same access rules.
import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { Coaching } from "@/features/path/coach/components/Coaching";
import { InviteForm } from "@/features/path/coach/components/InviteForm";
import { MyCoaches, type MyCoach } from "@/features/path/coach/components/MyCoaches";
import { ReportPanel } from "@/features/path/coach/components/ReportPanel";
import { toReport } from "@/features/path/coach/lib/report";
import { coachProgress } from "@/features/path/coach/lib/progress";
import { isConfirmed, isExpired, measuresFor } from "@/features/path/coach/lib/rules";
import { coachService, readCoachDoc } from "@/features/path/coach/lib/store";
import { activePath } from "@/features/path/lib/paths";
import { readPaths, readScores } from "@/features/path/lib/store";
import { MyPathFrame } from "@/features/path/my-path/components/MyPathFrame";
import { formatDate } from "@/features/path/scores/lib/values";

export const dynamic = "force-dynamic";

const DESCRIPTION =
  "Coach circle lets someone you trust follow one of your paths. They can look, comment and confirm, never change it. Map shows your stages and what you have ticked.";

export const metadata: Metadata = {
  title: "Coach circle | My Path",
  description: "Invite someone you trust to follow one of your paths. They can look, comment and confirm, never change it.",
};

export default async function CoachCirclePage() {
  const { username } = await validateIdentity();
  const [paths, scores, doc, coaching] = await Promise.all([
    readPaths(username),
    readScores(username),
    readCoachDoc(username),
    coachService.coaching(username),
  ]);
  const now = new Date().toISOString();
  const active = activePath(paths);

  const mine: MyCoach[] = doc.grants.toReversed().map((grant) => {
    const path = paths.paths.find((item) => item.id === grant.pathId);
    return {
      grantId: grant.id,
      coach: grant.coach,
      goal: path?.goal ?? "A path you have deleted",
      state: isExpired(grant, now) ? "expired" : grant.status,
      shareScores: grant.shareScores,
      confirmed: (path?.stages.flatMap((stage) => stage.checkpoints) ?? []).filter((point) => isConfirmed(grant, point)).map((point) => point.text),
      comments: grant.comments.map(({ id, text, at }) => ({ id, text, day: formatDate(at.slice(0, 10)) })),
      progress: coachProgress(grant, path, now),
    };
  });

  const reports = paths.paths.map((path) => ({
    pathId: path.id,
    goal: path.goal,
    plain: toReport(path, doc.grants, null, now.slice(0, 10)),
    withResults: toReport(path, doc.grants, measuresFor(path.id, scores), now.slice(0, 10)),
  }));

  const invitations = coaching.some((item) => item.status === "pending");
  const hasCoaches = mine.length > 0;

  const banner = invitations && (
    <p role="status" className="rounded-lg border border-primary/40 bg-primary/5 p-3 text-sm font-medium">
      You have an invitation to coach.{" "}
      <a href="#coaching" className="inline-flex min-h-11 items-center underline underline-offset-4">
        See it
      </a>
    </p>
  );

  return (
    <>
      <SetPageTitle title="My Path" />
      <MyPathFrame mode="coach" description={DESCRIPTION}>
      <div className="w-full space-y-4">
        <header className="space-y-1">
          <p className="text-sm text-muted-foreground">
            Let someone you trust follow one of your paths. They can look, comment and confirm, never change it.
          </p>
        </header>
        {banner}

        {!active && (
          <>
            <div className="space-y-3 rounded-xl border bg-card p-4">
              <p className="font-semibold">First make a path, then invite a coach to follow it.</p>
              <p className="text-sm text-muted-foreground">For example: “Run 800 m at national level”.</p>
              <p className="text-sm text-muted-foreground">A coach sees only that path: its goal, stages and checkpoints, and any results you choose to share.</p>
              <Button asChild className="min-h-11">
                <Link href="/path/map">Make your path</Link>
              </Button>
            </div>
            <Coaching items={coaching} />
            {hasCoaches && <MyCoaches items={mine} />}
          </>
        )}

        {/* Phone: one column in this order. Desktop: main column on the left, actions on the right. */}
        {active && hasCoaches && (
          <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
            <div className="min-w-0 space-y-4">
              <Coaching items={coaching} />
              <MyCoaches items={mine} />
            </div>
            <div className="min-w-0 space-y-4">
              <InviteForm paths={paths.paths.map(({ id, goal }) => ({ id, goal }))} activeId={active.id} collapsible />
              <ReportPanel reports={reports} activeId={active.id} />
            </div>
          </div>
        )}

        {active && !hasCoaches && (
          <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
            <div className="min-w-0 space-y-4">
              <Coaching items={coaching} />
              <InviteForm paths={paths.paths.map(({ id, goal }) => ({ id, goal }))} activeId={active.id} />
            </div>
            <div className="min-w-0 space-y-4">
              <ReportPanel reports={reports} activeId={active.id} />
            </div>
          </div>
        )}
      </div>
      </MyPathFrame>
    </>
  );
}
