"use client";

import Link from "next/link";
import { useState } from "react";
import { Briefcase, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { EmptyState } from "@/features/common/components/states";
import { TwoTapButton } from "@/features/path/map/components/TwoTapButton";
import { advertSkillsAction, deleteCareerItemAction, saveTargetAction } from "../actions";
import { toolFor } from "../lib/board";
import { EXAMPLE_JOBS, skillProgress } from "../lib/job-board";
import { CAREER_LIMITS, SKILL_STATUS, type SkillStatus, type Target } from "../types";
import { useSave } from "./useSave";

export const SELECT = "h-11 rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";

const newSkill = (name: string) => ({ id: crypto.randomUUID(), name, status: "missing" as const, proof: "" });

export function Targets({ targets }: { targets: Target[] }) {
  const [role, setRole] = useState("");
  const [added, setAdded] = useState("");
  const { error, pending, run } = useSave();

  return (
    <section aria-labelledby="targets" className="space-y-3">
      <h2 id="targets" className="text-lg font-semibold">Jobs I am getting ready for</h2>
      {targets.length === 0 && (
        <EmptyState icon={Briefcase} title="No job on your board yet" action={EXAMPLE_JOBS.map((example) => (
          <Button
            key={example}
            type="button"
            variant="outline"
            className="min-h-11"
            onClick={() => {
              setRole(example);
              document.getElementById("job-title")?.focus();
            }}
          >
            {example}
          </Button>
        ))}>
          Name one job you want. Tap an example to fill in the box, then add it, and you can change it later.
        </EmptyState>
      )}
      {targets.map((target) => (
        <TargetCard key={target.id} target={target} />
      ))}
      <form
        className="flex flex-col gap-2 rounded-xl border bg-card p-4 sm:flex-row sm:items-end"
        onSubmit={(event) => {
          event.preventDefault();
          const name = role.trim();
          setAdded("");
          run(() => saveTargetAction({ id: crypto.randomUUID(), role: name, skills: [] }), () => {
            setRole("");
            setAdded(name);
          });
        }}
      >
        <label className="block flex-1 space-y-1 text-sm">
          <span>Job title</span>
          <Input id="job-title" className="h-11" required maxLength={CAREER_LIMITS.short} value={role} placeholder="For example: Office assistant" onChange={(event) => setRole(event.target.value)} />
        </label>
        <Button type="submit" className="min-h-11" disabled={pending}>Add job</Button>
      </form>
      {added && !error && <p role="status" className="text-sm">Added {added}. Next, add the skills its advert asks for.</p>}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </section>
  );
}

function TargetCard({ target }: { target: Target }) {
  const [skills, setSkills] = useState(target.skills);
  // Take the saved skills when the server sends a new list. Keeping this card mounted keeps what is typed in the other boxes.
  const [seen, setSeen] = useState(target.skills);
  if (seen !== target.skills) {
    setSeen(target.skills);
    setSkills(target.skills);
  }
  const [name, setName] = useState("");
  const [advert, setAdvert] = useState("");
  const [foundBy, setFoundBy] = useState("");
  const { error, pending, run } = useSave();
  const save = (next: Target["skills"]) => {
    setSkills(next);
    run(() => saveTargetAction({ ...target, skills: next }));
  };
  const add = (names: string[]) => {
    const have = new Set(skills.map((skill) => skill.name.toLowerCase()));
    save([...skills, ...names.filter((item) => !have.has(item.toLowerCase())).map(newSkill)].slice(0, CAREER_LIMITS.skills));
  };
  const progress = skillProgress({ ...target, skills });

  return (
    <div className="space-y-3 rounded-xl border bg-card p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h3 className="font-semibold break-words">{target.role}</h3>
        {progress.total > 0 && (
          <p className="text-sm text-muted-foreground" role="status">
            {progress.shown} of {progress.total} skills you can show
          </p>
        )}
      </div>
      {skills.length === 0 && <p className="text-sm text-muted-foreground">No skills yet. Paste the advert, or add them one at a time.</p>}
      <ul className="space-y-3">
        {skills.map((skill) => {
          const tool = toolFor(skill.name);
          return (
            <li key={skill.id} className="space-y-1 border-b pb-3 last:border-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="min-w-0 flex-1 text-sm break-words">{skill.name}</span>
                <select
                  aria-label={`Where you are with ${skill.name}`}
                  className={SELECT}
                  value={skill.status}
                  disabled={pending}
                  onChange={(event) => save(skills.map((item) => (item.id === skill.id ? { ...item, status: event.target.value as SkillStatus } : item)))}
                >
                  {Object.entries(SKILL_STATUS).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
                <Button type="button" variant="ghost" className="size-11" aria-label={`Remove ${skill.name}`} disabled={pending} onClick={() => save(skills.filter((item) => item.id !== skill.id))}>
                  <Trash2 aria-hidden />
                </Button>
              </div>
              {skill.status === "show" ? (
                <Input
                  className="h-11"
                  aria-label={`Proof for ${skill.name}`}
                  placeholder="How can you show it? For example: a sample, a reference"
                  maxLength={CAREER_LIMITS.short}
                  defaultValue={skill.proof}
                  onBlur={(event) => {
                    const proof = event.target.value;
                    if (proof !== skill.proof) save(skills.map((item) => (item.id === skill.id ? { ...item, proof } : item)));
                  }}
                />
              ) : (
                <Link href={tool.href} className="inline-flex min-h-11 items-center text-sm underline underline-offset-4">
                  Practise with {tool.title}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
      <form
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (!name.trim()) return;
          add([name.trim()]);
          setName("");
        }}
      >
        <Input className="h-11" aria-label="Add a skill" placeholder="Add a skill" maxLength={CAREER_LIMITS.short} value={name} onChange={(event) => setName(event.target.value)} />
        <Button type="submit" variant="outline" className="min-h-11" disabled={pending}>Add</Button>
      </form>
      <details>
        <summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium">Get skills from a job advert</summary>
        <div className="space-y-2">
          <Textarea rows={5} maxLength={6000} aria-label="Job advert" value={advert} onChange={(event) => setAdvert(event.target.value)} />
          <p className="text-xs text-muted-foreground">The advert is sent to the AI model shown after you run it, and is not saved. AI can miss or invent things, so check the list.</p>
          <Button type="button" variant="outline" className="min-h-11" disabled={pending} onClick={() => run(() => advertSkillsAction(advert), (found) => { setAdvert(""); setFoundBy(found.model); add(found.skills); })}>
            {pending ? "Working" : "Find the skills"}
          </Button>
          {foundBy && <p role="status" className="text-xs text-muted-foreground break-words">Skills read by AI model: {foundBy}. Check them before you rely on them.</p>}
        </div>
      </details>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <TwoTapButton disabled={pending} confirmLabel={`Tap again to delete “${target.role}” and its skills`} onConfirm={() => run(() => deleteCareerItemAction("target", target.id))}>
        Delete this job
      </TwoTapButton>
    </div>
  );
}
