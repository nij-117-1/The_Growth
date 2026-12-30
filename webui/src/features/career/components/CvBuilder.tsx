// Adopted design (design-lab, 2026-12-30). Differs on purpose: a "Before you apply" list of what is still missing, with jump links, sits above the form; the preview is a rendered document (not raw markdown) beside the form on desktop and below it on phones; a blank CV previews a labelled example that cannot be copied; "Work you can show" has a real empty state with the place to add work; unsaved changes are shown and guarded before leaving the page. Nothing is sent to a model.
"use client";

import Link from "next/link";
import { useEffect, useState, type MouseEvent } from "react";
import { FileText } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { EmptyState } from "@/features/common/components/states";
import { cn } from "@/lib/utils";
import { saveCvAction } from "../actions";
import { cvMarkdown } from "../lib/board";
import { cvChecklist, cvIsBlank, cvSections, type CvSections } from "../lib/cv-view";
import { CAREER_LIMITS, type Cv, type Evidence } from "../types";
import { useSave } from "./useSave";

/** Shown in the preview only while the CV is blank. Never saved, never copied. */
const EXAMPLE = {
  cv: {
    name: "Alex Example",
    contact: "alex@example.com",
    summary: "Stock assistant who keeps the back room tidy and the counts right.",
    experience: "Stock assistant, Corner Shop, 2021 to 2024\nCounted stock every week and reported gaps.",
    education: "Food hygiene level 2, 2023",
    include: ["example-1"],
  } satisfies Cv,
  skills: ["Stock counting", "Customer service"],
  evidence: [{ id: "example-1", text: "Ran the Saturday stall alone" }] satisfies Evidence[],
};

const AREAS = [
  { key: "summary", id: "cv-summary", label: "Two or three lines about you", hint: "What you do, what you want next. For example: Stock assistant who likes keeping things tidy." },
  { key: "experience", id: "cv-experience", label: "Work, volunteering and care", hint: "One line each: role, place, dates, what you did." },
  { key: "education", id: "cv-education", label: "Education and training", hint: "One line each. For example: Food hygiene level 2, 2023." },
] as const;

