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
