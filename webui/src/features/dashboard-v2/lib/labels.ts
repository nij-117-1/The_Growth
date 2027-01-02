/** Words for skill kinds, shared by the Dashboard v2 pages. Client-safe. */
import type { MasterSubjectKind } from "@/features/master-subject/types";

export const KIND_LABEL: Record<MasterSubjectKind, string> = {
  knowledge: "Knowledge",
  physical: "Physical",
  creative: "Creative",
  mixed: "Mixed",
};

export const KIND_HELP: Record<MasterSubjectKind, string> = {
  knowledge: "Learned by understanding, such as a language or a subject.",
  physical: "Learned by the body, such as a sport or an instrument's technique.",
  creative: "Learned by making things, such as writing or drawing.",
  mixed: "A mix of the above.",
};
