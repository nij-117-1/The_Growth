import type { Metadata } from "next";
import { CreativeExercisesFrame } from "@/features/create/creative-exercises/components/CreativeExercisesFrame";
import { CreateHub } from "@/features/gym/create/components/CreateHub";
import { readTries } from "@/features/gym/create/lib/store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

const DESCRIPTION = "Short creative exercises for having ideas and making things. Pick one to start. Rough ideas are welcome.";

export const metadata: Metadata = {
  title: "Exercises | Creative Exercises",
  description: DESCRIPTION,
};

export default async function CreatePage() {
  const { username } = await validateIdentity();
  const tries = await readTries(username);
  return (
    <>
      <SetPageTitle title="Creative Exercises" />
      <CreativeExercisesFrame mode="exercises" description={DESCRIPTION}>
        <CreateHub tries={tries} />
      </CreativeExercisesFrame>
    </>
  );
}
