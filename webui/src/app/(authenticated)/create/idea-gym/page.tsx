import type { Metadata } from "next";
import { CreativeExercisesFrame } from "@/features/create/creative-exercises/components/CreativeExercisesFrame";
import { IdeaGym } from "@/features/gym/create/components/IdeaGym";
import { summarizeRounds } from "@/features/gym/create/lib/history";
import { readAttempts } from "@/features/gym/lib/store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

const ID = "create-idea-gym";
const DESCRIPTION = "List lots of ideas first, judge them later. Set a countdown, list ideas, then pick one and make it better.";

export const metadata: Metadata = {
  title: "Idea Gym | Creative Exercises",
  description: DESCRIPTION,
};

export default async function IdeaGymPage() {
  const { username } = await validateIdentity();
  // A failed read shows an error in the history panel; the round itself still works.
  const attempts = await readAttempts(username).then(
    (list) => ({ list, failed: false }),
    () => ({ list: [], failed: true }),
  );
  return (
    <>
      <SetPageTitle title="Creative Exercises" />
      <CreativeExercisesFrame mode="idea-gym" description={DESCRIPTION}>
        <IdeaGym rounds={summarizeRounds(attempts.list, ID)} historyFailed={attempts.failed} />
      </CreativeExercisesFrame>
    </>
  );
}
