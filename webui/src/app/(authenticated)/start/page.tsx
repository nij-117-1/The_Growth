// Adopted design (design-lab, 2026-12-30). Differs on purpose: the saved kind of field is shown in the form (it was always reset to "Any other field"), the success state points to today's training, and the form says what saving changes. Same access check and the same shared goal.
import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { GoalSetup } from "@/features/goal/components/GoalSetup";
import { readSharedGoal } from "@/features/goal/lib/goal";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Start here" };

export default async function StartPage() {
  const { username } = await validateIdentity();
  let failed = false;
  const current = await readSharedGoal(username).catch((error) => {
    console.error("[start] Could not read the goal:", error);
    failed = true;
    return null;
  });

  return (
    <>
      <SetPageTitle title="" />
      <div className="mx-auto w-full max-w-2xl space-y-4">
        <header className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">Start here</h1>
          <p className="text-sm text-muted-foreground">
            Say your goal once. My Path, your AI tools and Mind Gym use it. It takes about two minutes to get going.
          </p>
        </header>
        {failed && (
          <p role="alert" className="text-sm text-destructive">
            Your saved goal could not be loaded. Nothing was changed.
          </p>
        )}
        <GoalSetup current={current} />
        <Button asChild variant="ghost" className="min-h-11">
          <Link href="/dashboard">{current ? "Go to the dashboard" : "Skip for now"}</Link>
        </Button>
      </div>
    </>
  );
}
