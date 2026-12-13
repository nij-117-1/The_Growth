import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { ChallengesPage } from "@/features/learning/challenges/components/ChallengesPage";

export default function ChallengesRoutePage() {
  return (
    <>
      <SetPageTitle title="Challenge Giver" />
      <ChallengesPage />
    </>
  );
}
