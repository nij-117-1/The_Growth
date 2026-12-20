import type { Metadata } from "next";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { RemindersPage } from "@/features/tools/reminders/components/RemindersPage";
import { normalizeReminders, REMINDERS_NAMESPACE } from "@/features/tools/reminders/lib/validate";
import { readUserData } from "@/features/user-data/lib/user-data-store";

export const metadata: Metadata = {
  title: "Reminders | Tasks",
  description: "Repeat reminders every few minutes, hours, or days, within your active hours and weekdays.",
};

export default async function TaskRemindersRoutePage() {
  const identity = await validateIdentity();
  const stored = await readUserData<unknown>(identity.username, REMINDERS_NAMESPACE, []);

  return (
    <>
      <SetPageTitle title="Reminders" />
      <RemindersPage initialReminders={normalizeReminders(stored)} />
    </>
  );
}
