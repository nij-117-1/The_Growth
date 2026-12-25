import type { Metadata } from "next";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { AppHub, type HubLink } from "@/features/gym/components/AppHub";
import { HelpNow, PracticeLine } from "@/features/gym/feel/components/SafetyNote";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Feel | Mind Gym" };

const extras: HubLink[] = [
  { title: "Stressed now", blurb: "Breathe, sort, pick one thing.", href: "/gym/feel/stress", group: "Steady yourself", minutes: 5 },
  { title: "Wait ten minutes", blurb: "Park an angry reply or an urge.", href: "/gym/feel/wait", group: "Steady yourself", minutes: 10 },
  { title: "Bounce back", blurb: "When something went wrong.", href: "/gym/feel/bounce-back", group: "Steady yourself", minutes: 5 },
  { title: "What helps me", blurb: "Your patterns and monthly self-rating.", href: "/gym/feel/patterns", group: "More tools" },
  { title: "Inner-self skill steps", blurb: "Small real-life steps, one at a time.", href: "/skills", group: "More tools" },
  { title: "Pause and breathe", blurb: "A short breathing timer, then reframe.", href: "/gym/feel/pause", group: "Steady yourself", minutes: 2 },
  { title: "Executive EQ Simulator", blurb: "Practise hard moments at work.", href: "/practice/executive-eq", group: "More tools" },
  { title: "Negotiation Practice", blurb: "Practise reaching a fair deal.", href: "/practice/negotiation", group: "More tools" },
  { title: "Confidence Builder", blurb: "Build confidence step by step.", href: "/practice/confidence-builder", group: "More tools" },
  { title: "Reflection Journal", blurb: "Write and think about your day.", href: "/learning/motivation/reflect", group: "More tools" },
];

export default function FeelPage() {
  return (
    <>
      <SetPageTitle title="" />
      <AppHub app="feel" extras={extras}>
        <section aria-label="Start here" className="space-y-3 rounded-xl border bg-card p-4">
          <p className="font-medium">How are you feeling right now?</p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Link href="/gym/feel/check-in" className={cn(buttonVariants(), "h-11 sm:h-11")}>
              Check in
            </Link>
            <Link href="/gym/feel/talk" className={cn(buttonVariants({ variant: "outline" }), "h-11 sm:h-11")}>
              Practise a conversation
            </Link>
          </div>
          <HelpNow />
          <PracticeLine />
        </section>
      </AppHub>
    </>
  );
}
