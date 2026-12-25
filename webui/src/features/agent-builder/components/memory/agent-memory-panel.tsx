/** One agent on the Memory page: switches, memory files with an editor, and recent changes. */
"use client";

import { useState, useTransition, type FormEvent } from "react";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { createTopicFile, deleteTopicFile, type MemoryAgentSummary } from "../../actions/memory-actions";
import { INDEX_FILE, type Ability } from "../../lib/memory-text";
import { TwoTapDeleteButton } from "../two-tap-delete-button";
import { AbilitySwitches } from "./ability-switches";
import { MemoryFileEditor } from "./memory-file-editor";
import { RecentChanges } from "./recent-changes";
import { useAgentMemory } from "./use-agent-memory";
import { confirmDiscard, type Draft } from "./use-unsaved-warning";

interface AgentMemoryPanelProps {
  agent: MemoryAgentSummary;
  draft: Draft | null;
  onDraftChange: (draft: Draft | null) => void;
  onAbilityChanged: (ability: Ability, on: boolean) => void;
}

export function AgentMemoryPanel({ agent, draft, onDraftChange, onAbilityChanged }: AgentMemoryPanelProps) {
  const { data, error, version, reload } = useAgentMemory(agent.id);
  const [path, setPath] = useState<string>(INDEX_FILE);
  const [topicName, setTopicName] = useState("");
  const [busy, startBusy] = useTransition();
  const files = data?.files ?? [];
  // A file with an edit stays open even if it was removed meanwhile, so the text is not lost.
  const file = files.find((item) => item.path === path) ?? (draft ? { path, content: "" } : files[0]);

  function openFile(next: string) {
    if (next === file?.path || !confirmDiscard(draft)) return;
    onDraftChange(null);
    setPath(next);
  }

  function addTopic(event: FormEvent) {
    event.preventDefault();
    if (!topicName.trim() || !confirmDiscard(draft)) return;
    startBusy(async () => {
      const result = await createTopicFile(agent.id, topicName);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      onDraftChange(null);
      setTopicName("");
      setPath(result.path);
      reload();
    });
  }

  function removeTopic(target: string) {
    startBusy(async () => {
      const result = await deleteTopicFile(agent.id, target);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      onDraftChange(null);
      setPath(INDEX_FILE);
      toast.success(`${target} deleted. You can undo it under Recent changes.`);
      reload();
    });
  }

  return (
    // Not clipped on phones, so the editor's action bar can stick to the screen.
    <Card className="min-w-0 max-md:overflow-visible">
      <CardHeader>
        <CardTitle className="text-base wrap-anywhere">Memory for {agent.name}</CardTitle>
        <CardDescription>
          Notes this agent keeps about you. These files are sent to the AI model when you chat with it, and the agent may update them. Do not store secrets.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <AbilitySwitches agentId={agent.id} allowed={agent.allowed} on={agent.on} onChanged={onAbilityChanged} />

        {!agent.allowed.memory ? (
          <p className="text-sm text-muted-foreground">This agent keeps no memory files.</p>
        ) : error ? (
          <div role="alert" className="flex flex-wrap items-center gap-2 text-sm text-destructive">
            <span>{error}</span>
            <Button variant="outline" size="sm" className="h-11 md:h-7" onClick={reload}>Try again</Button>
          </div>
        ) : !data || !file ? (
          <div role="status" aria-label="Loading memory" className="flex justify-center py-8">
            <Loader2 className="animate-spin text-muted-foreground" aria-hidden="true" />
          </div>
        ) : (
          <>
            <div role="group" aria-label="Memory files" className="flex flex-wrap gap-2">
              {files.map((item) => (
                <Button
                  key={item.path}
                  variant="outline"
                  aria-pressed={item.path === file.path}
                  onClick={() => openFile(item.path)}
                  className={cn("h-11 max-w-full font-mono text-xs md:h-8", item.path === file.path && "bg-muted font-semibold")}
                >
                  <span className="truncate">{item.path}</span>
                </Button>
              ))}
            </div>
            <MemoryFileEditor
              key={file.path}
              agentId={agent.id}
              path={file.path}
              saved={file.content}
              draft={draft}
              onDraftChange={onDraftChange}
              onSaved={reload}
              onReload={reload}
              placeholder={file.path === INDEX_FILE ? "# Memory\n- Name:\n- Preferences:" : "Notes on this topic"}
              actions={
                file.path !== INDEX_FILE && (
                  <TwoTapDeleteButton key={file.path} label={file.path} onConfirm={() => removeTopic(file.path)} busy={busy} className="h-11 md:h-8" />
                )
              }
            />
            <form onSubmit={addTopic} className="flex gap-2">
              <Input
                value={topicName}
                onChange={(event) => setTopicName(event.target.value)}
                maxLength={50}
                placeholder="New topic, for example: cooking"
                aria-label="New topic file name"
                className="h-11 min-w-0 md:h-8 md:max-w-xs"
              />
              <Button type="submit" variant="outline" className="h-11 md:h-8" disabled={busy || !topicName.trim()}>
                <Plus aria-hidden="true" />
                Add topic
              </Button>
            </form>
          </>
        )}
        <RecentChanges scope={{ agentId: agent.id }} version={version} onUndone={reload} />
      </CardContent>
    </Card>
  );
}
