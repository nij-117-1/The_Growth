// src/features/tools/text-to-speech/components/TextToSpeechPage.tsx
/**
 * Type or paste text, then hear it read aloud with a browser voice. Keeps a
 * short history. States are always visible: idle, speaking (with Stop),
 * unsupported browser and error.
 */
"use client";

import { useCallback, useEffect, useState, useSyncExternalStore, useTransition } from "react";
import { toast } from "sonner";
import { AudioLines, Loader2, Square, Trash2, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { VoiceTextarea } from "@/features/voice";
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
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [pending, startTransition] = useTransition();
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    if (!confirmClear) return;
    const timer = setTimeout(() => setConfirmClear(false), 4000);
    return () => clearTimeout(timer);
  }, [confirmClear]);

  useEffect(() => {
    // Browsers load voices asynchronously and announce them with "voiceschanged".
    const refreshVoices = () => setVoices(listVoices());
    window.speechSynthesis?.addEventListener("voiceschanged", refreshVoices);
    return () => {
      window.speechSynthesis?.removeEventListener("voiceschanged", refreshVoices);
      stopSpeaking();
    };
  }, []);

  // Loads the recent list. Also used by the "Try again" button after a failed load.
  const fetchHistory = useCallback(() => {
    loadSpeechHistory().then((result) => {
      if (result.ok) {
        setHistory(result.data);
        setHistoryError(null);
      } else {
        setHistoryError(result.error);
      }
      setLoaded(true);
    });
  }, []);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const retryHistory = () => {
    setLoaded(false);
    setHistoryError(null);
    fetchHistory();
  };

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
    if (!confirmClear) {
      setConfirmClear(true);
      return;
    }
    setConfirmClear(false);
    const result = await clearSpeechHistory();
    if (result.ok) setHistory(result.data);
    else toast.error(result.error);
  };

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4">
      <header className="space-y-1">
        <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight sm:text-2xl">
          <AudioLines className="size-5" aria-hidden /> Text to Speech
        </h1>
        <p className="text-sm text-muted-foreground">
          Reads with a voice installed in your browser or device, up to {MAX_SPEECH_CHARS} characters. Voices marked online send the text to that voice&apos;s provider.
        </p>
      </header>
      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
      <Card>
        <CardHeader className="sr-only">
          <CardTitle>New speech</CardTitle>
          <CardDescription>Choose a voice and enter text.</CardDescription>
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
              <SelectTrigger id="tts-voice" className="h-11 w-full md:h-8 data-[size=default]:h-11 md:data-[size=default]:h-8">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={DEFAULT_VOICE}>System default</SelectItem>
                {voices.map((item) => (
                  <SelectItem key={item.voiceURI} value={item.voiceURI}>
                    {item.name} ({item.lang}){item.localService ? "" : " · online"}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="tts-text">Text to speak</Label>
            <VoiceTextarea
              id="tts-text"
              rows={8}
              className="min-h-40 scroll-mb-24 text-base md:text-sm"
              value={text}
              maxLength={MAX_SPEECH_CHARS}
              placeholder="Type or paste text, for example: Good morning. Your meeting starts at ten."
              onChange={(event) => setText(event.target.value)}
              onKeyDown={(event) => {
                // Ctrl+Enter (or Cmd+Enter) reads aloud, for people who use the keyboard.
                if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
                  event.preventDefault();
                  if (supported && !speaking && text.trim()) read(text);
                }
              }}
            />
            <p className="text-xs text-muted-foreground">
              {text.length} / {MAX_SPEECH_CHARS}
              <span className="hidden md:inline"> · Ctrl+Enter reads aloud</span>
            </p>
          </div>
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          <p role="status" aria-live="polite" className="flex min-h-5 items-center gap-2 text-sm text-muted-foreground">
            {speaking && (
              <>
                <Loader2 className="size-4 motion-safe:animate-spin" aria-hidden /> Speaking…
              </>
            )}
          </p>
          <div className="sticky bottom-0 -mx-1 flex flex-wrap gap-2 border-t bg-card/95 px-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur">
            {speaking ? (
              <Button onClick={stop} className="h-11 flex-1 sm:flex-none">
                <Square className="size-4" /> Stop
              </Button>
            ) : (
              <Button
                onClick={() => read(text)}
                disabled={!supported || !text.trim()}
                aria-keyshortcuts="Control+Enter Meta+Enter"
                className="h-11 flex-1 sm:flex-none"
              >
                <Volume2 className="size-4" /> Read aloud
              </Button>
            )}
            <Button variant="ghost" className="h-11" onClick={() => setText("")} disabled={!text || speaking}>
              Clear text
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <CardTitle className="text-base">Recent</CardTitle>
          <Button
            variant={confirmClear ? "destructive" : "ghost"}
            className="h-11"
            aria-label={confirmClear ? "Tap again to clear recent speech" : "Clear recent speech"}
            onClick={clearHistory}
            disabled={history.length === 0 || pending}
          >
            <Trash2 className="size-4" />
            {confirmClear && "Tap again"}
          </Button>
        </CardHeader>
        <CardContent className="space-y-2">
          <p className="text-xs text-muted-foreground">
            Saved to your account: the text and voice name of your last 30 readings. Clear them at any time.
          </p>
          {historyError && (
            <Alert variant="destructive">
              <AlertDescription className="space-y-2">
                <span className="block">{historyError}</span>
                <Button variant="outline" className="h-11 sm:h-8" onClick={retryHistory}>
                  Try again
                </Button>
              </AlertDescription>
            </Alert>
          )}
          {!loaded && <p className="text-sm text-muted-foreground">Loading…</p>}
          {loaded && !historyError && history.length === 0 && (
            <p className="text-sm text-muted-foreground">Nothing read yet. Type a sentence above and press Read aloud; it will appear here.</p>
          )}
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
                    className="h-11 w-11 shrink-0 sm:h-8 sm:w-8"
                    disabled={speaking}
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
    </div>
  );
}
