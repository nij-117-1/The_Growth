import type { Metadata } from "next";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { AppHub, type HubLink } from "@/features/gym/components/AppHub";
import { HelpNow, PracticeLine } from "@/features/gym/feel/components/SafetyNote";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Feeling Exercises | Wellbeing" };

const extras: HubLink[] = [
  { title: "Stressed now", blurb: "Breathe, sort, pick one thing.", href: "/wellbeing/feel/stress", group: "Steady yourself", minutes: 5 },
  { title: "Wait ten minutes", blurb: "Park an angry reply or an urge.", href: "/wellbeing/feel/wait", group: "Steady yourself", minutes: 10 },
  { title: "Bounce back", blurb: "When something went wrong.", href: "/wellbeing/feel/bounce-back", group: "Steady yourself", minutes: 5 },
  { title: "What helps me", blurb: "Your patterns and monthly self-rating.", href: "/wellbeing/feel/patterns", group: "More tools" },
  { title: "Pause and breathe", blurb: "A short breathing timer, then reframe.", href: "/wellbeing/feel/pause", group: "Steady yourself", minutes: 2 },
  { title: "Executive EQ Simulator", blurb: "Practise hard moments at work.", href: "/communicate/executive-eq", group: "More tools" },
  { title: "Negotiation Practice", blurb: "Practise reaching a fair deal.", href: "/communicate/negotiation", group: "More tools" },
  { title: "Confidence Builder", blurb: "Build confidence step by step.", href: "/communicate/confidence-builder", group: "More tools" },
  { title: "Reflection Journal", blurb: "Write and think about your day.", href: "/wellbeing/motivation/reflect", group: "More tools" },
];

export default function FeelPage() {
  return (
    <>
      <SetPageTitle title="" />
      <AppHub app="feel" extras={extras}>
        <section aria-label="Start here" className="space-y-3 rounded-xl border bg-card p-4">
          <p className="font-medium">How are you feeling right now?</p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Link href="/wellbeing/feel/check-in" className={cn(buttonVariants(), "h-11 sm:h-11")}>
              Check in
            </Link>
            <Link href="/communicate/everyday-talk" className={cn(buttonVariants({ variant: "outline" }), "h-11 sm:h-11")}>
              Practise a conversation
            </Link>
          </div>
          <HelpNow />
          <PracticeLine />
        </section>
        <p className="text-sm text-muted-foreground">
          Check-ins, calm moments, notes and bounce-backs are saved to your account, not to a skill. You see the same history under every skill. None of these tools sends what you write to AI.
        </p>
      </AppHub>
    </>
  );
}
