// src/features/navigation/components/SkillBadge.tsx
/**
 * "Skill <name>" under the page name on phones, where the skill picker sits in the drawer.
 * From md up the picker in the bar shows it. App pages only; "General" when none is chosen.
 */
"use client";

import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import type { MasterSubjectsState } from "@/features/master-subject/types";
import { categoryOf } from "../lib/category-nav";

export function SkillBadge({ subjects, className }: { subjects: MasterSubjectsState; className?: string }) {
  const pathname = usePathname();
  if (!categoryOf(pathname)) return null;
  const active = subjects.subjects.find((subject) => subject.id === subjects.activeId);
  const name = active?.name ?? "General";
  return (
    <span
      title={`The skill this page belongs to: ${name}`}
      className={cn("max-w-full min-w-0 items-center gap-1.5 whitespace-nowrap", className)}
    >
      <span className="text-muted-foreground">Skill</span>
      <strong className="truncate font-semibold text-foreground">{name}</strong>
    </span>
  );
}
