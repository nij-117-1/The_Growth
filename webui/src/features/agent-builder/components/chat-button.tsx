/**
 * Opens Chat with an agent. Chat works in the active skill, so an agent that is on in
 * several asks which one first, and choosing it makes that skill active across the app.
 */
"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, MessageSquare } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { selectMasterSubject } from "@/features/master-subject/actions/master-subjects";
import { notifyMasterSubjectChanged } from "@/features/master-subject/types";
import { loadAgentSkills, type AgentSkill } from "../actions/skill-scope-actions";

interface ChatButtonProps {
  agentId: string;
  name: string;
  /** Set when the skill is already chosen, so nothing is asked. */
  skillId?: string;
  variant?: "default" | "outline" | "ghost";
  className?: string;
}

export function ChatButton({ agentId, name, skillId, variant = "default", className }: ChatButtonProps) {
  const [choices, setChoices] = useState<{ skills: AgentSkill[]; activeId: string | null } | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  async function open(subjectId: string | null, activeId: string | null) {
    if (subjectId && subjectId !== activeId) {
      const result = await selectMasterSubject(subjectId);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      notifyMasterSubjectChanged();
    }
    setChoices(null);
    router.push(`/chat/agents?agent=${encodeURIComponent(agentId)}`);
  }

  function start() {
    startTransition(async () => {
      try {
        const result = await loadAgentSkills(agentId);
        if (!result.ok) {
          toast.error(result.error);
          return;
        }
        if (skillId) return await open(skillId, result.activeId);
        const on = result.skills.filter((skill) => skill.on);
        if (result.skills.length && !on.length) toast.error(`${name} is not switched on in any skill. Use Skills to switch it on.`);
        else if (on.length > 1) setChoices({ skills: on, activeId: result.activeId });
        else await open(on[0]?.id ?? null, result.activeId);
      } catch {
        toast.error("Could not open the chat. Try again.");
      }
    });
  }

  return (
    <>
      <Button type="button" variant={variant} className={className} disabled={pending} onClick={start} aria-label={`Chat with ${name}`}>
        {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <MessageSquare aria-hidden="true" />}
        Chat
      </Button>
      <Dialog open={choices !== null} onOpenChange={(next) => !next && setChoices(null)}>
        <DialogContent className="max-h-[100dvh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Chat with {name} about</DialogTitle>
            <DialogDescription>The skill you pick becomes your active skill across the app.</DialogDescription>
          </DialogHeader>
          <ul className="space-y-2">
            {choices?.skills.map((skill) => (
              <li key={skill.id}>
                <Button
                  type="button"
                  variant="outline"
                  className="h-auto min-h-11 w-full justify-between whitespace-normal text-left"
                  disabled={pending}
                  onClick={() => startTransition(() => open(skill.id, choices.activeId))}
                >
                  <span className="min-w-0 wrap-anywhere">{skill.name}</span>
                  {skill.id === choices.activeId && <span className="text-xs text-muted-foreground">Active now</span>}
                </Button>
              </li>
            ))}
          </ul>
        </DialogContent>
      </Dialog>
    </>
  );
}
