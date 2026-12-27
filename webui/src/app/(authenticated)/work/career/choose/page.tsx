import type { Metadata } from "next";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { CareerShell } from "@/features/career/components/CareerShell";
import { Chooser } from "@/features/career/components/Chooser";

export const metadata: Metadata = { title: "Choose a skill" };

export default async function ChooseSkillPage() {
  await validateIdentity();
  return (
    <CareerShell here="/work/career/choose" title="Choose a skill" intro="Not sure what to learn? Try one thing for a week before you commit. Nothing is saved.">
      <Chooser />
    </CareerShell>
  );
}
