import type { Metadata } from "next";
import { FieldForm } from "@/features/gym/studio/components/FieldForm";
import { ToolCards } from "@/features/gym/studio/components/ToolCards";
import { STUDIOS } from "@/features/gym/studio/studios";
import { APP_INFO } from "@/features/gym/catalog";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const metadata: Metadata = { title: "Studio | Mind Gym" };

export default function StudioPage() {
  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <SetPageTitle title="" />
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">{APP_INFO.studio.title}</h1>
        <p className="text-sm text-muted-foreground">Pick what you want to practise.</p>
      </header>
      <section aria-label="Any other field" className="rounded-xl border-2 border-primary bg-card p-4">
        <FieldForm openTools />
      </section>
      <section aria-labelledby="studios" className="space-y-3">
        <h2 id="studios" className="text-lg font-semibold">Studios</h2>
        <ToolCards items={STUDIOS.map((studio) => ({ title: studio.name, blurb: studio.blurb, href: `/gym/studio/${studio.slug}` }))} />
      </section>
    </div>
  );
}
