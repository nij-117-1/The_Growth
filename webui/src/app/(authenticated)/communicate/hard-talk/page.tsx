import type { Metadata } from "next";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { HardTalk } from "@/features/people/components/HardTalk";
import { plans } from "@/features/people/lib/store";
import { dateKey } from "@/features/tools/tasks/lib/dates";

export const metadata: Metadata = { title: "Hard conversation | Communicate" };

export default async function Page() {
  const { username } = await validateIdentity();
  const items = await plans.read(username);
  return (
    <>
      <SetPageTitle title="" />
      <HardTalk initial={items} today={dateKey(new Date())} />
    </>
  );
}
