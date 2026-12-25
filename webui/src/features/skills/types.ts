/** Life-skill ladders: fixed content, plus what one person has done. Client-safe. */
import type { Area } from "@/features/activity-log/types";

export const SKILL_GROUPS = [
  { id: "mind", title: "Mind" },
  { id: "communication", title: "Communication" },
  { id: "body", title: "Body and health" },
  { id: "safety", title: "Safety" },
  { id: "inner", title: "Inner self" },
  { id: "people", title: "People" },
  { id: "money", title: "Money and career" },
  { id: "practical", title: "Practical life" },
] as const;
export type SkillGroupId = (typeof SKILL_GROUPS)[number]["id"];

export interface SkillLink {
  href: string;
  title: string;
}

export interface SkillStep {
  /** Unique inside its ladder. Never rename: saved progress uses it. */
  id: string;
  title: string;
  /** Start-check wording, completing "I can ...", for example "cook rice without a packet guide". */
  canDo: string;
  /** Short plain instructions. */
  how: string[];
  /** The real-life test, for example "You did it on two different days". */
  doneWhen: string;
  why?: string;
  /** A tool in the app for practising this step. */
  link?: SkillLink;
  /** When to stop, or when to get a professional. Shown as a warning. */
  stop?: string;
  /** Must be learned in person. It cannot be ticked in the start check, and needs a confirmation. */
  inPerson?: boolean;
  /** Suggest a refresh this many days after it was last done. */
  reviewDays?: number;
}

export interface Ladder {
  /** Used in the URL and in saved data: lower case and hyphens. */
  id: string;
  group: SkillGroupId;
  title: string;
  blurb: string;
  area: Area;
  /** Fixed safety lines, always shown above the steps. */
  safety?: string[];
  /** Named official or expert sources behind the content. */
  sources?: { title: string; href?: string }[];
  /** Easiest first. */
  steps: SkillStep[];
  tools?: SkillLink[];
}

export interface StepRecord {
  /** YYYY-MM-DD */
  day: string;
  /** "check": said so in the start check. "real": did it. */
  how: "check" | "real";
  note?: string;
}

export interface LadderProgress {
  checked: boolean;
  steps: Record<string, StepRecord>;
}

export type SkillsProgress = Record<string, LadderProgress>;
