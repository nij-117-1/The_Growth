import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { exercisesFor } from "@/features/gym/catalog";
import { FieldForm } from "@/features/gym/studio/components/FieldForm";
import { ToolCards } from "@/features/gym/studio/components/ToolCards";
import { COMMON_TOOLS, commonId } from "@/features/gym/studio/exercises";
import { TodayMusic } from "@/features/gym/studio/components/TodayMusic";
import { readStudioResults } from "@/features/gym/studio/data";
import { ANY_STUDIO, BROWSER_TOOLS, RELATED_TOOLS, findStudio } from "@/features/gym/studio/studios";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

type Props = { params: Promise<{ studio: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const studio = findStudio((await params).studio);
  return { title: studio ? `${studio.name} | Studio` : "Studio | Mind Gym" };
}

export default async function StudioToolsPage({ params }: Props) {
  const studio = findStudio((await params).studio);
  if (!studio) notFound();
  const any = studio.slug === ANY_STUDIO;
  const results = studio.slug === "music" ? await readStudioResults() : null;
  const related = RELATED_TOOLS[studio.slug];
  const commonIds = new Set<string>(COMMON_TOOLS.map((tool) => commonId(studio.slug, tool.key)));
  const own = [
    ...BROWSER_TOOLS.filter((tool) => tool.studio === studio.slug).map((tool) => ({ title: tool.title, blurb: tool.blurb, href: `/create/studio/${tool.slug}` })),
    ...exercisesFor("studio")
      .filter((e) => e.id.startsWith(`studio-${studio.slug}-`) && !commonIds.has(e.id))
      .map((e) => ({ title: e.title, blurb: e.blurb, href: `/gym/x/${e.id}`, minutes: e.minutes })),
  ];
  const common = COMMON_TOOLS.map((tool) => ({ title: tool.title, blurb: tool.blurb, href: `/gym/x/${commonId(studio.slug, tool.key)}`, minutes: tool.minutes }));
  return (
    <div className="mx-auto w-full max-w-6xl space-y-4">
      <SetPageTitle title="" />
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">{any ? "Your field" : studio.name}</h1>
        <p className="text-sm text-muted-foreground">Pick one tool to start. AI-made tasks and feedback can be wrong. What you write or upload goes to an AI model.</p>
      </header>
      <nav aria-label="Back" className="text-sm">
        <Link href="/create/studio" className="inline-flex min-h-11 items-center rounded text-muted-foreground underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring sm:min-h-6">
          ← All studios
        </Link>
      </nav>
      {any && <FieldForm />}
      {results && <TodayMusic history={{ rows: results.rows, today: results.today }} />}
      {own.length > 0 && (
        <section aria-labelledby="own-tools" className="space-y-3">
          <h2 id="own-tools" className="text-lg font-semibold">{studio.name} tools</h2>
          <ToolCards items={own} />
        </section>
      )}
      {related && (
        <section aria-labelledby="related-tools" className="space-y-3">
          <h2 id="related-tools" className="text-lg font-semibold">Elsewhere in the app</h2>
          <ToolCards items={related} />
        </section>
      )}
      <section aria-labelledby="common-tools" className="space-y-3">
        <h2 id="common-tools" className="text-lg font-semibold">{any ? "Five tools for your field" : "Also for any craft"}</h2>
        <ToolCards items={common} />
      </section>
    </div>
  );
}
