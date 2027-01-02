// Adopted design (design-lab, 2026-12-30). Differs on purpose: the front page opens on the one-step feeling flow (feeling, strength, one two-minute action) and the person's own saved record, instead of a list of links; the 20 tools stay below as a directory.
import type { Metadata } from "next";
import Link from "next/link";
import { AppHub, type HubLink } from "@/features/gym/components/AppHub";
import { HowNow } from "@/features/gym/feel/components/HowNow";
import { PracticeLine } from "@/features/gym/feel/components/SafetyNote";
import { YourRecord } from "@/features/gym/feel/components/YourRecord";
import { readInner } from "@/features/gym/feel/lib/inner-store";
import { feelRecord } from "@/features/gym/feel/lib/record";
import { readCheckIns } from "@/features/gym/feel/lib/store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { FeelFrame } from "@/features/personal/feel/components/FeelFrame";

export const metadata: Metadata = {
  title: "Feel | Personal",
  description: "Steady yourself when stressed, pause, wait ten minutes, bounce back, check in and see your patterns.",
};

const extras: HubLink[] = [
  { title: "Stressed now", blurb: "Breathe, sort, pick one thing.", href: "/personal/feel/stress", group: "Steady yourself", minutes: 5 },
  { title: "Wait ten minutes", blurb: "Park an angry reply or an urge.", href: "/personal/feel/wait", group: "Steady yourself", minutes: 10 },
  { title: "Bounce back", blurb: "When something went wrong.", href: "/personal/feel/bounce-back", group: "Steady yourself", minutes: 5 },
  { title: "What helps me", blurb: "Your patterns and monthly self-rating.", href: "/personal/feel/patterns", group: "More tools" },
  { title: "Pause and breathe", blurb: "A short breathing timer, then reframe.", href: "/personal/feel/pause", group: "Steady yourself", minutes: 2 },
  { title: "Executive EQ Simulator", blurb: "Practise hard moments at work.", href: "/communicate/executive-eq", group: "More tools" },
  { title: "Negotiation Practice", blurb: "Practise reaching a fair deal.", href: "/communicate/negotiation", group: "More tools" },
  { title: "Confidence Builder", blurb: "Build confidence step by step.", href: "/communicate/confidence-builder", group: "More tools" },
  { title: "Reflection Journal", blurb: "Write and think about your day.", href: "/personal/motivation/reflect", group: "More tools" },
];

export default async function FeelPage() {
  const identity = await validateIdentity();
  const [inner, checkIns] = await Promise.all([readInner(identity.username), readCheckIns(identity.username)]);
  const record = feelRecord(checkIns, inner);
  return (
    <>
      <SetPageTitle title="Feel" />
      <FeelFrame
        mode="start"
        description="Tools for the moment a feeling is strong, and for seeing patterns over time. Check-ins, calm moments, notes and bounce-backs are saved to your account, not to a skill. None of these tools sends what you write to AI."
      >
        <AppHub app="feel" extras={extras} showTitle={false}>
          <HowNow />
          <YourRecord record={record} />
          <div className="space-y-2 text-sm">
            <Link
              href="/communicate/everyday-talk"
              className="inline-flex min-h-11 items-center rounded font-medium text-foreground underline underline-offset-4 focus-visible:ring-2 focus-visible:ring-ring"
            >
              Practise a conversation
            </Link>
            <p className="text-muted-foreground">
              Check-ins, calm moments, notes and bounce-backs are saved to your account, not to a skill. You see the same history under every skill. None of these tools sends what you write to AI.
            </p>
            <PracticeLine />
          </div>
        </AppHub>
      </FeelFrame>
    </>
  );
}
