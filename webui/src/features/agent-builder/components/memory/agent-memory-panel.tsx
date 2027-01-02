/** One agent on the Memory page: switches, memory files with an editor, and recent changes. */
"use client";

import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { deleteTopicFile, type MemoryAgentSummary } from "../../actions/memory-actions";
import { fileLabel, INDEX_FILE, isSharedKey, type Ability } from "../../lib/memory-text";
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
  const [busy, startBusy] = useTransition();
  const files = data?.files ?? [];
  // A file with an edit stays open even if it was removed meanwhile, so the text is not lost.
  const file = files.find((item) => item.path === path) ?? (draft ? { path, content: "" } : files[0]);

  // A shared file's path is its stored key. Editing one changes it for every agent that uses it.
  const shared = file ? isSharedKey(file.path) : false;
  const own = files.filter((item) => !isSharedKey(item.path));
  const common = files.filter((item) => isSharedKey(item.path));

  function openFile(next: string) {
    if (next === file?.path || !confirmDiscard(draft)) return;
    onDraftChange(null);
    setPath(next);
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
        <CardTitle className="text-base wrap-anywhere">Files for {agent.name}</CardTitle>
        <CardDescription>
          Everything this agent reads about you. These files are sent to the AI model when you chat with it, and the agent may update them. Do not store secrets.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <AbilitySwitches
          agentId={agent.id}
          allowed={agent.allowed}
          on={agent.on}
          onChanged={(ability, on) => {
            onAbilityChanged(ability, on);
            reload();
          }}
          everywhere={data?.everywhere}
          beforeScopeChange={() => confirmDiscard(draft)}
          onScopeChanged={() => {
            onDraftChange(null);
            reload();
          }}
        />

        {error ? (
          <div role="alert" className="flex flex-wrap items-center gap-2 text-sm text-destructive">
            <span>{error}</span>
            <Button variant="outline" size="sm" className="h-11 md:h-7" onClick={reload}>Try again</Button>
          </div>
        ) : !data ? (
          <div role="status" aria-label="Loading files" className="flex justify-center py-8">
            <Loader2 className="animate-spin text-muted-foreground" aria-hidden="true" />
          </div>
        ) : !file ? (
          <p className="text-sm text-muted-foreground">This agent can access no files. Switch one on above, if it is allowed.</p>
        ) : (
          <>
            {[
              { label: "Only this agent", items: own },
              { label: "Shared with other agents", items: common },
            ].map(
              ({ label, items }) =>
                items.length > 0 && (
                  <div key={label} role="group" aria-label={label} className="space-y-1.5">
                    <p className="text-xs font-medium text-muted-foreground">{label}</p>
                    <div className="flex flex-wrap gap-2">
                      {items.map((item) => (
                        <Button
                          key={item.path}
                          variant="outline"
                          aria-pressed={item.path === file.path}
                          onClick={() => openFile(item.path)}
                          className={cn("h-11 max-w-full font-mono text-xs md:h-8", item.path === file.path && "bg-muted font-semibold")}
                        >
                          <span className="truncate">{item.skill ? `${fileLabel(item.path)} · ${item.skill}` : fileLabel(item.path)}</span>
                        </Button>
                      ))}
                    </div>
                  </div>
                ),
            )}
            <MemoryFileEditor
              key={file.path}
              agentId={shared ? null : agent.id}
              path={file.path}
              saved={file.content}
              draft={draft}
              onDraftChange={onDraftChange}
              onSaved={reload}
              onReload={reload}
              placeholder={file.path === INDEX_FILE ? "# Memory\n- Name:\n- Preferences:" : "Empty"}
              actions={
                file.path.startsWith("topics/") && (
                  <TwoTapDeleteButton key={file.path} label={file.path} onConfirm={() => removeTopic(file.path)} busy={busy} className="h-11 md:h-8" />
                )
              }
            />
          </>
        )}
        <RecentChanges key={shared ? file!.path : agent.id} scope={shared ? { file: file!.path } : { agentId: agent.id }} version={version} onUndone={reload} />
      </CardContent>
    </Card>
  );
}
