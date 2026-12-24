// src/features/learning/components/ToolsDirectory.tsx
/**
 * Directory of every tool in an area, grouped exactly like that area's sidebar.
 * Pass the area's sections (see the *-sections.ts files). A jump bar at the top links
 * to each group, which helps on phones and laptops.
 */
import Link from "next/link";
import { ToolsCardGrid } from "@/features/learning/components/ToolsCardGrid";
import { ToolsJumpBar } from "@/features/learning/components/ToolsJumpBar";
import type { ToolSection } from "@/features/learning/lib/tool-section";

function toolCountLabel(count: number) {
  return count === 1 ? "1 tool" : `${count} tools`;
}

function SectionBlock({ section, compactOnPhone }: { section: ToolSection; compactOnPhone: boolean }) {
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
                className="inline-flex min-h-11 items-center font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:min-h-0"
              >
                {hub.label} →
              </Link>
            ))}
            <span className="text-muted-foreground">{toolCountLabel(section.tools.length)}</span>
          </div>
        </div>
      )}
      <ToolsCardGrid tools={section.tools} compactOnPhone={compactOnPhone} />
    </section>
  );
}

export function ToolsDirectory({ sections, compactOnPhone = false }: { sections: ToolSection[]; compactOnPhone?: boolean }) {
  const labelled = sections.filter((section) => section.label);

  return (
    <div className="space-y-8">
      {labelled.length > 1 && (
        <ToolsJumpBar items={labelled.map((section) => ({ id: section.id, label: section.label ?? section.id }))} />
      )}

      {sections.map((section) => (
        <SectionBlock key={section.id} section={section} compactOnPhone={compactOnPhone} />
      ))}
    </div>
  );
}
