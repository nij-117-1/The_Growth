import type { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { ListenBack } from "@/features/practice/listen-back/ListenBack";

export const metadata: Metadata = { title: "Listen and Play Back", description: "Hold on to what someone said, and answer what they meant." };

export default function Page() {
  return (
    <div className="mx-auto w-full max-w-5xl space-y-4">
      <SetPageTitle title="Listen and Play Back" />
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">Listen and Play Back</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">Hold on to what someone said, and answer what they meant.</p>
      </header>
      <ListenBack />
    </div>
  );
}
