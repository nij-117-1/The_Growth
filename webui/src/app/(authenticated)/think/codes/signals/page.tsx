import type { Metadata } from "next";
import { CodesFrame } from "@/features/gym/codes/components/CodesFrame";
import { SignalDesk } from "@/features/gym/codes/components/SignalDesk";
import { readCodeProgress, readSignalRecord } from "@/features/gym/codes/lib/store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const metadata: Metadata = {
  title: "Signal Desk | Codes",
  description: "Train judgement: some messages hide a code. Flag those, pass the rest, and check your record.",
};

export default async function SignalDeskPage() {
  const { username } = await validateIdentity();
  const [progress, record] = await Promise.all([readCodeProgress(username), readSignalRecord(username)]);
  return (
    <>
      <SetPageTitle title="Codes" />
      <CodesFrame mode="signals" description={metadata.description ?? ""}>
        <SignalDesk username={username} level={record.recent?.at(-1)?.level ?? progress.level} initial={record} />
      </CodesFrame>
    </>
  );
}
