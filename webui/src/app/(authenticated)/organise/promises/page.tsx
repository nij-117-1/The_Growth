import type { Metadata } from "next";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { Promises } from "@/features/people/components/Promises";
import { promises } from "@/features/people/lib/store";
import { dateKey } from "@/features/tools/tasks/lib/dates";

export const metadata: Metadata = { title: "Promises I made | Organise" };

export default async function Page() {
  const { username } = await validateIdentity();
  const items = await promises.read(username);
  return (
    <>
      <SetPageTitle title="" />
      <Promises initial={items} today={dateKey(new Date())} />
    </>
  );
}
