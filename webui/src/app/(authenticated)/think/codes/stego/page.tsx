import type { Metadata } from "next";
import { connection } from "next/server";
import { CodesFrame } from "@/features/gym/codes/components/CodesFrame";
import { StegoLab } from "@/features/gym/stego/components/StegoLab";
import { buildFindDrill } from "@/features/gym/stego/lib/drill";
import { listSets } from "@/features/gym/stego/lib/store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const metadata: Metadata = {
  title: "Steganography Lab | Codes",
  description: "Train hidden messages: hide text or pictures yourself, then find the ones other people hid.",
};

export default async function StegoLabPage() {
  // The drill is random, so it is built once here; building it in the browser too broke hydration.
  await connection();
  const { username } = await validateIdentity();
  const scope = await getMasterSubjectScope(username);
  const sets = await listSets(username, scope).catch((error) => {
    console.error("[stego] record could not be read:", error);
    return [];
  });
  return (
    <>
      <SetPageTitle title="Codes" />
      <CodesFrame mode="stego" description={metadata.description ?? ""}>
        {/* Keyed by subject, so a switch does not keep the other subject's record on screen. */}
        <StegoLab key={scope.activeId ?? "none"} initialDrill={buildFindDrill(8)} initialSets={sets} />
      </CodesFrame>
    </>
  );
}
