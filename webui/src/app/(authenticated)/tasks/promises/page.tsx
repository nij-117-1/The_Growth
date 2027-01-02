import type { Metadata } from "next";
import { Promises } from "@/features/people/components/Promises";
import { promises } from "@/features/people/lib/store";
import { PromisesSwitch } from "@/features/personal/promises/components/PromisesSwitch";
import { TasksFrame } from "@/features/tasks/tasks-app/components/TasksFrame";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { dateKey } from "@/features/tools/tasks/lib/dates";

export const metadata: Metadata = {
  title: "To other people | Promises",
  description: "Write down what you promised people and look back once a week.",
};

export default async function Page() {
  const { username } = await validateIdentity();
  const items = await promises.read(username);
  return (
    <TasksFrame mode="promises" description={metadata.description ?? ""}>
      <SetPageTitle title="Promises" />
      <div className="w-full space-y-4">
        <PromisesSwitch mode="others" />
        <Promises initial={items} today={dateKey(new Date())} />
      </div>
    </TasksFrame>
  );
}
