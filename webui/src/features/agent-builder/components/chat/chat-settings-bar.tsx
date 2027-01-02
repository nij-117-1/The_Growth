// src/features/agent-builder/components/chat/chat-settings-bar.tsx
/**
 * The per-chat settings an agent asks for, folded away above the messages. A field
 * saves when it loses focus; `onSaving` lets the chat wait for that before sending.
 */
"use client";

import { useId, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { saveChatSettings } from "../../actions/chat-extras-actions";
import type { ChatSettingField } from "../../prebuilt/types";

interface ChatSettingsBarProps {
  agentId: string;
  threadId: string;
  fields: ChatSettingField[];
  initial: Record<string, string>;
  onSaving: (saving: Promise<void>) => void;
}

export function ChatSettingsBar({ agentId, threadId, fields, initial, onSaving }: ChatSettingsBarProps) {
  const id = useId();
  const [values, setValues] = useState(initial);
  const [status, setStatus] = useState("Saved with this chat, and sent to the model with every message.");
  const saved = useRef(JSON.stringify(initial));
  const queue = useRef(Promise.resolve());

  function save(current: Record<string, string> = values) {
    const next = JSON.stringify(current);
    if (next === saved.current) return;
    saved.current = next;
    setStatus("Saving...");
    queue.current = queue.current.then(async () => {
      const result = await saveChatSettings(agentId, threadId, current).catch(() => ({ ok: false as const, error: "Could not save. Try again." }));
      if (!result.ok) saved.current = "";
      setStatus(result.ok ? "Saved" : result.error);
    });
    onSaving(queue.current);
  }

  const summary = fields.map((field) => values[field.key]?.trim()).filter(Boolean)[0];

  return (
    <details className="group shrink-0 border-b bg-muted/30">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-4 text-sm select-none focus-visible:ring-2 focus-visible:ring-ring md:min-h-9">
        <ChevronDown className="size-4 shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden="true" />
        <span className="shrink-0 font-medium">Chat settings</span>
        <span className="min-w-0 truncate text-muted-foreground">{summary ?? fields.map((field) => field.label).join(", ")}</span>
      </summary>
      <div className="mx-auto max-h-[40dvh] w-full max-w-3xl space-y-3 overflow-y-auto px-4 pb-3">
        {fields.map((field) => {
          const Control = field.multiline ? Textarea : Input;
          return (
            <div key={field.key} className="space-y-1">
              <Label htmlFor={`${id}-${field.key}`}>{field.label}</Label>
              {field.options ? (
                // A choice saves at once; there is no typing to wait for.
                <select
                  id={`${id}-${field.key}`}
                  value={values[field.key] ?? ""}
                  onChange={(event) => {
                    const next = { ...values, [field.key]: event.target.value };
                    setValues(next);
                    save(next);
                  }}
                  className="h-11 w-full rounded-md border border-input bg-background px-2 text-base focus-visible:ring-2 focus-visible:ring-ring md:h-9 md:text-sm"
                >
                  <option value="">Choose…</option>
                  {field.options.map((option) => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </select>
              ) : (
              <Control
                id={`${id}-${field.key}`}
                value={values[field.key] ?? ""}
                placeholder={field.placeholder}
                maxLength={field.maxLength}
                className="text-base md:text-sm"
                onChange={(event) => setValues((current) => ({ ...current, [field.key]: event.target.value }))}
                onBlur={() => save()}
              />
              )}
            </div>
          );
        })}
        <p role="status" className="text-xs text-muted-foreground">{status}</p>
      </div>
    </details>
  );
}
