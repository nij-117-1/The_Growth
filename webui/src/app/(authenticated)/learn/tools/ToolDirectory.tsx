// src/app/(authenticated)/learn/tools/ToolDirectory.tsx
/**
 * The finder's grouped list. Each group has a heading, its count, and its hub links. Tools are
 * compact rows: one column on phones, two from md. A "Jump to" list links the groups.
 * Rendered only by the Learning tools finder; the shared ToolsDirectory is left as it is for other areas.
 */
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { ToolSection } from "@/features/learning/lib/tool-section";

const toolCountLabel = (count: number) => (count === 1 ? "1 tool" : `${count} tools`);

export function ToolDirectory({ sections }: { sections: readonly ToolSection[] }) {
  const labelled = sections.filter((section) => section.label);

  return (
    <div className="space-y-8">
      {labelled.length > 1 && (
        <nav aria-label="Jump to a group" className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {labelled.map((section) => (
            <a
              key={section.id}
              href={`#${section.id}`}
              className="inline-flex min-h-11 items-center font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:min-h-0"
            >
              {section.label}
            </a>
          ))}
        </nav>
      )}

      {sections.map((section) => {
        const headingId = `${section.id}-heading`;
        return (
          <section
            key={section.id}
            id={section.id}
            aria-labelledby={section.label ? headingId : undefined}
            className="scroll-mt-44 space-y-3 md:scroll-mt-24"
          >
            {section.label && (
              <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1 border-b border-border pb-2">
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

            <ul className="grid gap-2 md:grid-cols-2">
              {section.tools.map((tool) => (
                <li key={tool.id}>
                  <Link
                    href={tool.href}
                    className="group flex min-h-11 items-start gap-3 rounded-xl border border-border bg-card p-3 transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:p-4"
                  >
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-primary">
                      <tool.icon aria-hidden className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <h3 className="font-semibold leading-snug">{tool.title}</h3>
                      <span className="mt-0.5 line-clamp-2 block text-sm text-muted-foreground">{tool.description}</span>
                    </span>
                    <ArrowRight
                      aria-hidden
                      className="mt-2.5 h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
