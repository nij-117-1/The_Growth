import type { Metadata } from "next";
import { BodyFrame } from "@/features/personal/body/components/BodyFrame";
import { BodyHome } from "@/features/body/components/BodyHome";
import { readBody } from "@/features/body/lib/store";
import { DeviceDaySync } from "@/features/device-day/DeviceDaySync";
import { getDeviceDay } from "@/features/device-day/server";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { readDayLogs } from "@/features/path/lib/store";
import { bodyToday } from "@/features/path/today/lib/plan";

export const dynamic = "force-dynamic";

const DESCRIPTION = "Basics: today's sleep, water, food and movement, logged one small step at a time.";

export const metadata: Metadata = { title: "Basics | Body", description: DESCRIPTION };

export default async function BodyPage() {
  const { username } = await validateIdentity();
  const today = await getDeviceDay();
  // A failed read goes to the error page, so unreadable data never looks empty.
  const [doc, logs] = await Promise.all([readBody(username), readDayLogs(username)]);
  return (
    <>
      <SetPageTitle title="Body" />
      <DeviceDaySync day={today} />
      <BodyFrame mode="basics" description={DESCRIPTION}>
        <BodyHome key={today} initial={doc} today={today} level={bodyToday(logs, today).level} />
      </BodyFrame>
    </>
  );
}
