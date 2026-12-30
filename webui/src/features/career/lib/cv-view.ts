/** Pure helpers for the CV screen: what is still missing, and the parts the preview shows. Client-safe. */
import type { Cv, Evidence } from "../types";

export interface CvChecklistItem {
  key: "name" | "contact" | "summary" | "history" | "skills" | "work";
  text: string;
  /** Where to fix it: a form field (#id) or another page. */
  href: string;
}

export interface CvSections {
  name: string;
  contact: string;
  summary: string;
  skills: string[];
  experience: string;
  work: string[];
  education: string;
}

const filled = (text: string) => text.trim().length > 0;

/** True when nothing has been typed or ticked yet. */
export function cvIsBlank(cv: Cv): boolean {
  return !filled(cv.name) && !filled(cv.contact) && !filled(cv.summary) && !filled(cv.experience) && !filled(cv.education) && cv.include.length === 0;
}

/** The few things still missing before the CV is worth copying. Facts, not a score. */
export function cvChecklist(cv: Cv, skills: readonly string[], evidence: readonly Evidence[]): CvChecklistItem[] {
  const items: CvChecklistItem[] = [];
  if (!filled(cv.name)) items.push({ key: "name", text: "Add your name", href: "#cv-name" });
  if (!filled(cv.contact)) items.push({ key: "contact", text: "Add an email or phone number so an employer can reply", href: "#cv-contact" });
  if (!filled(cv.summary)) items.push({ key: "summary", text: "Write two or three lines about you", href: "#cv-summary" });
  if (!filled(cv.experience) && !filled(cv.education)) {
    items.push({ key: "history", text: "Add one line of work, volunteering or training", href: "#cv-experience" });
  }
  if (skills.length === 0) items.push({ key: "skills", text: "Mark at least one skill as “Can show” on the job board", href: "/work/career" });
  if (evidence.length === 0) {
    items.push({ key: "work", text: "Record some work in Get known, so you can tick it here", href: "/path/known" });
  } else if (!evidence.some((item) => cv.include.includes(item.id))) {
    items.push({ key: "work", text: "Tick at least one piece of work you can show", href: "#cv-work" });
  }
  return items;
}

/** The CV split into the parts the preview draws. Same rules as the copied text: trimmed, empty parts left out. */
export function cvSections(cv: Cv, skills: readonly string[], evidence: readonly Evidence[]): CvSections {
  return {
    name: cv.name.trim(),
    contact: cv.contact.trim(),
    summary: cv.summary.trim(),
    skills: [...skills],
    experience: cv.experience.trim(),
    work: evidence.filter((item) => cv.include.includes(item.id)).map((item) => item.text),
    education: cv.education.trim(),
  };
}
