import type { Metadata } from "next";
import { CheckIn } from "@/features/gym/check/components/CheckIn";
import { readChecks } from "@/features/gym/check/lib/store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const metadata: Metadata = { title: "Brain check-in | Test yourself" };

export default async function CheckPage() {
  const { username } = await validateIdentity();
  const history = await readChecks(username);
  return (
    <>
      <SetPageTitle title="" />
      <CheckIn initial={history} />
    </>
  );
}
