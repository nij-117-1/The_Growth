"use client";

// src/features/ai/components/ai-settings-form.tsx
/**
 * Form for an OpenAI-compatible model configuration. Used for personal AI
 * settings and, with `scope="shared"`, for the admin-wide fallback key.
 * The stored API key is never sent back; the field stays empty and the
 * placeholder shows whether a key is already saved.
 */
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import type { ActionResult } from "../actions/settings";
import type { AiSettingsInput, AiSettingsView } from "../types";

interface AiSettingsFormProps {
  scope: "user" | "shared";
  initial: AiSettingsView;
  onSave: (input: AiSettingsInput) => Promise<ActionResult<AiSettingsView>>;
  onClear?: () => Promise<ActionResult>;
}

export function AiSettingsForm({ scope, initial, onSave, onClear }: AiSettingsFormProps) {
  const [settings, setSettings] = useState<AiSettingsView>(initial);
  const [modelName, setModelName] = useState(initial.modelName);
  const [baseUrl, setBaseUrl] = useState(initial.baseUrl);
  const [apiKey, setApiKey] = useState("");
  const [pending, startTransition] = useTransition();

  const title = scope === "shared" ? "Shared AI key" : "Your AI settings";
  const description =
    scope === "shared"
      ? "Used by any user who has not added their own key. Only admins can see or change it."
      : "Your key is encrypted on the server and used only for your requests. It is never shown again.";

  function submit() {
    startTransition(async () => {
      const result = await onSave({ modelName, baseUrl, apiKey });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setSettings(result.data);
      setApiKey("");
      toast.success("AI settings saved.");
    });
  }

  function clear() {
    if (!onClear) return;
    startTransition(async () => {
      const result = await onClear();
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setSettings({ modelName: "", baseUrl: "", hasApiKey: false, updatedAt: null });
      setModelName("");
      setBaseUrl("");
      setApiKey("");
      toast.success("Cleared.");
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        <div className="grid gap-2">
          <Label htmlFor={`${scope}-model`}>Model name</Label>
          <Input
            id={`${scope}-model`}
            value={modelName}
            onChange={(e) => setModelName(e.target.value)}
            placeholder="gpt-4o-mini"
            autoComplete="off"
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor={`${scope}-base`}>Base URL (optional)</Label>
          <Input
            id={`${scope}-base`}
            value={baseUrl}
            onChange={(e) => setBaseUrl(e.target.value)}
            placeholder="https://api.openai.com/v1"
            autoComplete="off"
          />
          <p className="text-xs text-muted-foreground">Leave empty for OpenAI. Any OpenAI-compatible endpoint works.</p>
        </div>
        <div className="grid gap-2">
          <Label htmlFor={`${scope}-key`}>API key</Label>
          <Input
            id={`${scope}-key`}
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder={settings.hasApiKey ? "Saved. Enter a new key to replace it." : "sk-..."}
            autoComplete="new-password"
          />
        </div>
      </CardContent>
      <CardFooter className="flex justify-between gap-2">
        <div>
          {onClear && settings.hasApiKey && (
            <Button variant="outline" onClick={clear} disabled={pending}>
              Remove key
            </Button>
          )}
        </div>
        <Button onClick={submit} disabled={pending}>
          {pending ? "Saving..." : "Save"}
        </Button>
      </CardFooter>
    </Card>
  );
}
