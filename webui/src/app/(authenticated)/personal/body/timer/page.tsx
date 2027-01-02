import type { Metadata } from "next";
import { BodyFrame } from "@/features/personal/body/components/BodyFrame";
import { IntervalTimer } from "@/features/body/components/IntervalTimer";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

const DESCRIPTION = "Timers: run a short exercise routine with work and rest phases, then log the minutes to your body record.";

export const metadata: Metadata = { title: "Timers | Body", description: DESCRIPTION };

export default async function TimerPage({ searchParams }: { searchParams: Promise<{ preset?: string }> }) {
  await validateIdentity();
  const { preset } = await searchParams;
  return (
    <>
      <SetPageTitle title="Body" />
      <BodyFrame mode="timer" description={DESCRIPTION}>
        <IntervalTimer key={preset} initialId={preset ?? ""} />
      </BodyFrame>
    </>
  );
}
