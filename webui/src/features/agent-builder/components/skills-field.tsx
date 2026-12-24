/**
 * Editor for an agent's skills. Each skill has a name, a description (when to
 * use it), and instructions the model reads when it loads the skill. A skill can
 * be written here or copied from the Skill Studio.
 */
"use client";

import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { VoiceInput, VoiceTextarea } from "@/features/voice";
import type { SkillConfig } from "../lib/agent-store";

/** A skill row in the form. The id is only a React key. */
export interface SkillRow extends SkillConfig {
  id: string;
}

interface SkillsFieldProps {
  rows: SkillRow[];
  onChange: (rows: SkillRow[]) => void;
  /** Skill Studio items that can be copied into this agent. */
  library: SkillConfig[];
}

export function SkillsField({ rows, onChange, library }: SkillsFieldProps) {
  function update(id: string, patch: Partial<SkillConfig>) {
    onChange(rows.map((row) => (row.id === id ? { ...row, ...patch } : row)));
  }

  function remove(id: string) {
    onChange(rows.filter((row) => row.id !== id));
  }

  function add(skill: SkillConfig = { name: "", description: "", instructions: "" }) {
    onChange([...rows, { ...skill, id: crypto.randomUUID?.() ?? `skill-${Date.now()}-${Math.random()}` }]);
  }

  const unused = library.filter((skill) => !rows.some((row) => row.name === skill.name));

  return (
    <div className="space-y-3">
      {rows.length === 0 && (
        <p className="text-sm text-muted-foreground">
          No skills yet. A skill is a set of instructions the agent loads when its description matches the task.
        </p>
      )}

      {rows.map((row) => (
        <div key={row.id} className="space-y-3 rounded-md border p-3">
          <div className="grid gap-3 *:min-w-0 max-md:grid-cols-1 sm:grid-cols-2">
            <div className="space-y-1">
              <span className="text-xs font-medium text-muted-foreground">Name</span>
              <Input
                value={row.name}
                onChange={(event) => update(row.id, { name: event.target.value })}
                placeholder="code-review"
                autoCapitalize="none"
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
              className="min-h-24 max-md:max-h-[50dvh]"
              aria-label="Skill instructions"
            />
          </div>
          <div className="flex justify-end">
            <Button type="button" variant="outline" className="h-11 md:h-8" onClick={() => remove(row.id)}>
              <Trash2 aria-hidden="true" />
              Remove skill
            </Button>
          </div>
        </div>
      ))}

      <div className="flex flex-wrap gap-2 max-md:flex-col">
        <Button type="button" variant="outline" className="h-11 md:h-8" onClick={() => add()}>
          <Plus aria-hidden="true" />
          Write a skill
        </Button>
        {unused.length > 0 && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button type="button" variant="outline" className="h-11 md:h-8">
                Copy from Skill Studio
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="max-h-72 max-w-xs overflow-y-auto">
              {unused.map((skill) => (
                <DropdownMenuItem key={skill.name} className="min-h-11 md:min-h-8" onSelect={() => add(skill)}>
                  <span className="truncate">{skill.name}</span>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
    </div>
  );
}
