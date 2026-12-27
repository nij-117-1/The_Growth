/** Pure helpers for the career tools. Everything on the CV is something the person wrote or ticked. */
import { ApplicationSchema, CvSchema, EMPTY_CV, TargetSchema, type Application, type CareerDoc, type Cv, type Evidence, type Target } from "../types";

export function normalizeCareer(stored: unknown): CareerDoc {
  const raw = (stored ?? {}) as { targets?: unknown; applications?: unknown; cv?: unknown };
  const keep = <T>(list: unknown, schema: { safeParse: (value: unknown) => { success: boolean; data?: T } }): T[] =>
    (Array.isArray(list) ? list : []).flatMap((item) => {
      const parsed = schema.safeParse(item);
      return parsed.success ? [parsed.data as T] : [];
    });
  const cv = CvSchema.safeParse(raw.cv);
  return {
    targets: keep<Target>(raw.targets, TargetSchema),
    applications: keep<Application>(raw.applications, ApplicationSchema),
    cv: cv.success ? cv.data : EMPTY_CV,
  };
}

const TOOLS: { words: RegExp; href: string; title: string }[] = [
  { words: /negotiat|salary|sales|selling/i, href: "/communicate/negotiation", title: "Negotiation practice" },
  { words: /present|public speaking|speech/i, href: "/communicate/extempore", title: "Extempore" },
  { words: /interview/i, href: "/practice/interview", title: "Mock interview" },
  { words: /communicat|team|customer|leader/i, href: "/communicate/real-situations", title: "Real situations" },
  { words: /english|writing|email|language/i, href: "/linguistic", title: "Language tools" },
];

export const toolFor = (skill: string) =>
  TOOLS.find((tool) => tool.words.test(skill)) ?? { href: "/learning/projects", title: "Practice projects" };

/** Open applications whose follow-up day has arrived. */
export const followUpsDue = (applications: readonly Application[], today: string) =>
  applications.filter((item) => item.status !== "closed" && item.status !== "offer" && item.followUpOn && item.followUpOn <= today);

/** What is left before applying. A list of facts, not a score of the person. */
export function leftToDo(target: Target | null, cv: Cv, interviews: number): string[] {
  const left: string[] = [];
  if (!target) left.push("Name the job you want.");
  else if (!target.skills.length) left.push("Add the skills the job asks for.");
  else {
    const open = target.skills.filter((skill) => skill.status !== "show").length;
    if (open) left.push(`${open} of ${target.skills.length} skills you cannot show yet.`);
  }
  if (!cv.name || !(cv.summary || cv.experience || cv.education)) left.push("Fill in your CV.");
  if (!interviews) left.push("Finish one mock interview and save it to a profile.");
  return left;
}

/** What to lean on in a mock interview, built from the notes after a real one. */
export function interviewFocus(application: Application): string {
  const parts = [
    application.asked && `Questions asked in a real interview: ${application.asked}`,
    application.hard && `What was hard: ${application.hard}`,
  ].filter(Boolean);
  return parts.join("\n").slice(0, 2000);
}

export function cvMarkdown(cv: Cv, skills: readonly string[], evidence: readonly Evidence[]): string {
  const section = (title: string, body: string) => (body.trim() ? `## ${title}\n\n${body.trim()}` : "");
  const list = (items: readonly string[]) => items.map((item) => `- ${item}`).join("\n");
  const chosen = evidence.filter((item) => cv.include.includes(item.id)).map((item) => item.text);
  return [
    `# ${cv.name.trim() || "Your name"}`,
    cv.contact.trim(),
    cv.summary.trim(),
    section("Skills", list(skills)),
    section("Experience", cv.experience),
    section("Work I can show", list(chosen)),
    section("Education and training", cv.education),
  ]
    .filter(Boolean)
    .join("\n\n");
}
