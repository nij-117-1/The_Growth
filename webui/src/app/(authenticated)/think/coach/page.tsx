import type { Metadata } from "next";
import { CoachApp } from "@/features/gym/coach/components/CoachApp";
import { readCoach } from "@/features/gym/coach/lib/store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Maths Coach | Mind Gym" };

export default async function CoachPage() {
  const { username } = await validateIdentity();
  const data = await readCoach(username);
  return (
    <>
      <SetPageTitle title="" />
      <CoachApp initial={data} />
    </>
  );
}
