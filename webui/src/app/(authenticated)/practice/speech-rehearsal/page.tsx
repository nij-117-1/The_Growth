import type { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SpeechRehearsal } from "@/features/practice/speech-rehearsal/components/SpeechRehearsal";

export const metadata: Metadata = { title: "Speech Rehearsal", description: "Say your talk out loud, listen back, change one thing, and go again." };

export default async function Page() {
  const { username } = await validateIdentity();
  return (
    <div className="mx-auto w-full max-w-5xl space-y-4">
      <SetPageTitle title="Speech Rehearsal" />
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">Speech Rehearsal</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">Say your talk out loud, listen back, change one thing, and go again.</p>
      </header>
      <SpeechRehearsal owner={username} />
    </div>
  );
}
