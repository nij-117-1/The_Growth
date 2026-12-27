import type { Metadata } from "next";
import { IntervalTimer } from "@/features/body/components/IntervalTimer";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const metadata: Metadata = { title: "Exercise Timers | Body" };

export default async function TimerPage({ searchParams }: { searchParams: Promise<{ preset?: string }> }) {
  await validateIdentity();
  const { preset } = await searchParams;
  return (
    <>
      <SetPageTitle title="" />
      <IntervalTimer key={preset} initialId={preset ?? ""} />
    </>
  );
}
