import type { Metadata } from "next";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { CounterCountdownPage } from "@/features/tools/counters/components/CounterCountdownPage";
import { COUNTERS_NAMESPACE, normalizeCounterData } from "@/features/tools/counters/lib/counters";
import { readUserData } from "@/features/user-data/lib/user-data-store";

export const metadata: Metadata = {
  title: "Counter & Countdown | Tools",
  description: "Count toward a target, such as 8 glasses of water, or run a timed countdown with pause and reset.",
};

export default async function CounterCountdownRoutePage() {
  const identity = await validateIdentity();
  const stored = await readUserData<unknown>(identity.username, COUNTERS_NAMESPACE, null);

  return (
    <>
      <SetPageTitle title="Counter & Countdown" />
      <CounterCountdownPage initialData={normalizeCounterData(stored)} />
    </>
  );
}
