"use client";

// src/features/ai/components/speech-settings.tsx
/**
 * Two cards on AI Settings: one for text-to-speech and one for transcription.
 * Each takes an OpenAI-compatible base URL, model, and key. Blank fields use the
 * default chat profile. Keys are never shown after they are saved.
 */
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { SecretInput } from "./secret-input";
import { Label } from "@/components/ui/label";
import type { SpeechKind } from "../lib/store";
import { clearSpeechSettings, saveSpeechSettings } from "../actions/speech";
import type { SpeechConfigView, SpeechSettingsView } from "../types";

interface SpeechSettingsProps {
  settings: SpeechSettingsView;
}

export function SpeechSettings({ settings }: SpeechSettingsProps) {
  return (
    <div className="grid gap-4">
      <SpeechCard kind="tts" title="Text to speech" description="Turns text into audio, for example /audio/speech." view={settings.tts} />
      <SpeechCard
        kind="transcription"
        title="Transcription"
        description="Turns recorded speech into text, for example /audio/transcriptions."
        view={settings.transcription}
      />
    </div>
  );
}

interface SpeechCardProps {
  kind: SpeechKind;
  title: string;
  description: string;
  view: SpeechConfigView;
}

function SpeechCard({ kind, title, description, view }: SpeechCardProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  // Undefined means untouched: the saved address is kept and never sent to the browser.
  const [baseUrl, setBaseUrl] = useState<string | undefined>(undefined);
  const [model, setModel] = useState(view.model);
  const [voice, setVoice] = useState(view.voice);
  const [apiKey, setApiKey] = useState("");
  const id = `speech-${kind}`;

  function save() {
    startTransition(async () => {
      const result = await saveSpeechSettings(kind, { baseUrl, model, voice, apiKey });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(`${title} saved.`);
      setApiKey("");
      setBaseUrl(undefined);
      router.refresh();
    });
  }

  function clear() {
    startTransition(async () => {
      const result = await clearSpeechSettings(kind);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setBaseUrl(undefined);
      setModel("");
      setVoice("");
      setApiKey("");
      toast.success(`${title} cleared. The default chat profile is used.`);
      router.refresh();
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>
          {description} Leave the base URL or key empty to use your default model profile.
        </CardDescription>
        <Badge variant={view.configured ? "default" : "outline"} className="w-fit">
          {view.configured ? "Configured" : "Not configured: uses default profile"}
        </Badge>
      </CardHeader>
      <CardContent className="grid gap-4">
        <div className="grid gap-2">
          <Label htmlFor={`${id}-url`}>Base URL</Label>
          <Input className="h-11 text-base md:h-8 md:text-sm max-lg:pointer-coarse:h-11 max-lg:pointer-coarse:text-base" inputMode="url" id={`${id}-url`} value={baseUrl ?? ""} onChange={(e) => setBaseUrl(e.target.value)} placeholder={view.customEndpoint && baseUrl === undefined ? "Saved. Type a new address to replace it." : "https://api.example.com/v1"} autoComplete="off" />
          {view.customEndpoint && (
            <Button variant="outline" className="h-11 justify-self-start sm:h-8 max-lg:pointer-coarse:h-11" onClick={() => setBaseUrl("")} disabled={pending}>
              Use the default chat profile endpoint
            </Button>
          )}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor={`${id}-model`}>Model</Label>
            <Input className="h-11 text-base md:h-8 md:text-sm max-lg:pointer-coarse:h-11 max-lg:pointer-coarse:text-base" id={`${id}-model`} value={model} onChange={(e) => setModel(e.target.value)} placeholder={kind === "tts" ? "tts-model" : "asr-model"} autoComplete="off" />
          </div>
          {kind === "tts" && (
            <div className="grid gap-2">
              <Label htmlFor={`${id}-voice`}>Voice</Label>
              <Input className="h-11 text-base md:h-8 md:text-sm max-lg:pointer-coarse:h-11 max-lg:pointer-coarse:text-base" id={`${id}-voice`} value={voice} onChange={(e) => setVoice(e.target.value)} placeholder="Zephyr" autoComplete="off" />
            </div>
          )}
        </div>
        <div className="grid gap-2">
          <Label htmlFor={`${id}-key`}>API key</Label>
          <SecretInput
            id={`${id}-key`}
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder={view.hasApiKey ? "Saved. Enter a new key to replace it." : "Leave empty to use the chat profile key"}
          />
        </div>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          {view.configured && (
            <Button variant="outline" className="h-11 sm:h-8 max-lg:pointer-coarse:h-11" onClick={() => { if (window.confirm(`Clear ${title.toLowerCase()} settings?`)) clear(); }} disabled={pending}>
              Clear
            </Button>
          )}
          <Button className="h-11 sm:h-8 max-lg:pointer-coarse:h-11" onClick={save} disabled={pending}>
            {pending ? "Saving..." : "Save"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
