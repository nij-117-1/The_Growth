// src/features/agent-builder/components/agent-form-dialog.tsx
/**
 * Create/edit dialog for an agent. Submits through saveAgentAction and shows
 * a spinner while the request runs. The API key is never sent back to the
 * browser, so the edit form leaves it blank to keep the saved key.
 */
"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { VoiceInput, VoiceTextarea } from "@/features/voice";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FormSection } from "@/components/ui/form-layout";
import { SHARED_PROFILE_ID, SHARED_PROFILE_NAME, type AiProfileView } from "@/features/ai/types";
import { saveAgentAction } from "../actions/agent-actions";
import type { PublicAgent } from "../lib/agent-store";
import { INSTRUCTION_TEMPLATES } from "../lib/instruction-templates";
import { KEEP_CURRENT_MODEL } from "../lib/model-choice";
import { McpServersField } from "./mcp-servers-field";
import { SkillsField } from "./skills-field";

/** The user's model profiles and whether the admin shared key is set. Keys never reach the browser. */
export interface AgentModelChoices {
  profiles: AiProfileView[];
  defaultId: string | null;
  sharedConfigured: boolean;
}

interface AgentFormDialogProps {
  agent?: PublicAgent;
  /** All saved agents. The form offers every one except the agent being edited. */
  agents: PublicAgent[];
  models: AgentModelChoices;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function initialChoice(agent: PublicAgent | undefined, models: AgentModelChoices): string {
  if (agent) return KEEP_CURRENT_MODEL;
  if (models.defaultId) return models.defaultId;
  if (models.profiles[0]) return models.profiles[0].id;
  return models.sharedConfigured ? SHARED_PROFILE_ID : "";
}

export function AgentFormDialog({ agent, agents, models, open, onOpenChange }: AgentFormDialogProps) {
  const [pending, startTransition] = useTransition();
  const [profileId, setProfileId] = useState(() => initialChoice(agent, models));
  // Controlled so a starter template can fill the box. The form still submits it by name.
  const [instructions, setInstructions] = useState(agent?.instructions ?? "");
  const candidates = agents.filter((candidate) => candidate.id !== agent?.id);
  const hasChoices = models.profiles.length > 0 || models.sharedConfigured;
  // Tools and skills are optional. Open them by default only when this agent already uses one.
  const hasAdvancedSettings = Boolean(
    agent && ((agent.mcpServers?.length ?? 0) > 0 || (agent.subAgentIds?.length ?? 0) > 0 || (agent.skills?.length ?? 0) > 0),
  );

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    if (agent) formData.set("id", agent.id);
    formData.set("profileId", profileId);

    startTransition(async () => {
      const result = await saveAgentAction(formData);
      if (result.ok) {
        toast.success(agent ? "Agent updated" : "Agent created");
        onOpenChange(false);
      } else {
        toast.error(result.error);
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[100svh] w-full max-w-full flex-col gap-0 overflow-hidden rounded-none p-0 sm:max-h-[90vh] sm:max-w-3xl sm:rounded-xl">
        <DialogHeader className="shrink-0 border-b p-4 pr-12 text-left sm:p-6 sm:pr-12">
          <DialogTitle>{agent ? "Edit agent" : "New agent"}</DialogTitle>
          <DialogDescription>
            Pick a model profile from AI Settings. Changes apply to new chat messages.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 space-y-8 overflow-y-auto overscroll-contain p-4 sm:p-6">
          <FormSection title="Basics">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="agent-name">Name</Label>
              <VoiceInput
                id="agent-name"
                name="name"
                defaultValue={agent?.name ?? ""}
                placeholder="Support assistant"
                maxLength={80}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="agent-model-profile">Model profile</Label>
              <Select value={profileId} onValueChange={setProfileId} disabled={!hasChoices && !agent}>
                <SelectTrigger id="agent-model-profile" className="w-full">
                  <SelectValue placeholder="Choose a model profile" />
                </SelectTrigger>
                <SelectContent>
                  {agent && (
                    <SelectItem value={KEEP_CURRENT_MODEL}>
                      Keep current: {agent.model}
                    </SelectItem>
                  )}
                  {models.profiles.map((profile) => (
                    <SelectItem key={profile.id} value={profile.id}>
                      {profile.name} · {profile.modelName}
                      {profile.isDefault ? " (default)" : ""}
                    </SelectItem>
                  ))}
                  {models.sharedConfigured && (
                    <SelectItem value={SHARED_PROFILE_ID}>{SHARED_PROFILE_NAME}</SelectItem>
                  )}
                </SelectContent>
              </Select>
              {!hasChoices && !agent && (
                <p className="text-xs text-muted-foreground">
                  No model profiles yet. <Link href="/settings/ai" className="underline underline-offset-4">Add one in AI Settings</Link> first.
                </p>
              )}
              <p className="text-xs text-muted-foreground">
                The agent copies the profile&apos;s model, base URL, and key when you save. Editing the profile later does not change this agent; save the agent again to pick up the change.
                Messages, instructions, and tool results are sent to that profile&apos;s model provider.
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="agent-description">Description</Label>
            <VoiceInput
              id="agent-description"
              name="description"
              defaultValue={agent?.description ?? ""}
              placeholder="Answers product questions for new customers"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="agent-starters">Example prompts (optional)</Label>
            <VoiceTextarea
              id="agent-starters"
              name="starters"
              defaultValue={agent?.starters?.join("\n") ?? ""}
              placeholder={"Where is my order?\nHelp me write a refund reply"}
              className="min-h-20"
              rows={3}
            />
            <p className="text-xs text-muted-foreground">
              One per line, up to four. They appear on an empty chat so people know what to ask.
            </p>
          </div>

          </FormSection>

          <FormSection title="Behaviour">
          <div className="space-y-2">
            <Label htmlFor="agent-instructions">Instructions</Label>
            {!instructions.trim() && (
              <div className="space-y-2 rounded-md border border-dashed p-3">
                <p className="text-xs text-muted-foreground">Start from a template, then edit it to fit your agent.</p>
                <div className="flex flex-wrap gap-2">
                  {INSTRUCTION_TEMPLATES.map((template) => (
                    <Button
                      key={template.label}
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-11 md:h-8"
                      onClick={() => setInstructions(template.text)}
                    >
                      {template.label}
                    </Button>
                  ))}
                </div>
              </div>
            )}
            <VoiceTextarea
              id="agent-instructions"
              name="instructions"
              value={instructions}
              onChange={(event) => setInstructions(event.target.value)}
              placeholder="You are a helpful assistant that..."
              className="min-h-40"
              required
            />
          </div>
          <label className="flex min-h-11 items-start gap-3 rounded-md border p-3 text-sm">
            <input
              type="checkbox"
              name="memoryEnabled"
              defaultChecked={agent?.memoryEnabled ?? false}
              className="mt-1 size-5 shrink-0 sm:size-4"
            />
            <span className="min-w-0">
              <span className="block font-medium">Remember users across chats</span>
              <span className="block text-muted-foreground">
                The agent keeps a short memory of each user (name, preferences, goals) and can update it. Users can view and edit it on the chat page. Off by default.
              </span>
            </span>
          </label>
          </FormSection>

          <FormSection
            title="Tools and skills"
            description="Optional. MCP servers, sub-agents, and skills."
            collapsible
            defaultOpen={hasAdvancedSettings}
          >
          <div className="space-y-2">
            <Label>MCP servers</Label>
            <McpServersField agentId={agent?.id} initial={agent?.mcpServers ?? []} />
          </div>

          <div className="space-y-2">
            <Label>Sub-agents</Label>
            {candidates.length === 0 ? (
              <p className="text-sm text-muted-foreground">Create another agent to let this one delegate work to it.</p>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                {candidates.map((candidate) => (
                  <label key={candidate.id} className="flex min-h-11 items-start gap-3 rounded-md border p-3 text-sm">
                    <input
                      type="checkbox"
                      name="subAgentIds"
                      value={candidate.id}
                      defaultChecked={agent?.subAgentIds.includes(candidate.id)}
                      className="mt-1 size-5 shrink-0 sm:size-4"
                    />
                    <span className="min-w-0">
                      <span className="block font-medium">{candidate.name}</span>
                      {candidate.description && (
                        <span className="block truncate text-muted-foreground">{candidate.description}</span>
                      )}
                    </span>
                  </label>
                ))}
              </div>
            )}
            <p className="text-xs text-muted-foreground">
              The agent can hand a task to these agents. Each one uses its own model, MCP tools, and approvals.
            </p>
          </div>

          <div className="space-y-2">
            <Label>Skills</Label>
            <SkillsField initial={agent?.skills ?? []} />
          </div>

          </FormSection>
          </div>

          <DialogFooter className="mx-0 mb-0 shrink-0 flex-col-reverse gap-2 rounded-none border-t bg-background p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:flex-row sm:p-4">
            <Button type="button" variant="outline" className="h-11 sm:h-8" onClick={() => onOpenChange(false)} disabled={pending}>
              Cancel
            </Button>
            <Button type="submit" className="h-11 sm:h-8" disabled={pending || !profileId}>
              {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
              {agent ? "Save changes" : "Create agent"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
