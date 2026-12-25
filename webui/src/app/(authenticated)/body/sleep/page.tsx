import type { Metadata } from "next";
import { SleepCoach } from "@/features/body/components/SleepCoach";
import { readBody } from "@/features/body/lib/store";
import { DeviceDaySync } from "@/features/device-day/DeviceDaySync";
import { getDeviceDay } from "@/features/device-day/server";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Sleep | Body" };

export default async function SleepPage() {
  const { username } = await validateIdentity();
  const today = await getDeviceDay();
  const doc = await readBody(username);
  return (
    <>
      <SetPageTitle title="" />
      <DeviceDaySync day={today} />
      <SleepCoach key={today} initial={doc} today={today} />
    </>
  );
}
