"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MASTER_SUBJECT_KINDS, type MasterSubjectKind } from "@/features/master-subject/types";
import { createSkillV2 } from "../lib/actions";
import { KIND_HELP, KIND_LABEL } from "../lib/labels";

/** Adds a skill to the v3.2 layout. On success it opens the skill's page. */
export function AddSkillForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [kind, setKind] = useState<MasterSubjectKind>("knowledge");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await createSkillV2({ name, kind });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setName("");
      router.push(`/dashboardv2/skills/${result.id}`);
    });
  }

  return (
    <form onSubmit={submit} className="space-y-3" aria-label="Add a skill">
      <div className="space-y-1">
        <Label htmlFor="v2-skill-name">Skill name</Label>
        <Input
          id="v2-skill-name"
          value={name}
          maxLength={80}
          onChange={(event) => setName(event.target.value)}
          placeholder="For example Python or Thai boxing"
          required
        />
      </div>
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">What kind of skill</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {MASTER_SUBJECT_KINDS.map((item) => (
            <label
              key={item}
              className="flex min-h-11 cursor-pointer items-start gap-2 rounded-lg border border-border p-2 text-sm has-[:checked]:border-primary has-[:checked]:bg-primary/5"
            >
              <input
                type="radio"
                name="skill-kind"
                value={item}
                checked={kind === item}
                onChange={() => setKind(item)}
                className="mt-1"
              />
              <span>
                <span className="block font-medium">{KIND_LABEL[item]}</span>
                <span className="block text-xs text-muted-foreground">{KIND_HELP[item]}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Button type="submit" disabled={pending || name.trim().length === 0} className="min-h-11">
        {pending ? "Adding..." : "Add skill"}
      </Button>
    </form>
  );
}
