"use client";

// src/features/tools/text-to-speech/components/TextToSpeechPage.tsx
/** Type or paste text, then hear it read aloud with a browser voice. Keeps a short history. */
import { useEffect, useState, useSyncExternalStore, useTransition } from "react";
import { toast } from "sonner";
import { AudioLines, Square, Trash2, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { clearSpeechHistory, loadSpeechHistory, recordSpeech } from "../actions";
import { isSpeechOutputSupported, listVoices, speakText, stopSpeaking } from "../lib/browser-speech";
import { MAX_SPEECH_CHARS, validateSpeechText, type SpeechEntry } from "../lib/history";

const DEFAULT_VOICE = "__default__";

const noSubscribe = () => () => undefined;
const notSupportedOnServer = () => false;

export function TextToSpeechPage() {
  const supported = useSyncExternalStore(noSubscribe, isSpeechOutputSupported, notSupportedOnServer);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>(() => listVoices());
  const [voice, setVoice] = useState(DEFAULT_VOICE);
  const [text, setText] = useState("");
  const [speaking, setSpeaking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<SpeechEntry[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    // Browsers load voices asynchronously and announce them with "voiceschanged".
    const refreshVoices = () => setVoices(listVoices());
    window.speechSynthesis?.addEventListener("voiceschanged", refreshVoices);
    return () => {
      window.speechSynthesis?.removeEventListener("voiceschanged", refreshVoices);
      stopSpeaking();
    };
  }, []);

  useEffect(() => {
    let active = true;
    loadSpeechHistory().then((result) => {
      if (!active) return;
      if (result.ok) setHistory(result.data);
      else setError(result.error);
      setLoaded(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const voiceURI = voice === DEFAULT_VOICE ? undefined : voice;
  const voiceName = voiceURI ? (voices.find((item) => item.voiceURI === voiceURI)?.name ?? voiceURI) : "System default";

  const read = (value: string) => {
    const problem = validateSpeechText(value);
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    setSpeaking(true);
    speakText(value, {
      voiceURI,
      onEnd: () => setSpeaking(false),
      onError: (message) => {
        setSpeaking(false);
        setError(message);
      },
    });
    startTransition(async () => {
      const result = await recordSpeech({ text: value, voice: voiceName });
      if (result.ok) setHistory(result.data);
      else toast.error(result.error);
    });
  };

  const stop = () => {
    stopSpeaking();
    setSpeaking(false);
  };

  const clearHistory = async () => {
    const result = await clearSpeechHistory();
    if (result.ok) setHistory(result.data);
    else toast.error(result.error);
  };

  return (
    <div className="mx-auto grid w-full max-w-5xl gap-6 lg:grid-cols-[1fr_280px]">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AudioLines className="size-5" /> New speech
          </CardTitle>
          <CardDescription>
            Speaks with a voice from this browser or device. Up to {MAX_SPEECH_CHARS} characters.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {!supported && (
            <Alert>
              <AlertDescription>Read-aloud is not supported in this browser. Try Chrome, Edge, or Safari.</AlertDescription>
            </Alert>
          )}
          <div className="space-y-2">
            <Label htmlFor="tts-voice">Voice</Label>
            <Select value={voice} onValueChange={setVoice}>
              <SelectTrigger id="tts-voice" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={DEFAULT_VOICE}>System default</SelectItem>
                {voices.map((item) => (
                  <SelectItem key={item.voiceURI} value={item.voiceURI}>
                    {item.name} ({item.lang})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="tts-text">Text to speak</Label>
            <Textarea
              id="tts-text"
              rows={8}
              value={text}
              maxLength={MAX_SPEECH_CHARS}
              placeholder="Type or paste text"
              onChange={(event) => setText(event.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              {text.length} / {MAX_SPEECH_CHARS}
            </p>
          </div>
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => read(text)} disabled={!supported || !text.trim() || speaking}>
              <Volume2 className="size-4" /> Read aloud
            </Button>
            <Button variant="outline" onClick={stop} disabled={!speaking}>
              <Square className="size-4" /> Stop audio
            </Button>
            <Button variant="ghost" onClick={() => setText("")} disabled={!text}>
              Start over
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <CardTitle className="text-base">Recent</CardTitle>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Clear recent speech"
            onClick={clearHistory}
            disabled={history.length === 0 || pending}
          >
            <Trash2 className="size-4" />
          </Button>
        </CardHeader>
        <CardContent className="space-y-2">
          {!loaded && <p className="text-sm text-muted-foreground">Loading…</p>}
          {loaded && history.length === 0 && <p className="text-sm text-muted-foreground">Nothing read yet.</p>}
          <ul className="max-h-[480px] space-y-2 overflow-y-auto pr-1">
            {history.map((entry) => (
              <li key={entry.id} className="rounded-md border p-2">
                <p className="line-clamp-3 text-sm">{entry.text}</p>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className="truncate text-xs text-muted-foreground">
                    {entry.voice || "System default"} · {new Date(entry.createdAt).toLocaleString()}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    aria-label="Play from the start"
                    onClick={() => {
                      setText(entry.text);
                      read(entry.text);
                    }}
                  >
                    <Volume2 className="size-3.5" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
