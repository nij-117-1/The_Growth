import type { Metadata } from "next";
import { BodyFrame } from "@/features/personal/body/components/BodyFrame";
import { DeviceDaySync } from "@/features/device-day/DeviceDaySync";
import { getDeviceDay } from "@/features/device-day/server";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { readDayLogs } from "@/features/path/lib/store";
import { RecoveryApp } from "@/features/path/recovery/components/RecoveryApp";
import { readableLogs } from "@/features/path/recovery/lib/recovery";

export const dynamic = "force-dynamic";

const DESCRIPTION = "Recovery: note how you slept and feel today, and see how hard to make the day's movement.";

export const metadata: Metadata = { title: "Recovery | Body", description: DESCRIPTION };

export default async function RecoveryPage() {
  const { username } = await validateIdentity();
  // A failed read goes to error.tsx, so an unreadable log never looks empty.
  const logs = readableLogs(await readDayLogs(username));
  const today = await getDeviceDay();
  return (
    <>
      <SetPageTitle title="Body" />
      <DeviceDaySync day={today} />
      <BodyFrame mode="recovery" description={DESCRIPTION}>
        <RecoveryApp key={today} today={today} initial={logs} />
      </BodyFrame>
    </>
  );
}
