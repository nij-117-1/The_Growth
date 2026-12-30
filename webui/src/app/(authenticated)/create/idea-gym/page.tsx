import type { Metadata } from "next";
import { IdeaGym } from "@/features/gym/create/components/IdeaGym";
import { summarizeRounds } from "@/features/gym/create/lib/history";
import { readAttempts } from "@/features/gym/lib/store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const metadata: Metadata = { title: "Idea Gym | Mind Gym" };

const ID = "create-idea-gym";

export default async function IdeaGymPage() {
  const { username } = await validateIdentity();
  // A failed read shows an error in the history panel; the round itself still works.
  const attempts = await readAttempts(username).then(
    (list) => ({ list, failed: false }),
    () => ({ list: [], failed: true }),
  );
  return (
    <>
      <SetPageTitle title="" />
      <IdeaGym rounds={summarizeRounds(attempts.list, ID)} historyFailed={attempts.failed} />
    </>
  );
}
