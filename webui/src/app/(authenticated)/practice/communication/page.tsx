import type { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { CommunicationHome } from "@/features/practice/communication/Home";

export const metadata: Metadata = { title: "Communicate Better", description: "Pick one thing. Try it once, mark what you can already do, then take the next step." };

export default function Page() {
  return (
    <div className="mx-auto w-full max-w-5xl space-y-4">
      <SetPageTitle title="Communicate Better" />
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">Communicate Better</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">Pick one thing. Try it once, mark what you can already do, then take the next step.</p>
      </header>
      <CommunicationHome />
    </div>
  );
}
