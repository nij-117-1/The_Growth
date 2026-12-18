// src/features/agent-builder/components/skills-field.tsx
/**
 * Editor for an agent's skills. Each skill has a name, a description (when to
 * use it), and instructions the model reads when it loads the skill. The rows
 * are written to a hidden "skills" field so the form submits them with the rest
 * of the agent.
 */
"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { VoiceInput, VoiceTextarea } from "@/features/voice";
import type { SkillConfig } from "../lib/agent-store";

interface Row extends SkillConfig {
  id: string;
}

let rowCounter = 0;
function newRowId() {
  rowCounter += 1;
  return `skill-${rowCounter}`;
}

interface SkillsFieldProps {
  initial: SkillConfig[];
}

export function SkillsField({ initial }: SkillsFieldProps) {
  const [rows, setRows] = useState<Row[]>(() => initial.map((skill) => ({ ...skill, id: newRowId() })));

  function update(id: string, patch: Partial<SkillConfig>) {
    setRows((current) => current.map((row) => (row.id === id ? { ...row, ...patch } : row)));
  }

  function remove(id: string) {
    setRows((current) => current.filter((row) => row.id !== id));
  }

  function add() {
    setRows((current) => [...current, { id: newRowId(), name: "", description: "", instructions: "" }]);
  }

  const payload = rows.map(({ name, description, instructions }) => ({ name, description, instructions }));

  return (
    <div className="space-y-3">
      <input type="hidden" name="skills" value={JSON.stringify(payload)} />

      {rows.length === 0 && (
        <p className="text-sm text-muted-foreground">
          No skills yet. A skill is a set of instructions the agent loads when its description matches the task.
        </p>
      )}

      {rows.map((row) => (
        <div key={row.id} className="space-y-3 rounded-md border p-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <span className="text-xs font-medium text-muted-foreground">Name</span>
              <Input
                value={row.name}
                onChange={(event) => update(row.id, { name: event.target.value })}
                placeholder="code-review"
                maxLength={64}
                aria-label="Skill name"
              />
            </div>
            <div className="space-y-1">
              <span className="text-xs font-medium text-muted-foreground">When to use it</span>
              <VoiceInput
                value={row.description}
                onChange={(event) => update(row.id, { description: event.target.value })}
                placeholder="Use when reviewing code changes"
                maxLength={1024}
                aria-label="Skill description"
              />
            </div>
          </div>
          <div className="space-y-1">
            <span className="text-xs font-medium text-muted-foreground">Instructions</span>
            <VoiceTextarea
              value={row.instructions}
              onChange={(event) => update(row.id, { instructions: event.target.value })}
              placeholder="When reviewing code: check correctness, style, and edge cases..."
              className="min-h-24"
              aria-label="Skill instructions"
            />
          </div>
          <div className="flex justify-end">
            <Button type="button" variant="outline" size="sm" onClick={() => remove(row.id)}>
              <Trash2 aria-hidden="true" />
              Remove skill
            </Button>
          </div>
        </div>
      ))}

      <Button type="button" variant="outline" size="sm" onClick={add}>
        <Plus aria-hidden="true" />
        Add skill
      </Button>
    </div>
  );
}
