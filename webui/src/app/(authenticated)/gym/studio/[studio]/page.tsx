import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { exercisesFor } from "@/features/gym/catalog";
import { FieldForm } from "@/features/gym/studio/components/FieldForm";
import { ToolCards } from "@/features/gym/studio/components/ToolCards";
import { ToolFrame } from "@/features/gym/studio/components/ToolFrame";
import { COMMON_TOOLS, commonId } from "@/features/gym/studio/exercises";
import { ANY_STUDIO, BROWSER_TOOLS, findStudio } from "@/features/gym/studio/studios";

type Props = { params: Promise<{ studio: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const studio = findStudio((await params).studio);
  return { title: studio ? `${studio.name} | Studio` : "Studio | Mind Gym" };
}

export default async function StudioToolsPage({ params }: Props) {
  const studio = findStudio((await params).studio);
  if (!studio) notFound();
  const any = studio.slug === ANY_STUDIO;
  const commonIds = new Set<string>(COMMON_TOOLS.map((tool) => commonId(studio.slug, tool.key)));
  const own = [
    ...BROWSER_TOOLS.filter((tool) => tool.studio === studio.slug).map((tool) => ({ title: tool.title, blurb: tool.blurb, href: `/gym/studio/${tool.slug}` })),
    ...exercisesFor("studio")
      .filter((e) => e.id.startsWith(`studio-${studio.slug}-`) && !commonIds.has(e.id))
      .map((e) => ({ title: e.title, blurb: e.blurb, href: `/gym/x/${e.id}`, minutes: e.minutes })),
  ];
  const common = COMMON_TOOLS.map((tool) => ({ title: tool.title, blurb: tool.blurb, href: `/gym/x/${commonId(studio.slug, tool.key)}`, minutes: tool.minutes }));
  return (
    <ToolFrame back="/gym/studio" backLabel="All studios" title={any ? "Your field" : studio.name} blurb="Pick one tool to start. AI-made tasks and feedback can be wrong." wide>
      {any && <FieldForm />}
      {own.length > 0 && (
        <section aria-labelledby="own-tools" className="space-y-3">
          <h2 id="own-tools" className="text-lg font-semibold">{studio.name} tools</h2>
          <ToolCards items={own} />
        </section>
      )}
      <section aria-labelledby="common-tools" className="space-y-3">
        <h2 id="common-tools" className="text-lg font-semibold">{any ? "Five tools for your field" : "Also for any craft"}</h2>
        <ToolCards items={common} />
      </section>
    </ToolFrame>
  );
}
