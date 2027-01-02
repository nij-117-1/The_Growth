import type { Metadata } from "next";
import { TasksFrame } from "@/features/tasks/tasks-app/components/TasksFrame";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { RemindersPage } from "@/features/tools/reminders/components/RemindersPage";
import { normalizeLog, REMINDER_LOG_NAMESPACE } from "@/features/tools/reminders/lib/log";
import { normalizeReminders, REMINDERS_NAMESPACE } from "@/features/tools/reminders/lib/validate";
import { readUserData } from "@/features/user-data/lib/user-data-store";

export const metadata: Metadata = {
  title: "Reminders | Tasks",
  description: "Get nudged to repeat a small habit, only in the hours and on the days you choose.",
};

export default async function TaskRemindersRoutePage() {
  const identity = await validateIdentity();
  const [stored, storedLog] = await Promise.all([
    readUserData<unknown>(identity.username, REMINDERS_NAMESPACE, []),
    readUserData<unknown>(identity.username, REMINDER_LOG_NAMESPACE, []),
  ]);

  return (
    <TasksFrame mode="reminders" description={metadata.description ?? ""}>
      <SetPageTitle title="Tasks" />
      <RemindersPage
        initialReminders={normalizeReminders(stored)}
        initialLog={normalizeLog(storedLog)}
        owner={identity.username}
      />
    </TasksFrame>
  );
}
