// src/features/learning/components/ToolsDirectory.tsx
/**
 * Directory of every tool in an area, grouped exactly like that area's sidebar.
 * Pass the area's sections (see the *-sections.ts files). A jump bar at the top links
 * to each group, which helps on phones and laptops.
 */
import Link from "next/link";
import { ToolsCardGrid } from "@/features/learning/components/ToolsCardGrid";
import type { ToolSection } from "@/features/learning/lib/tool-section";

function toolCountLabel(count: number) {
  return count === 1 ? "1 tool" : `${count} tools`;
}

function SectionBlock({ section }: { section: ToolSection }) {
  const headingId = `${section.id}-heading`;

  return (
    <section id={section.id} aria-labelledby={section.label ? headingId : undefined} className="scroll-mt-24 space-y-4">
      {section.label && (
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2 border-b border-border pb-2">
          <h2 id={headingId} className="text-lg font-semibold">
            {section.label}
          </h2>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
            {section.hubs?.map((hub) => (
              <Link
                key={hub.href}
                href={hub.href}
                className="inline-flex min-h-11 items-center font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-0"
              >
                {hub.label} →
              </Link>
            ))}
            <span className="text-muted-foreground">{toolCountLabel(section.tools.length)}</span>
          </div>
        </div>
      )}
      <ToolsCardGrid tools={section.tools} />
    </section>
  );
}

export function ToolsDirectory({ sections }: { sections: ToolSection[] }) {
  const labelled = sections.filter((section) => section.label);

  return (
    <div className="space-y-8">
      {labelled.length > 1 && (
        <nav aria-label="Jump to a group" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {labelled.map((section) => (
            <a
              key={section.id}
              href={`#${section.id}`}
              className="inline-flex min-h-11 shrink-0 items-center rounded-full border border-border bg-background px-4 text-sm font-medium hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-9"
            >
              {section.label}
            </a>
          ))}
        </nav>
      )}

      {sections.map((section) => (
        <SectionBlock key={section.id} section={section} />
      ))}
    </div>
  );
}
