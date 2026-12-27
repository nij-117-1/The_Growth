// src/features/agent-builder/components/chat/new-chat.tsx
/** An agent with no conversations yet: the greeting and the composer, ready to type. */
"use client";

import { Bot } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ChatInput } from "./chat-input";
import { PersonaBadge } from "./persona-badge";
import { StartForm } from "./start-form";
import type { ChatAgentOption } from "./chat-workspace";

export function NewChat({ agent, onSend }: { agent: ChatAgentOption; onSend: (text: string, settings?: Record<string, string>) => void }) {
  const form = agent.startForm ?? [];
  // With required fields the form is the way in; otherwise the user can also just type.
  const mustFill = form.some((field) => field.required);
  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col items-center gap-6 overflow-y-auto px-4 py-8 text-center [justify-content:safe_center]">
        <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <Bot className="size-6" aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <h3 className="flex flex-wrap items-center justify-center gap-2 text-lg font-semibold">
            How can {agent.name} help?
            {agent.persona && <PersonaBadge />}
          </h3>
          {agent.description && <p className="max-w-md text-sm text-muted-foreground">{agent.description}</p>}
        </div>
        <div className="flex w-full max-w-3xl flex-wrap justify-center gap-2">
          {!mustFill && (agent.starters ?? []).map((prompt) => (
            <Button
              key={prompt}
              variant="outline"
              className="h-auto min-h-11 max-w-full whitespace-normal rounded-full px-4 py-2 text-left font-normal max-md:w-full max-md:justify-start max-md:rounded-xl"
              onClick={() => onSend(prompt)}
            >
              {prompt}
            </Button>
          ))}
        </div>
        {form.length > 0 && (
          <StartForm agentId={agent.id} fields={form} onStart={({ message, settings }) => onSend(message, settings)} />
        )}
      </div>
      {!mustFill && <ChatInput
        draftKey={`agent-chat.draft.new.${agent.id}`}
        onSend={onSend}
        busy={false}
        loadingHistory={false}
        onStop={() => undefined}
        modelLabel={agent.kind === "a2a" ? "a remote agent" : agent.model}
      />}
    </>
  );
}
