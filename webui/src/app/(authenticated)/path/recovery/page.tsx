import type { Metadata } from "next";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { readDayLogs } from "@/features/path/lib/store";
import { RecoveryApp } from "@/features/path/recovery/components/RecoveryApp";
import { readableLogs } from "@/features/path/recovery/lib/recovery";
import { dateKey } from "@/features/tools/tasks/lib/dates";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Body and recovery | My Path" };

export default async function RecoveryPage() {
  const { username } = await validateIdentity();
  // A failed read goes to error.tsx, so an unreadable log never looks empty.
  const logs = readableLogs(await readDayLogs(username));
  return (
    <>
      <SetPageTitle title="" />
      <RecoveryApp today={dateKey(new Date())} initial={logs} />
    </>
  );
}
