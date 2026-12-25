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

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Coaching | My Path" };

export default async function SharedPathPage({ searchParams }: { searchParams: Promise<{ learner?: string | string[]; path?: string | string[] }> }) {
  const { username } = await validateIdentity();
  const query = await searchParams;
  const learner = UsernameSchema.safeParse(query.learner);
  const pathId = IdSchema.safeParse(query.path);
  const view = learner.success && pathId.success ? await coachService.view(username, learner.data, pathId.data) : null;

  return (
    <>
      <SetPageTitle title="" />
      <div className="mx-auto w-full max-w-6xl space-y-4">
        <Button asChild variant="ghost" className="min-h-11">
          <Link href="/path/coach">
            <ArrowLeft aria-hidden /> Coach circle
          </Link>
        </Button>
        {view ? (
          <>
            <header className="space-y-1">
              <p className="text-sm text-muted-foreground">You are coaching {view.learner}</p>
              <h1 className="text-2xl font-bold tracking-tight break-words">{view.goal}</h1>
              <p className="text-sm text-muted-foreground break-words">{view.field}</p>
            </header>
            <SharedPath view={view} />
          </>
        ) : (
          <div role="alert" className="rounded-xl border bg-card p-4">
            <h1 className="font-semibold">{NO_ACCESS}</h1>
          </div>
        )}
      </div>
    </>
  );
}
