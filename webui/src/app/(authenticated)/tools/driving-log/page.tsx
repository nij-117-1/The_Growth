import type { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { dateKey } from "@/features/tools/tasks/lib/dates";
import { DrivingLog } from "@/features/practical/driving/DrivingLog";
import { listDrivesAction } from "@/features/practical/driving/actions";

export const metadata: Metadata = { title: "Driving practice log | Tools", description: "Record supervised driving practice." };

export default async function Page() {
  const drives = await listDrivesAction();
  return (
    <>
      <SetPageTitle title="" />
      <DrivingLog initial={drives} today={dateKey(new Date())} />
    </>
  );
}
