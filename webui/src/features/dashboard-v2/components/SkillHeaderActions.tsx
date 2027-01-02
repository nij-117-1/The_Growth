"use client";

/** Switch to another skill, rename this one, or archive it. */
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Archive, ArchiveRestore, Pencil } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MASTER_SUBJECT_KINDS, type MasterSubjectKind } from "@/features/master-subject/types";
import { KIND_HELP, KIND_LABEL } from "../lib/labels";
import { saveSkillDetails, setSkillArchived } from "../lib/skill-page-actions";

interface Props {
  skill: { id: string; name: string; kind: MasterSubjectKind; archived: boolean };
  others: { id: string; name: string }[];
  /** Kept when switching, so the same section of the next skill opens. */
  tab: string;
}

export function SkillHeaderActions({ skill, others, tab }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(skill.name);
  const [kind, setKind] = useState(skill.kind);

  function run(action: () => Promise<{ ok: boolean; error?: string }>, done?: () => void) {
    startTransition(async () => {
      const result = await action().catch(() => ({ ok: false, error: "Could not save. Please try again." }));
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      done?.();
      router.refresh();
    });
  }

  function archive(next: boolean) {
    run(
      () => setSkillArchived(skill.id, next),
      () => {
        if (next) toast("Skill archived. Its work is kept.", { action: { label: "Undo", onClick: () => archive(false) } });
      },
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {others.length > 1 && (
        <Select value={skill.id} onValueChange={(id) => router.push(`/dashboardv2/skills/${id}${tab === "overview" ? "" : `?tab=${tab}`}`)}>
          <SelectTrigger aria-label="Switch skill" className="h-11 w-48 lg:h-9">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {others.map((item) => (
              <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
      <Button variant="outline" className="h-11 gap-2 lg:h-9" onClick={() => { setName(skill.name); setKind(skill.kind); setEditing(true); }}>
        <Pencil className="size-4" aria-hidden="true" /> Edit
      </Button>
      <Button variant="ghost" className="h-11 gap-2 text-muted-foreground lg:h-9" disabled={pending} onClick={() => archive(!skill.archived)}>
        {skill.archived ? <ArchiveRestore className="size-4" aria-hidden="true" /> : <Archive className="size-4" aria-hidden="true" />}
        {skill.archived ? "Bring back" : "Archive"}
      </Button>

      <Dialog open={editing} onOpenChange={setEditing}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit skill</DialogTitle>
            <DialogDescription>Its saved work stays with it.</DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              run(() => saveSkillDetails(skill.id, name, kind), () => setEditing(false));
            }}
          >
            <div className="space-y-1">
              <Label htmlFor="skill-name">Name</Label>
              <Input id="skill-name" value={name} maxLength={80} required onChange={(event) => setName(event.target.value)} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="skill-kind">Kind</Label>
              <Select value={kind} onValueChange={(value) => setKind(value as MasterSubjectKind)}>
                <SelectTrigger id="skill-kind" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MASTER_SUBJECT_KINDS.map((item) => (
                    <SelectItem key={item} value={item}>{KIND_LABEL[item]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">{KIND_HELP[kind]}</p>
            </div>
            <Button type="submit" className="h-11 lg:h-9" disabled={pending || !name.trim()}>{pending ? "Saving…" : "Save"}</Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
