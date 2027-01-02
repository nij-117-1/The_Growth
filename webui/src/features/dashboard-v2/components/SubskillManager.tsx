"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { addSubskillV2, renameSubskillV2, setSubskillArchivedV2 } from "../lib/actions";

export interface SubskillRow {
  id: string;
  name: string;
  archived: boolean;
}

/** Add, rename, archive and bring back the subskills of one skill. Every change is saved at once. */
export function SubskillManager({ skillId, subskills }: { skillId: string; subskills: SubskillRow[] }) {
  const router = useRouter();
  const [newName, setNewName] = useState("");
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const active = subskills.filter((item) => !item.archived);
  const archived = subskills.filter((item) => item.archived);

  function run(action: () => Promise<{ ok: boolean; error?: string }>, done?: () => void) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) {
        setError(result.error ?? "Could not save. Please try again.");
        return;
      }
      done?.();
      router.refresh();
    });
  }

  function add(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    run(() => addSubskillV2(skillId, newName), () => setNewName(""));
  }

  function rename(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) return;
    run(() => renameSubskillV2(skillId, editing.id, editing.name), () => setEditing(null));
  }

  const row = (item: SubskillRow) => (
    <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border p-3">
      {editing?.id === item.id ? (
        <form onSubmit={rename} className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          <Label htmlFor={`rename-${item.id}`} className="sr-only">New name</Label>
          <Input
            id={`rename-${item.id}`}
            value={editing.name}
            maxLength={80}
            onChange={(event) => setEditing({ id: item.id, name: event.target.value })}
            className="min-w-0 flex-1"
            required
          />
          <Button type="submit" disabled={pending} size="sm" className="min-h-11">Save</Button>
          <Button type="button" variant="ghost" size="sm" className="min-h-11" onClick={() => setEditing(null)}>Cancel</Button>
        </form>
      ) : (
        <>
          <span className="min-w-0 break-words font-medium">{item.name}</span>
          <div className="flex shrink-0 gap-2">
            {!item.archived && (
              <Button type="button" variant="outline" size="sm" className="min-h-11" disabled={pending} onClick={() => setEditing({ id: item.id, name: item.name })}>
                Rename
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="min-h-11"
              disabled={pending}
              onClick={() => run(() => setSubskillArchivedV2(skillId, item.id, !item.archived))}
            >
              {item.archived ? "Bring back" : "Archive"}
            </Button>
          </div>
        </>
      )}
    </li>
  );

  return (
    <div className="space-y-4">
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

      {active.length === 0 ? (
        <p className="text-sm text-muted-foreground">No subskills yet. Add the parts of this skill below, for example Functions or Testing for Python.</p>
      ) : (
        <ul className="space-y-2">{active.map(row)}</ul>
      )}

      <form onSubmit={add} className="flex flex-wrap items-end gap-2" aria-label="Add a subskill">
        <div className="min-w-0 flex-1 space-y-1">
          <Label htmlFor="new-subskill">New subskill</Label>
          <Input
            id="new-subskill"
            value={newName}
            maxLength={80}
            onChange={(event) => setNewName(event.target.value)}
            placeholder="For example Decorators"
            required
          />
        </div>
        <Button type="submit" disabled={pending || newName.trim().length === 0} className="min-h-11">Add subskill</Button>
      </form>

      {archived.length > 0 && (
        <section aria-labelledby="archived-subskills" className="space-y-2">
          <h3 id="archived-subskills" className="text-sm font-medium text-muted-foreground">Archived</h3>
          <ul className="space-y-2">{archived.map(row)}</ul>
        </section>
      )}
    </div>
  );
}
