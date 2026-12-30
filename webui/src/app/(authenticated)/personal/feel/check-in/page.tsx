import type { Metadata } from "next";
import { CheckIn } from "@/features/gym/feel/components/CheckIn";
import { readCheckIns } from "@/features/gym/feel/lib/store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const metadata: Metadata = { title: "Emotion Check-in | Feeling Exercises" };

export default async function CheckInPage() {
  const identity = await validateIdentity();
  const history = await readCheckIns(identity.username);
  const asOf = new Date().toISOString();
  return (
    <>
      <SetPageTitle title="" />
      <CheckIn initial={history} asOf={asOf} />
    </>
  );
}
