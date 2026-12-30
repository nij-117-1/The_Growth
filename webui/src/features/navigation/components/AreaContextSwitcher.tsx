"use client";

// src/features/navigation/components/AreaContextSwitcher.tsx
/**
 * The navbar choices that belong to the current page: the skill (master subject) on app pages,
 * Learn and Growth, plus the language pair in Linguistic. Nothing elsewhere.
 */
import { usePathname } from "next/navigation";
import { MasterSubjectSwitcher } from "@/features/master-subject/components/master-subject-switcher";
import type { MasterSubjectsState } from "@/features/master-subject/types";
import { LanguagePairSwitcher } from "@/features/linguistic/language-profiles/components/LanguagePairSwitcher";
import type { LanguageProfilesState } from "@/features/linguistic/language-profiles/types";
import { categoryOf } from "../lib/category-nav";

const SUBJECT_AREAS = ["/learn", "/growth"];

function inArea(pathname: string, area: string): boolean {
  return pathname === area || pathname.startsWith(`${area}/`);
}

export function AreaContextSwitcher({
  subjects,
  languages,
  labelled = false,
}: {
  subjects: MasterSubjectsState;
  languages: LanguageProfilesState;
  /** Drawer layout: a text label before the control. */
  labelled?: boolean;
}) {
  const pathname = usePathname();
  const controls: [label: string, control: React.ReactNode][] = [];
  if (categoryOf(pathname) || SUBJECT_AREAS.some((area) => inArea(pathname, area))) {
    controls.push(["Skill", <MasterSubjectSwitcher key="skill" initial={subjects} />]);
  }
  if (inArea(pathname, "/linguistic")) {
    controls.push(["Pair", <LanguagePairSwitcher key="pair" state={languages} />]);
  }

  return controls.map(([label, control]) =>
    labelled ? (
      <div key={label} className="flex items-center gap-2">
        <span className="w-14 shrink-0 text-xs text-muted-foreground">{label}</span>
        <div className="min-w-0 flex-1">{control}</div>
      </div>
    ) : (
      <div key={label} className="hidden md:block">
        {control}
      </div>
    ),
  );
}
