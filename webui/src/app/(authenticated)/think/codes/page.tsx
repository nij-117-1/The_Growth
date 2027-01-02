import type { Metadata } from "next";
import { Codebreaker } from "@/features/gym/codes/components/Codebreaker";
import { CodesFrame } from "@/features/gym/codes/components/CodesFrame";
import { readCodeProgress } from "@/features/gym/codes/lib/store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const metadata: Metadata = {
  title: "Codebreaker | Codes",
  description: "Train code reading: spot a concealed message, name the method, and decode it.",
};

export default async function CodebreakerPage() {
  const { username } = await validateIdentity();
  const progress = await readCodeProgress(username);
  return (
    <>
      <SetPageTitle title="Codes" />
      <CodesFrame mode="codebreaker" description={metadata.description ?? ""}>
        <Codebreaker username={username} initial={progress} />
      </CodesFrame>
    </>
  );
}
