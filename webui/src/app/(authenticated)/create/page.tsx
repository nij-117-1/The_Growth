import type { Metadata } from "next";
import { CreateHub } from "@/features/gym/create/components/CreateHub";
import { readTries } from "@/features/gym/create/lib/store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const metadata: Metadata = { title: "Create | Mind Gym" };

export default async function CreatePage() {
  const { username } = await validateIdentity();
  const tries = await readTries(username);
  return (
    <>
      <SetPageTitle title="" />
      <CreateHub tries={tries} />
    </>
  );
}
