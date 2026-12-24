// src/app/(authenticated)/tasks/promise-land/page.tsx
/**
 * Promise Land route. The server loads this user's goals and promises, and passes them to the
 * client page. The owner comes from validateIdentity(), never from the URL.
 */
import type { Metadata } from "next";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { PromiseLandPage } from "@/features/promise-land/components/PromiseLandPage";
import { normalizePromises, PROMISE_NAMESPACE, sortPromises } from "@/features/promise-land/lib/promises";
import { readUserData } from "@/features/user-data/lib/user-data-store";
import { dateKey } from "@/features/tools/tasks/lib/dates";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Promise Land | Tasks",
  description: "Write your goals and promises to yourself, and draw one at random when you need focus.",
};

export default async function PromiseLandRoute() {
  const identity = await validateIdentity();
  const stored = await readUserData<{ items?: unknown }>(identity.username, PROMISE_NAMESPACE, { items: [] });
  const items = sortPromises(normalizePromises(stored.items));
  const today = dateKey(new Date());

  return (
    <div className="mx-auto w-full max-w-6xl">
      <SetPageTitle title="Promise Land" />
      <PromiseLandPage initialItems={items} today={today} />
    </div>
  );
}
