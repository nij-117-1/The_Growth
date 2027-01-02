import type { Metadata } from "next";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { Chooser } from "@/features/career/components/Chooser";
import { CareerFrame } from "@/features/work/career/components/CareerFrame";

const description = "Not sure what to learn? Try one thing for a week before you commit. Nothing is saved.";
export const metadata: Metadata = { title: "Choose a skill | Career", description };

export default async function ChooseSkillPage() {
  await validateIdentity();
  return (
    <>
      <SetPageTitle title="Career" />
      <CareerFrame mode="choose" description={description}>
        <Chooser />
      </CareerFrame>
    </>
  );
}
