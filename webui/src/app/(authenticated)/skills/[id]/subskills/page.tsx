// src/app/(authenticated)/skills/[id]/subskills/page.tsx
/** Subskills of one skill: stage, history, and the actions in GAME_RULES.md. Another person's skill is "not found". */
import { notFound } from "next/navigation";
import { Metadata } from "next";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SubskillsPage } from "@/features/system/subskills/components/subskills-page";
import { readSkillContext } from "@/features/system/subskills/lib/store";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { UserFacingError } from "@/lib/action-result";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Subskills",
  description: "The parts of one skill, each with its own stage.",
};

export default async function SubskillsRoute({ params }: { params: Promise<{ id: string }> }) {
  const identity = await validateIdentity();
  const { id } = await params;
  let context;
  try {
    context = await readSkillContext(identity.username, id);
  } catch (error) {
    if (error instanceof UserFacingError) notFound();
    throw error;
  }
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="mx-auto w-full max-w-4xl">
      <SetPageTitle title={`Subskills: ${context.skill.name}`} />
      <SubskillsPage context={context} today={today} />
    </div>
  );
}
