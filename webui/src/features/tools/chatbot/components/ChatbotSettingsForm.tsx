"use client";

// src/features/tools/chatbot/components/ChatbotSettingsForm.tsx
/** Chatbot-wide settings: default persona, history length, and reading replies aloud. */
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { HISTORY_LIMIT_RANGE, validateHistoryLimit } from "../lib/settings-model";
import type { ChatbotController } from "../hooks/useChatbot";
import type { ChatbotSettings } from "../types";

export function ChatbotSettingsForm({ chat }: { chat: ChatbotController }) {
  const { personas, settings } = chat;
  const [draft, setDraft] = useState<ChatbotSettings>(settings);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const historyProblem = error !== null && validateHistoryLimit(draft.historyLimit) !== null;

  const save = async () => {
    const problem = validateHistoryLimit(draft.historyLimit);
    if (problem) {
      setError(problem);
      document.getElementById("chatbot-history")?.focus();
      return;
    }
    setError(null);
    setSaving(true);
    const result = await chat.saveSettings(draft);
    setSaving(false);
    if (result) setError(result);
    else toast.success("Settings saved.");
  };

  return (
    <Card className="max-w-2xl">
      <CardHeader>
        <CardTitle>Chat settings</CardTitle>
        <CardDescription>
          The chat model and API key come from Settings &gt; AI. Each persona can override the model.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="chatbot-default-persona">Default persona</Label>
          <Select value={personas.some((p) => p.id === draft.defaultPersonaId) ? draft.defaultPersonaId : chat.defaultPersonaId ?? ""} onValueChange={(value) => setDraft({ ...draft, defaultPersonaId: value })}>
            <SelectTrigger id="chatbot-default-persona" className="w-full h-11 sm:h-11 lg:h-8 data-[size=default]:h-11 lg:data-[size=default]:h-8">
              <SelectValue placeholder="Choose a persona" />
            </SelectTrigger>
            <SelectContent>
              {personas.map((persona) => (
                <SelectItem key={persona.id} value={persona.id}>
                  {persona.avatar} {persona.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="chatbot-history">History length</Label>
          <Input className="h-11 md:h-11 lg:h-8"
            id="chatbot-history"
            type="number"
            inputMode="numeric"
            min={HISTORY_LIMIT_RANGE.min}
            max={HISTORY_LIMIT_RANGE.max}
            aria-invalid={historyProblem ? true : undefined}
            aria-describedby={historyProblem ? "chatbot-history-hint chatbot-settings-error" : "chatbot-history-hint"}
            value={Number.isNaN(draft.historyLimit) ? "" : draft.historyLimit}
            onChange={(event) => {
              setError(null);
              setDraft({ ...draft, historyLimit: event.target.valueAsNumber });
            }}
          />
          <p id="chatbot-history-hint" className="text-xs text-muted-foreground">
            How many earlier messages are sent with each new one ({HISTORY_LIMIT_RANGE.min} to {HISTORY_LIMIT_RANGE.max}).
          </p>
        </div>

        <div className="flex min-h-11 items-center justify-between gap-4">
          <Label htmlFor="chatbot-autospeak" className="max-lg:min-h-11 max-lg:flex-1">Speak replies automatically</Label>
          <Switch
            id="chatbot-autospeak"
            checked={draft.autoSpeak}
            onCheckedChange={(checked) => setDraft({ ...draft, autoSpeak: checked })}
          />
        </div>

        {error && <p id="chatbot-settings-error" role="alert" className="text-sm text-destructive">{error}</p>}
        <Button className="h-11 sm:h-11 lg:h-9" onClick={save} disabled={saving}>
          {saving ? "Saving…" : "Save settings"}
        </Button>
      </CardContent>
    </Card>
  );
}
