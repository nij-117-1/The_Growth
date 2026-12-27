// src/features/navigation/components/SkillBadge.tsx
/**
 * "Skill: <name>" under the brand on app pages (the catalogue categories), so the user sees which
 * skill the page belongs to. It shows the active skill, or "General" when none is chosen. Pages
 * outside the catalogue (dashboard, settings, admin) show no badge. Read-only: the skill is chosen
 * in the Learning and Growth navbar control.
 */
"use client";

import { usePathname } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import type { MasterSubjectsState } from "@/features/master-subject/types";
import { categoryOf } from "../lib/category-nav";

export function SkillBadge({ subjects }: { subjects: MasterSubjectsState }) {
  const pathname = usePathname();
  if (!categoryOf(pathname)) return null;
  const active = subjects.subjects.find((subject) => subject.id === subjects.activeId);
  const name = active?.name ?? "General";

  return (
    <Badge
      variant="outline"
      title="The skill this page belongs to"
      className="mt-0.5 h-5 max-w-full min-w-0 truncate px-2 text-[11px] font-medium"
    >
      Skill: {name}
    </Badge>
  );
}
