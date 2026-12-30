import type { Metadata } from "next";
import Link from "next/link";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { BiasInoculatorPage } from "@/features/practice/bias-inoculator/components/pages/BiasInoculatorPage";
import { listRounds } from "@/features/practice/bias-inoculator/lib/store";

export const metadata: Metadata = { title: "Bias Trainer | Mind Gym" };

export default async function BiasPage() {
  const { username } = await validateIdentity();
  const scope = await getMasterSubjectScope(username);
  // A record that cannot be read must not stop the person training.
  const rounds = await listRounds(username, scope).catch((error: unknown) => {
    console.error("[bias] record could not be read:", error);
    return null;
  });
  return (
    <>
      <SetPageTitle title="" />
      <nav aria-label="Back" className="text-sm">
        <Link href="/think" className="inline-flex min-h-11 items-center rounded text-muted-foreground underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring sm:min-h-6">
          ← Think
        </Link>
      </nav>
      <BiasInoculatorPage key={scope.activeId ?? ""} initialRounds={rounds} />
    </>
  );
}
