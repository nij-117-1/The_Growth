"use client";

// src/features/navigation/components/AreaContextSwitcher.tsx
/**
 * The navbar choice that belongs to the current area: the master subject in Learning (and Growth,
 * which reports on it), the language pair in Linguistic, and nothing elsewhere.
 */
import { usePathname } from "next/navigation";
import { MasterSubjectSwitcher } from "@/features/master-subject/components/master-subject-switcher";
import type { MasterSubjectsState } from "@/features/master-subject/types";
import { LanguagePairSwitcher } from "@/features/linguistic/language-profiles/components/LanguagePairSwitcher";
import type { LanguageProfilesState } from "@/features/linguistic/language-profiles/types";

const SUBJECT_AREAS = ["/learning", "/growth"];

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
  let label: string;
  let control: React.ReactNode;
  if (SUBJECT_AREAS.some((area) => inArea(pathname, area))) {
    label = "Subject";
    control = <MasterSubjectSwitcher initial={subjects} />;
  } else if (inArea(pathname, "/linguistic")) {
    label = "Pair";
    control = <LanguagePairSwitcher state={languages} />;
  } else {
    return null;
  }

  if (!labelled) return <div className="hidden md:block">{control}</div>;
  return (
    <div className="flex items-center gap-2">
      <span className="w-14 shrink-0 text-xs text-muted-foreground">{label}</span>
      <div className="min-w-0 flex-1">{control}</div>
    </div>
  );
}
