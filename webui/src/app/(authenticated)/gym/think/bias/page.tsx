import type { Metadata } from "next";
import Link from "next/link";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { BiasInoculatorPage } from "@/features/practice/bias-inoculator/components/pages/BiasInoculatorPage";

export const metadata: Metadata = { title: "Bias Trainer | Mind Gym" };

export default function BiasPage() {
  return (
    <>
      <SetPageTitle title="" />
      <nav aria-label="Back" className="text-sm">
        <Link href="/gym/think" className="inline-flex min-h-11 items-center rounded text-muted-foreground underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring sm:min-h-6">
          ← Think
        </Link>
      </nav>
      <BiasInoculatorPage />
    </>
  );
}
