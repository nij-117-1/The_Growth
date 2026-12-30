/** Pure helpers for the Job board page: the one next step, the application pipeline and the example jobs. Client-safe. */
import { APP_STATUS, type AppStatus, type Application, type Cv, type Target } from "../types";
import { toolFor } from "./board";

/** Real examples to tap on an empty board. Tapping one only fills the job title box; nothing is saved until Add job. */
export const EXAMPLE_JOBS = ["Office assistant", "Care assistant", "Shop assistant"] as const;

export interface NextStep {
  /** What is left, in plain words. */
  text: string;
  /** The action itself, as the button or link text. */
  cta: string;
  /** A route, or an anchor on this page such as "#targets". */
  href: string;
}

/**
 * The single most useful thing to do now. Checks in the same order as leftToDo().
 * Returns null when nothing is left on the list.
 */
export function nextStep(target: Target | null, cv: Cv, interviews: number): NextStep | null {
  if (!target) return { text: "Name the job you want.", cta: "Add a job", href: "#job-title" };
  if (!target.skills.length) return { text: "Add the skills the job asks for.", cta: "Add a skill", href: "#targets" };
  const open = target.skills.filter((skill) => skill.status !== "show");
  if (open.length) {
    const tool = toolFor(open[0].name);
    return {
      text: `${open.length} of ${target.skills.length} skills you cannot show yet. Start with ${open[0].name}.`,
      cta: `Open ${tool.title}`,
      href: tool.href,
    };
  }
  if (!cv.name || !(cv.summary || cv.experience || cv.education)) return { text: "Fill in your CV.", cta: "Open my CV", href: "/work/career/cv" };
  if (!interviews) return { text: "Finish one mock interview and save it to a profile.", cta: "Start a mock interview", href: "/work/interview" };
  return null;
}

/** How many skills of one job the person can already show. */
export function skillProgress(target: Target): { shown: number; total: number } {
  return { shown: target.skills.filter((skill) => skill.status === "show").length, total: target.skills.length };
}

/** Count of applications at each stage, in the order of APP_STATUS. */
export function pipeline(applications: readonly Application[]): { status: AppStatus; label: string; count: number }[] {
  return (Object.keys(APP_STATUS) as AppStatus[]).map((status) => ({
    status,
    label: APP_STATUS[status],
    count: applications.filter((item) => item.status === status).length,
  }));
}
