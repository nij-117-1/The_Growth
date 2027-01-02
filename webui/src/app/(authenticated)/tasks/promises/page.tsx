import type { Metadata } from "next";
import { loadPathOffer } from "@/features/growth/lib/path-data";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { PromiseLandPage } from "@/features/promise-land/components/PromiseLandPage";
import { normalizePromises, PROMISE_NAMESPACE, sortPromises } from "@/features/promise-land/lib/promises";
import { TasksFrame } from "@/features/tasks/tasks-app/components/TasksFrame";
import { readUserData } from "@/features/user-data/lib/user-data-store";
import { dateKey } from "@/features/tools/tasks/lib/dates";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Promises | Tasks",
  description: "Write your promises and goals, and draw one at random when you need focus.",
};

export default async function PromisesRoutePage() {
  const identity = await validateIdentity();
  const stored = await readUserData<{ items?: unknown }>(identity.username, PROMISE_NAMESPACE, { items: [] });
  const items = sortPromises(normalizePromises(stored.items));
  const path = await loadPathOffer(identity.username);
  const today = dateKey(new Date());

  return (
    <TasksFrame mode="promises" description={metadata.description ?? ""}>
      <SetPageTitle title="Promises" />
      <div className="w-full space-y-4">
        <PromiseLandPage initialItems={items} today={today} path={path} />
      </div>
    </TasksFrame>
  );
}