export function CvBuilder({ saved, skills, evidence }: { saved: Cv; skills: string[]; evidence: Evidence[] }) {
  const [cv, setCv] = useState(saved);
  const [baseline, setBaseline] = useState(saved);
  const [note, setNote] = useState("");
  const [copyNote, setCopyNote] = useState("");
  const { error, pending, run } = useSave();

  const dirty = JSON.stringify(cv) !== JSON.stringify(baseline);
  const blank = cvIsBlank(cv);
  const checklist = cvChecklist(cv, skills, evidence);
  const text = cvMarkdown(cv, skills, evidence);
  const view: CvSections = blank ? cvSections(EXAMPLE.cv, EXAMPLE.skills, EXAMPLE.evidence) : cvSections(cv, skills, evidence);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const set = (patch: Partial<Cv>) => {
    setNote("");
    setCv({ ...cv, ...patch });
  };

  const download = () => {
    const url = URL.createObjectURL(new Blob([text], { type: "text/markdown" }));
    const link = Object.assign(document.createElement("a"), { href: url, download: "cv.md" });
    link.click();
    URL.revokeObjectURL(url);
  };

  const copy = () => {
    setCopyNote("");
    navigator.clipboard.writeText(text).then(
      () => setCopyNote("Copied. Paste it where you apply, then check the layout there."),
      () => setCopyNote("Could not copy. Select the text in the plain text box instead."),
    );
  };

  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <div className="space-y-4">
        <section aria-labelledby="cv-next" className="space-y-2 rounded-xl border bg-card p-4">
          <h2 id="cv-next" className="text-base font-semibold">Before you apply</h2>
          {checklist.length === 0 ? (
            <p className="text-sm">Nothing is missing. Copy or download the CV from the preview.</p>
          ) : (
            <>
              <p className="text-sm text-muted-foreground">{checklist.length === 1 ? "One thing is left:" : `${checklist.length} things are left:`}</p>
              <ul className="space-y-1">
                {checklist.map((item) => (
                  <li key={item.key}>
                    <Link
                      href={item.href}
                      onClick={(event) => jumpToField(event, item.href)}
                      className="flex min-h-11 items-center rounded-md px-1 text-sm underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {item.text}
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        <form
          className="space-y-4 rounded-xl border bg-card p-4"
          onSubmit={(event) => {
            event.preventDefault();
            const submitted = cv;
            run(() => saveCvAction(submitted), () => {
              setBaseline(submitted);
              setNote("Saved.");
            });
          }}
        >
          <fieldset className="space-y-3">
            <legend className="mb-2 text-sm font-semibold">About you</legend>
            <label className="block space-y-1 text-sm" htmlFor="cv-name">
              <span>Name</span>
              <Input id="cv-name" className="h-11" maxLength={CAREER_LIMITS.short} value={cv.name} placeholder="For example: Alex Example" onChange={(event) => set({ name: event.target.value })} />
            </label>
            <label className="block space-y-1 text-sm" htmlFor="cv-contact">
              <span>Email or phone</span>
              <Input id="cv-contact" className="h-11" maxLength={CAREER_LIMITS.short} value={cv.contact} placeholder="For example: alex@example.com" onChange={(event) => set({ contact: event.target.value })} />
            </label>
            <label className="block space-y-1 text-sm" htmlFor={AREAS[0].id}>
              <span>{AREAS[0].label}</span>
              <Textarea id={AREAS[0].id} rows={3} maxLength={CAREER_LIMITS.cv} placeholder={AREAS[0].hint} value={cv.summary} onChange={(event) => set({ summary: event.target.value })} />
            </label>
          </fieldset>

          <fieldset className="space-y-3">
            <legend className="mb-2 text-sm font-semibold">Work and study</legend>
            {AREAS.slice(1).map((area) => (
              <label key={area.key} className="block space-y-1 text-sm" htmlFor={area.id}>
                <span>{area.label}</span>
                <Textarea id={area.id} rows={4} maxLength={CAREER_LIMITS.cv} placeholder={area.hint} value={cv[area.key]} onChange={(event) => set({ [area.key]: event.target.value })} />
              </label>
            ))}
          </fieldset>

          <fieldset id="cv-work" tabIndex={-1} className="space-y-2 outline-none">
            <legend className="mb-1 text-sm font-semibold">Work you can show</legend>
            {evidence.length === 0 ? (
              <EmptyState icon={FileText} title="No work recorded yet">
                <p>Add a course, a job or something you did in Get known. Milestones you have achieved show here too.</p>
                <p className="mt-1">For example: “Course: First aid (2024)”.</p>
                <Link href="/path/known" className={cn(buttonVariants({ variant: "outline" }), "mt-3 min-h-11")}>Add work in Get known</Link>
              </EmptyState>
            ) : (
              <>
                <p className="text-sm text-muted-foreground">
                  Tick what goes on this CV. {cv.include.filter((id) => evidence.some((item) => item.id === id)).length} of {evidence.length} ticked.
                </p>
                {evidence.map((item) => (
                  <label key={item.id} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md px-1 text-sm hover:bg-accent focus-within:ring-2 focus-within:ring-ring">
                    <input
                      type="checkbox"
                      className="size-5 shrink-0 accent-primary"
                      checked={cv.include.includes(item.id)}
                      onChange={(event) => set({ include: event.target.checked ? [...cv.include, item.id] : cv.include.filter((id) => id !== item.id) })}
                    />
                    <span className="min-w-0 break-words">{item.text}</span>
                  </label>
                ))}
              </>
            )}
          </fieldset>

          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" className="min-h-11" disabled={pending}>{pending ? "Saving…" : "Save"}</Button>
            {dirty && !pending && <p className="text-sm text-muted-foreground">Unsaved changes. Save to keep them.</p>}
            <a href="#cv-preview" className="ml-auto flex min-h-11 items-center text-sm underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring outline-none">Go to the preview</a>
          </div>
          <p role="status" className="min-h-5 text-sm">{pending ? "" : note}</p>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        </form>
      </div>

      <section id="cv-preview" aria-label="CV preview" className="space-y-3 rounded-xl border bg-card p-4 lg:sticky lg:top-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold">Preview</h2>
          {blank && <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">Example, not your CV</span>}
        </div>
        <article className={blank ? "space-y-3 rounded-lg border border-dashed p-4 text-sm" : "space-y-3 rounded-lg border p-4 text-sm"} aria-label={blank ? "Example CV" : "Your CV"}>
          <p className="text-lg font-bold break-words">{view.name || "Your name"}</p>
          {view.contact && <p className="break-words">{view.contact}</p>}
          {view.summary && <p className="break-words whitespace-pre-line">{view.summary}</p>}
          {view.skills.length > 0 && <PreviewList title="Skills" items={view.skills} />}
          {view.experience && <PreviewText title="Experience" text={view.experience} />}
          {view.work.length > 0 && <PreviewList title="Work I can show" items={view.work} />}
          {view.education && <PreviewText title="Education and training" text={view.education} />}
        </article>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" className="min-h-11" disabled={blank} onClick={copy}>Copy</Button>
          <Button type="button" variant="outline" className="min-h-11" disabled={blank} onClick={download}>Download</Button>
        </div>
        {blank && <p className="text-sm text-muted-foreground">Type your name or a line about you to copy or download.</p>}
        <p aria-live="polite" className="text-sm">{copyNote}</p>
        <details className="rounded-lg border p-3 text-sm">
          <summary className="flex min-h-11 cursor-pointer items-center">Plain text for pasting into a form</summary>
          <pre className="mt-2 font-sans text-sm break-words whitespace-pre-wrap">{blank ? "Nothing to show yet." : text}</pre>
        </details>
        <p className="text-xs text-muted-foreground">
          Built only from what you typed, the skills you marked “Can show” and the work you ticked. No AI. Check the usual CV style where you apply.
        </p>
      </section>
    </div>
  );
}

/** Same-page links focus the field they name, so the next keystroke goes there. */
function jumpToField(event: MouseEvent<HTMLAnchorElement>, href: string) {
  if (!href.startsWith("#")) return;
  const target = document.getElementById(href.slice(1));
  if (!target) return;
  event.preventDefault();
  target.scrollIntoView({ block: "center" });
  target.focus();
}

function PreviewList({ title, items }: { title: string; items: readonly string[] }) {
  return (
    <div className="space-y-1">
      <h3 className="font-semibold">{title}</h3>
      <ul className="list-disc space-y-0.5 pl-5">
        {items.map((item) => (
          <li key={item} className="break-words">{item}</li>
        ))}
      </ul>
    </div>
  );
}

function PreviewText({ title, text }: { title: string; text: string }) {
  return (
    <div className="space-y-1">
      <h3 className="font-semibold">{title}</h3>
      <p className="break-words whitespace-pre-line">{text}</p>
    </div>
  );
}
