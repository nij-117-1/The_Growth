// src/features/master-subject/components/kind-info.ts
/** Labels and examples for each subject kind, shared by the dialog, picker, and switcher. */
import type { MasterSubjectKind } from "../types";

export const KIND_INFO: Record<MasterSubjectKind, { label: string; examples: string }> = {
  knowledge: { label: "Knowledge", examples: "a language, programming" },
  physical: { label: "Physical", examples: "Thai boxing, running" },
  creative: { label: "Creative", examples: "drawing, music" },
  mixed: { label: "Mixed", examples: "dance, a mix of knowledge and practice" },
};

export const KIND_ORDER: MasterSubjectKind[] = ["knowledge", "physical", "creative", "mixed"];
