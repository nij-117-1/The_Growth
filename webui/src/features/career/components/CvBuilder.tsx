"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { saveCvAction } from "../actions";
import { cvMarkdown } from "../lib/board";
import { CAREER_LIMITS, type Cv, type Evidence } from "../types";
import { useSave } from "./useSave";

const AREAS = [
  { key: "summary", label: "Two or three lines about you", hint: "What you do, what you want next." },
  { key: "experience", label: "Work, volunteering and care", hint: "One line each: role, place, dates, what you did." },
  { key: "education", label: "Education and training", hint: "One line each." },
] as const;

export function CvBuilder({ saved, skills, evidence }: { saved: Cv; skills: string[]; evidence: Evidence[] }) {
  const [cv, setCv] = useState(saved);
  const [note, setNote] = useState("");
  const { error, pending, run } = useSave();
  const text = cvMarkdown(cv, skills, evidence);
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

  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <form
        className="space-y-3 rounded-xl border bg-card p-4"
        onSubmit={(event) => {
          event.preventDefault();
          run(() => saveCvAction(cv), () => setNote("Saved."));
        }}
      >
        {(["name", "contact"] as const).map((key) => (
          <label key={key} className="block space-y-1 text-sm">
            <span>{key === "name" ? "Name" : "Email or phone"}</span>
            <Input className="h-11" maxLength={CAREER_LIMITS.short} value={cv[key]} onChange={(event) => set({ [key]: event.target.value })} />
          </label>
        ))}
        {AREAS.map((area) => (
          <label key={area.key} className="block space-y-1 text-sm">
            <span>{area.label}</span>
            <Textarea rows={4} maxLength={CAREER_LIMITS.cv} placeholder={area.hint} value={cv[area.key]} onChange={(event) => set({ [area.key]: event.target.value })} />
          </label>
        ))}
        <fieldset>
          <legend className="text-sm font-medium">Work you can show</legend>
          {evidence.length === 0 && (
            <p className="text-sm text-muted-foreground">Add entries in Get known, or mark a milestone achieved, and they appear here.</p>
          )}
          {evidence.map((item) => (
            <label key={item.id} className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
              <input
                type="checkbox"
                className="size-5 shrink-0 accent-primary"
                checked={cv.include.includes(item.id)}
                onChange={(event) => set({ include: event.target.checked ? [...cv.include, item.id] : cv.include.filter((id) => id !== item.id) })}
              />
              <span className="min-w-0 break-words">{item.text}</span>
            </label>
          ))}
        </fieldset>
        <Button type="submit" className="min-h-11" disabled={pending}>{pending ? "Saving" : "Save"}</Button>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      </form>
      <section aria-label="CV preview" className="space-y-3 rounded-xl border bg-card p-4">
        <pre className="font-sans text-sm break-words whitespace-pre-wrap">{text}</pre>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" className="min-h-11" onClick={() => navigator.clipboard.writeText(text).then(() => setNote("Copied."), () => setNote("Could not copy. Select the text instead."))}>Copy</Button>
          <Button type="button" variant="outline" className="min-h-11" onClick={download}>Download</Button>
        </div>
        <p role="status" className="text-sm">{note}</p>
        <p className="text-xs text-muted-foreground">
          Built only from what you typed, the skills you marked “Can show” and the work you ticked. No AI. Check the usual CV style where you apply.
        </p>
      </section>
    </div>
  );
}
