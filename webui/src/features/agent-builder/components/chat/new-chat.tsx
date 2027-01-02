// src/features/agent-builder/components/chat/new-chat.tsx
/**
 * An agent with no conversations yet: the greeting, example prompts, and the
 * composer. With no model set, the example prompts and start form are replaced by
 * a short setup step, because nothing could answer them.
 */
"use client";

import Link from "next/link";
import { useState } from "react";
import { Bot } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ChatInput } from "./chat-input";
import { isNoModel } from "./chat-model";
import { PersonaBadge } from "./persona-badge";
import { StartForm } from "./start-form";
import type { ChatAgentOption } from "./chat-workspace";

export function NewChat({ agent, onSend }: { agent: ChatAgentOption; onSend: (text: string, settings?: Record<string, string>) => void }) {
  const form = agent.startForm ?? [];
  const [skipped, setSkipped] = useState(false);
  const noModel = agent.kind === "agent" && isNoModel(agent.model);
  // The form comes first. Skipping it brings the examples and the message box.
  const asking = !noModel && !skipped && form.length > 0;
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

        {noModel && (
          <section aria-labelledby="setup-model-title" className="w-full max-w-md rounded-xl border bg-card p-4 text-left">
            <h4 id="setup-model-title" className="text-sm font-semibold">Set a model to start chatting</h4>
            <p className="mt-1 text-sm text-muted-foreground">
              {agent.name} answers with the model chosen in AI settings. Nothing is sent until one is set, and anything you type stays in the box.
            </p>
            <Button asChild className="mt-3 w-full sm:w-auto">
              <Link href="/settings/ai">Open AI settings</Link>
            </Button>
          </section>
        )}

        {!noModel && (
          <div className="flex w-full max-w-3xl flex-wrap justify-center gap-2">
            {!asking && (agent.starters ?? []).map((prompt) => (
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
        )}
        {asking && <StartForm agentId={agent.id} fields={form} onStart={({ message, settings }) => onSend(message, settings)} onSkip={() => setSkipped(true)} />}
        {skipped && (
          <Button variant="link" className="h-11 md:h-8" onClick={() => setSkipped(false)}>Use the form instead</Button>
        )}
      </div>
      {!asking && <ChatInput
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
