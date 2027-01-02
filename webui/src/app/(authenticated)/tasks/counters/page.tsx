import type { Metadata } from "next";
import { TasksFrame } from "@/features/tasks/tasks-app/components/TasksFrame";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { CounterCountdownPage } from "@/features/tools/counters/components/CounterCountdownPage";
import { COUNTERS_NAMESPACE, normalizeCounterData } from "@/features/tools/counters/lib/counters";
import { readUserData } from "@/features/user-data/lib/user-data-store";

export const metadata: Metadata = {
  title: "Counters | Tasks",
  description: "Count toward a target and keep a streak, or time a block of work with a countdown.",
};

export default async function TaskCountersRoutePage() {
  const identity = await validateIdentity();
  const stored = await readUserData<unknown>(identity.username, COUNTERS_NAMESPACE, null);

  return (
    <TasksFrame mode="counters" description={metadata.description ?? ""}>
      <SetPageTitle title="Tasks" />
      <CounterCountdownPage initialData={normalizeCounterData(stored)} />
    </TasksFrame>
  );
}
