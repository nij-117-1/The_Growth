// Adopted design (design-lab, 2026-12-30). Differs on purpose: each studio card shows a real task for today ("Try today"), not only a blurb, so the choice is made with an example in view; the any-field box is a plain card, not a heavy frame, so the studios are the first thing read.
import type { Metadata } from "next";
import { FieldForm } from "@/features/gym/studio/components/FieldForm";
import { ToolCards } from "@/features/gym/studio/components/ToolCards";
import { drillForDay } from "@/features/gym/studio/lib/daily-drill";
import { STUDIOS } from "@/features/gym/studio/studios";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { dateKey } from "@/features/tools/tasks/lib/dates";

export const metadata: Metadata = { title: "Studio | Mind Gym" };

export default function StudioPage() {
  // Read on the server and passed down, so the markup does not depend on the client's clock.
  const today = dateKey(new Date());
  const items = STUDIOS.map((studio) => ({
    title: studio.name,
    blurb: studio.blurb,
    href: `/create/studio/${studio.slug}`,
    example: drillForDay(studio.drills, today) ?? undefined,
  }));
  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <SetPageTitle title="" />
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">Craft Studios</h1>
        <p className="text-sm text-muted-foreground">Pick what you want to practise. Each studio gives you a task for today and the tools for it.</p>
      </header>
      <section aria-label="Any other field" className="rounded-xl border bg-card p-4">
        <FieldForm openTools />
      </section>
      <section aria-labelledby="studios" className="space-y-3">
        <h2 id="studios" className="text-lg font-semibold">Studios</h2>
        <ToolCards items={items} />
      </section>
    </div>
  );
}
