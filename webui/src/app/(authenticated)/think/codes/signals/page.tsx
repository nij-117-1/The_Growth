import type { Metadata } from "next";
import { SignalDesk } from "@/features/gym/codes/components/SignalDesk";
import { readCodeProgress, readSignalRecord } from "@/features/gym/codes/lib/store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const metadata: Metadata = { title: "Signal Desk | Mind Gym" };

export default async function SignalDeskPage() {
  const { username } = await validateIdentity();
  const [progress, record] = await Promise.all([readCodeProgress(username), readSignalRecord(username)]);
  return (
    <>
      <SetPageTitle title="" />
      <SignalDesk username={username} level={record.recent?.at(-1)?.level ?? progress.level} initial={record} />
    </>
  );
}
