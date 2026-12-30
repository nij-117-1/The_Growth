// src/features/linguistic/language-profiles/components/PhoneToolList.tsx
/**
 * The Linguistic hub's tool directory on phones: one short row per tool. Sections with a single
 * tool share the first list; larger sections keep their heading. Server-compatible (no hooks).
 */
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { ToolSection } from "@/features/learning/lib/tool-section";
import { cn } from "@/lib/utils";

export function PhoneToolList({ sections }: { sections: ToolSection[] }) {
  const groups = [
    { id: "single", label: undefined, tools: sections.filter((s) => s.tools.length === 1).flatMap((s) => s.tools) },
    ...sections.filter((s) => s.tools.length > 1),
  ];

  return (
    <div className="space-y-4 md:hidden">
      {groups.map((group) => (
        <div key={group.id} className="space-y-2">
          {group.label && <h3 className="text-sm font-semibold text-muted-foreground">{group.label}</h3>}
          <ul className="divide-y rounded-lg border bg-card">
            {group.tools.map((tool) => (
              <li key={tool.href}>
                <Link
                  href={tool.href}
                  className="flex min-h-16 items-center gap-3 rounded-lg px-3 py-2 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset active:bg-muted"
                >
                  <span
                    aria-hidden
                    className={cn("flex size-10 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br", tool.accent)}
                  >
                    <tool.icon className="size-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium">{tool.title}</span>
                    <span className="line-clamp-2 text-xs text-muted-foreground">{tool.description}</span>
                  </span>
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
