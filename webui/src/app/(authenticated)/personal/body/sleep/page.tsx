import type { Metadata } from "next";
import { BodyFrame } from "@/features/personal/body/components/BodyFrame";
import { SleepCoach } from "@/features/body/components/SleepCoach";
import { readBody } from "@/features/body/lib/store";
import { DeviceDaySync } from "@/features/device-day/DeviceDaySync";
import { getDeviceDay } from "@/features/device-day/server";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const dynamic = "force-dynamic";

const DESCRIPTION = "Sleep: log each night, see the last four weeks, and keep regular bedtime and wake times with a wind-down routine.";

export const metadata: Metadata = { title: "Sleep | Body", description: DESCRIPTION };

export default async function SleepPage() {
  const { username } = await validateIdentity();
  const today = await getDeviceDay();
  const doc = await readBody(username);
  return (
    <>
      <SetPageTitle title="Body" />
      <DeviceDaySync day={today} />
      <BodyFrame mode="sleep" description={DESCRIPTION}>
        <SleepCoach key={today} initial={doc} today={today} />
      </BodyFrame>
    </>
  );
}
