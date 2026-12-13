"use client";

// src/features/tools/agent/components/AgentChat.tsx
/** Conversation with one agent, including the approval card for tool calls that need a decision. */
import { useState } from "react";
import { Mic, MicOff, Send, ShieldAlert, Trash2 } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useSpeechInput } from "@/features/tools/speech-input/hooks/useSpeechInput";
import { appendTranscript } from "@/features/tools/chatbot/lib/voice-text";
import { MarkdownContent } from "@/components/ui/markdown-content";
import type { AgentMessage, PendingApproval } from "../types";

interface Props {
  agentName: string;
  messages: AgentMessage[];
  pending: PendingApproval | null;
  busy: boolean;
  error: string | null;
  hasThread: boolean;
  onSend: (text: string) => void;
  onApprove: (args?: Record<string, unknown>) => void;
  onDeny: () => void;
  onDeleteChat: () => void;
}

export function AgentChat(props: Props) {
  const { agentName, messages, pending, busy, error, hasThread, onSend, onApprove, onDeny, onDeleteChat } = props;
  const [draft, setDraft] = useState("");
  const voice = useSpeechInput((text) => setDraft((prev) => appendTranscript(prev, text)));

  const send = () => {
    const text = draft.trim();
    if (!text || busy) return;
    setDraft("");
    onSend(text);
  };

  return (
    <Card className="flex min-h-[560px] flex-col">
      <CardHeader className="flex-row items-center justify-between space-y-0 border-b">
        <div>
          <CardTitle className="text-base">{agentName}</CardTitle>
          <CardDescription>Tool calls follow the approval policy set on this agent.</CardDescription>
        </div>
        {hasThread && (
          <Button variant="ghost" size="sm" onClick={onDeleteChat} disabled={busy} aria-label="Delete chat">
            <Trash2 className="size-4" />
          </Button>
        )}
      </CardHeader>

      <CardContent className="flex flex-1 flex-col gap-4 py-4">
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <div className="flex-1 space-y-3 overflow-y-auto" aria-label="Conversation">
          {messages.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">Try a prompt to start.</p>}
          {messages.map((message) => (
            <MessageRow key={message.id} message={message} />
          ))}
          {busy && <p className="text-sm text-muted-foreground">Working…</p>}
        </div>

        {pending && (
          <ApprovalCard key={pending.callId} pending={pending} disabled={busy} onApprove={onApprove} onDeny={onDeny} />
        )}

        <div className="space-y-2">
          <div className="flex items-end gap-2 rounded-md border p-2">
            <Textarea
              aria-label="Message"
              placeholder="Type a message"
              rows={2}
              className="min-h-10 resize-none border-0 shadow-none focus-visible:ring-0"
              value={draft}
              disabled={busy || pending !== null}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  send();
                }
              }}
            />
            {voice.supported && (
              <Button
                variant={voice.listening ? "destructive" : "outline"}
                size="icon"
                aria-label={voice.listening ? "Stop voice input" : "Start voice input"}
                onClick={voice.listening ? voice.stop : voice.start}
                disabled={busy || pending !== null}
              >
                {voice.listening ? <MicOff className="size-4" /> : <Mic className="size-4" />}
              </Button>
            )}
            <Button onClick={send} disabled={busy || pending !== null || !draft.trim()} aria-label="Send message">
              <Send className="size-4" />
            </Button>
          </div>
          {voice.error && <p className="text-xs text-destructive">{voice.error}</p>}
          {pending && <p className="text-xs text-muted-foreground">Answer the approval request above to continue.</p>}
        </div>
      </CardContent>
    </Card>
  );
}

function MessageRow({ message }: { message: AgentMessage }) {
  if (message.role === "tool") {
    return (
      <div className="rounded-md border bg-muted/40 p-2 text-xs">
        <div className="mb-1 flex items-center gap-2">
          <Badge variant={message.isError ? "destructive" : "secondary"} className="font-mono">
            {message.toolName ?? "tool"}
          </Badge>
          {message.isError && <span className="text-destructive">failed</span>}
        </div>
        <pre className="max-h-40 overflow-auto whitespace-pre-wrap break-words font-mono">{message.content}</pre>
      </div>
    );
  }

  const isUser = message.role === "user";
  return (
    <div className={`flex flex-col gap-1 ${isUser ? "items-end" : "items-start"}`}>
      {message.content && (
        <div className={`max-w-[85%] rounded-lg px-3 py-2 text-sm ${isUser ? "bg-primary text-primary-foreground" : "border bg-card"}`}>
          {isUser ? <p className="whitespace-pre-wrap break-words">{message.content}</p> : <MarkdownContent content={message.content} className="max-w-none" />}
        </div>
      )}
      {message.toolCalls?.map((call) => (
        <p key={call.id} className="font-mono text-xs text-muted-foreground">
          calls {call.name}
        </p>
      ))}
    </div>
  );
}

function ApprovalCard({
  pending,
  disabled,
  onApprove,
  onDeny,
}: {
  pending: PendingApproval;
  disabled: boolean;
  onApprove: (args?: Record<string, unknown>) => void;
  onDeny: () => void;
}) {
  const initialArgs = JSON.stringify(pending.args, null, 2);
  const [argsText, setArgsText] = useState(initialArgs);
  const [argsError, setArgsError] = useState<string | null>(null);
  const editable = pending.mode === "ask-edit";

  const approve = () => {
    if (!editable) {
      onApprove();
      return;
    }
    try {
      const parsed: unknown = JSON.parse(argsText);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Arguments must be a JSON object.");
      setArgsError(null);
      onApprove(parsed as Record<string, unknown>);
    } catch (cause) {
      setArgsError(cause instanceof Error ? cause.message : "Arguments are not valid JSON.");
    }
  };

  return (
    <div className="space-y-3 rounded-md border border-amber-500/50 bg-amber-500/5 p-3">
      <div className="flex items-center gap-2 text-sm font-medium">
        <ShieldAlert className="size-4" /> Approve tool call?
      </div>
      <p className="font-mono text-sm">{pending.name}</p>
      <div className="space-y-1">
        <Label htmlFor="approval-args">Arguments (JSON)</Label>
        <Textarea
          id="approval-args"
          rows={5}
          className="font-mono text-xs"
          value={argsText}
          readOnly={!editable}
          onChange={(event) => setArgsText(event.target.value)}
        />
        {argsError && <p className="text-xs text-destructive">{argsError}</p>}
      </div>
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onDeny} disabled={disabled}>
          Deny
        </Button>
        <Button onClick={approve} disabled={disabled}>
          Approve
        </Button>
      </div>
    </div>
  );
}
