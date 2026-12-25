import type { Metadata } from "next";
import { BodyHome } from "@/features/body/components/BodyHome";
import { readBody } from "@/features/body/lib/store";
import { DeviceDaySync } from "@/features/device-day/DeviceDaySync";
import { getDeviceDay } from "@/features/device-day/server";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { readDayLogs } from "@/features/path/lib/store";
import { bodyToday } from "@/features/path/today/lib/plan";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Body" };

export default async function BodyPage() {
  const { username } = await validateIdentity();
  const today = await getDeviceDay();
  // A failed read goes to the error page, so unreadable data never looks empty.
  const [doc, logs] = await Promise.all([readBody(username), readDayLogs(username)]);
  return (
    <>
      <SetPageTitle title="" />
      <DeviceDaySync day={today} />
      <BodyHome key={today} initial={doc} today={today} level={bodyToday(logs, today).level} />
    </>
  );
}
