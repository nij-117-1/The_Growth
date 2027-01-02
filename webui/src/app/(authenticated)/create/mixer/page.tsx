import type { Metadata } from "next";
import { CreativeExercisesFrame } from "@/features/create/creative-exercises/components/CreativeExercisesFrame";
import { Mixer } from "@/features/gym/create/components/Mixer";
import { recentMixes } from "@/features/gym/create/lib/mixer-history";
import { readAttempts } from "@/features/gym/lib/store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

const DESCRIPTION = "Put two unrelated things together and see what comes out. Mix two new things, then try one idea in real life.";

export const metadata: Metadata = {
  title: "Idea Mixer | Creative Exercises",
  description: DESCRIPTION,
};

export default async function MixerPage() {
  const { username } = await validateIdentity();
  // A failed read shows an error in the history list; the mixer itself still works.
  const history = await readAttempts(username).then(
    (list) => ({ mixes: recentMixes(list), failed: false }),
    () => ({ mixes: [], failed: true }),
  );
  return (
    <>
      <SetPageTitle title="Creative Exercises" />
      <CreativeExercisesFrame mode="mixer" description={DESCRIPTION}>
        <Mixer recent={history.mixes} historyFailed={history.failed} />
      </CreativeExercisesFrame>
    </>
  );
}
