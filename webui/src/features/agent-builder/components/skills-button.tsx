/** Chooses the skills one agent can be used in. */
"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { loadAgentSkills, setAgentSkill, type AgentSkill } from "../actions/skill-scope-actions";

export function SkillsButton({ agentId, name }: { agentId: string; name: string }) {
  const [open, setOpen] = useState(false);
  const [skills, setSkills] = useState<AgentSkill[] | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function show() {
    setOpen(true);
    setSkills(null);
    startTransition(async () => {
      const result = await loadAgentSkills(agentId).catch(() => ({ ok: false as const, error: "Could not load your skills. Try again." }));
      if (result.ok) setSkills(result.skills);
      else {
        toast.error(result.error);
        setOpen(false);
      }
    });
  }

  function set(subjectId: string, on: boolean) {
    startTransition(async () => {
      const result = await setAgentSkill(agentId, subjectId, on).catch(() => ({ ok: false as const, error: "Could not save your choice. Try again." }));
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setSkills((current) => current?.map((skill) => (skill.id === subjectId ? { ...skill, on } : skill)) ?? null);
      router.refresh();
    });
  }

  return (
    <>
      <Button variant="outline" className="h-11 md:h-8" onClick={show} aria-label={`Skills for ${name}`}>
        Skills
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[100dvh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Skills for {name}</DialogTitle>
            <DialogDescription>Turn this agent off for the skills where you don&apos;t want it. Its chats and memory are separate in each skill.</DialogDescription>
          </DialogHeader>
          {skills === null ? (
            <p role="status" className="text-sm text-muted-foreground">Loading your skills…</p>
          ) : skills.length === 0 ? (
            <p className="text-sm text-muted-foreground">You have no skills yet.</p>
          ) : (
            <ul className="divide-y rounded-lg border">
              {skills.map((skill) => (
                <li key={skill.id}>
                  <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 px-3 py-2">
                    <span className="min-w-0 wrap-anywhere text-sm">{skill.name}</span>
                    <Switch checked={skill.on} disabled={pending} onCheckedChange={(on) => set(skill.id, on)} />
                  </label>
                </li>
              ))}
            </ul>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
