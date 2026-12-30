// src/features/utilities/text-to-speech/components/TextToSpeechPage.tsx
/**
 * Type or paste text, then hear it read aloud with a browser voice, at a chosen
 * speed, with pause and resume. Keeps a short history. States are always
 * visible: idle, speaking, paused, unsupported browser and error.
 */
"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore, useTransition } from "react";
import { toast } from "sonner";
import { AudioLines, Pause, Play, Square, Trash2, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { VoiceTextarea } from "@/features/voice";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { usePersistedState } from "@/features/learning/explainer/hooks/usePersistedState";
import { clearSpeechHistory, loadSpeechHistory, recordSpeech } from "../actions";
import { isSpeechOutputSupported, listVoices, speakText, stopSpeaking } from "../lib/browser-speech";
import { MAX_SPEECH_CHARS, validateSpeechText, type SpeechEntry } from "../lib/history";
import { toSpeechParts } from "../lib/parts";
import { estimateSecondsLeft, formatDuration, SAMPLE_TEXTS } from "../lib/follow";

const DEFAULT_VOICE = "__default__";
const RATES = ["0.75", "1", "1.25", "1.5", "2"];
const SELECT_CLASS = "h-11 w-full sm:h-11 lg:h-8 data-[size=default]:h-11 lg:data-[size=default]:h-8";

/** Voices in the browser's language come first, then the rest by language. */
function sortedVoices(): SpeechSynthesisVoice[] {
  const mine = navigator.language.slice(0, 2);
  const rank = (voice: SpeechSynthesisVoice) => (voice.lang.startsWith(mine) ? 0 : 1);
  return [...listVoices()].sort((a, b) => rank(a) - rank(b) || a.lang.localeCompare(b.lang));
}

type Playback =
  | { status: "idle" }
  | { status: "speaking" | "paused"; source: string; index: number; total: number };

const noSubscribe = () => () => undefined;
const notSupportedOnServer = () => false;

// Adopted design (design-lab, 2026-12-30). Differs on purpose: a follow-along list of passages (the one being read is
// highlighted and each can be tapped to start there), an estimated time left, and sample texts in the empty box.
export function TextToSpeechPage() {
  const supported = useSyncExternalStore(noSubscribe, isSpeechOutputSupported, notSupportedOnServer);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const voicePref = usePersistedState<string>({ key: "tools.text-to-speech.voice.v1", initialValue: DEFAULT_VOICE });
  const ratePref = usePersistedState<string>({ key: "tools.text-to-speech.rate.v1", initialValue: "1" });
  const [text, setText] = useState("");
  const [playback, setPlayback] = useState<Playback>({ status: "idle" });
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
    const refreshVoices = () => setVoices(sortedVoices());
    // Some browsers have the voices ready already and never fire the event.
    queueMicrotask(refreshVoices);
    window.speechSynthesis?.addEventListener("voiceschanged", refreshVoices);
    return () => {
      window.speechSynthesis?.removeEventListener("voiceschanged", refreshVoices);
      stopSpeaking();
    };
  }, []);

  // Loads the recent list. Also used by the "Try again" button after a failed load.
  const fetchHistory = useCallback(() => {
    loadSpeechHistory()
      .then((result) => {
        if (result.ok) {
          setHistory(result.data);
          setHistoryError(null);
        } else {
          setHistoryError(result.error);
        }
      })
      .catch(() => setHistoryError("Recent speech could not be loaded. Check your connection."))
      .finally(() => setLoaded(true));
  }, []);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const retryHistory = () => {
    setLoaded(false);
    setHistoryError(null);
    fetchHistory();
  };

  // A saved voice that this device no longer has falls back to the system default.
  const chosen = voices.find((item) => item.voiceURI === voicePref.value);
  const voiceValue = chosen ? chosen.voiceURI : DEFAULT_VOICE;
  const rate = RATES.includes(ratePref.value) ? ratePref.value : "1";
  const speaking = playback.status === "speaking";
  const paused = playback.status === "paused";
  const busy = speaking || paused;
  const tooLong = text.length > MAX_SPEECH_CHARS;
  const source = playback.status === "idle" ? null : playback.source;
  const currentIndex = playback.status === "idle" ? -1 : playback.index;
  // The passages exactly as the voice reads them, so the list matches what is heard.
  const parts = useMemo(() => (source === null ? [] : toSpeechParts(source)), [source]);
  const secondsLeft = playback.status === "idle" ? 0 : estimateSecondsLeft(parts, playback.index, Number(rate));

  const play = (source: string, from: number, voiceURI = chosen?.voiceURI, speed = rate) => {
    speakText(source, {
      voiceURI,
      rate: Number(speed),
      from,
      onPart: (index, total) => setPlayback({ status: "speaking", source, index, total }),
      onEnd: () => setPlayback({ status: "idle" }),
      onError: (message) => {
        setPlayback({ status: "idle" });
        setError(message);
      },
    });
  };

  const read = (value: string) => {
    const problem = validateSpeechText(value) ?? (toSpeechParts(value).length ? null : "There are no words to read in this text.");
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    play(value, 0);
    if (!isSpeechOutputSupported()) return;
    startTransition(async () => {
      try {
        const result = await recordSpeech({ text: value, voice: chosen?.name ?? "System default" });
        if (result.ok) setHistory(result.data);
        else toast.error(result.error);
      } catch {
        toast.error("Speech could not be saved to history.");
      }
    });
  };

  // Pause stops the voice and remembers the passage: the browser's own pause is unreliable on phones.
  const pause = () => {
    stopSpeaking();
    setPlayback((now) => (now.status === "idle" ? now : { ...now, status: "paused" }));
  };

  const resume = () => {
    if (playback.status === "paused") play(playback.source, playback.index);
  };

  const stop = () => {
    stopSpeaking();
    setPlayback({ status: "idle" });
  };

  const changeText = (value: string) => {
    setText(value);
    setError(null);
    // The paused position belongs to the old text.
    if (paused) setPlayback({ status: "idle" });
  };

  const changeVoice = (value: string) => {
    voicePref.setValue(value);
    if (playback.status === "speaking") {
      play(playback.source, playback.index, value === DEFAULT_VOICE ? undefined : value);
    }
  };

  const changeRate = (value: string) => {
    ratePref.setValue(value);
    if (playback.status === "speaking") play(playback.source, playback.index, chosen?.voiceURI, value);
  };

  const clearHistory = async () => {
    if (!confirmClear) {
      setConfirmClear(true);
      return;
    }
    setConfirmClear(false);
    try {
      const result = await clearSpeechHistory();
      if (result.ok) setHistory(result.data);
      else toast.error(result.error);
    } catch {
      toast.error("History could not be cleared.");
    }
  };

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4">
      <header className="space-y-1">
        <h1 className="flex items-center gap-2 text-xl font-bold tracking-tight sm:text-2xl">
          <AudioLines className="size-5" aria-hidden /> Text to Speech
        </h1>
        <p className="text-sm text-muted-foreground">
          Listen instead of reading: paste an article, note or draft and hear it in your device&apos;s voice.
        </p>
      </header>
      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
      <Card>
        <CardContent className="space-y-4">
          {!supported && (
            <Alert>
              <AlertDescription>Read-aloud is not supported in this browser. Try Chrome, Edge, or Safari.</AlertDescription>
            </Alert>
          )}
          <div className="space-y-2">
            <Label htmlFor="tts-text">Text to speak</Label>
            <VoiceTextarea
              id="tts-text"
              rows={8}
              dir="auto"
              className="max-h-[50dvh] min-h-40 scroll-mb-24 text-base md:text-sm"
              value={text}
              aria-invalid={tooLong || undefined}
              aria-describedby="tts-count"
              placeholder="Type or paste text, for example: Good morning. Your meeting starts at ten."
              onChange={(event) => changeText(event.target.value)}
              onKeyDown={(event) => {
                // Ctrl+Enter (or Cmd+Enter) reads aloud, for people who use the keyboard.
                if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
                  event.preventDefault();
                  if (!supported || speaking) return;
                  if (paused) resume();
                  else if (text.trim()) read(text);
                }
              }}
            />
            <p id="tts-count" className={tooLong ? "text-xs text-destructive" : "text-xs text-muted-foreground"}>
              {text.length} / {MAX_SPEECH_CHARS}
              {tooLong && ` · remove ${text.length - MAX_SPEECH_CHARS} characters`}
              <span className="hidden md:inline"> · Ctrl+Enter reads aloud</span>
            </p>
            {!text.trim() && (
              <div className="space-y-2 pt-1">
                <p className="text-xs text-muted-foreground">Nothing typed yet. Start with a sample, or type your own text.</p>
                <div className="flex flex-wrap gap-2">
                  {SAMPLE_TEXTS.map((sample) => (
                    <Button key={sample.title} variant="outline" size="sm" onClick={() => changeText(sample.text)}>
                      {sample.title}
                    </Button>
                  ))}
                </div>
              </div>
            )}
          </div>
          <div className="grid gap-4 max-sm:grid-cols-[minmax(0,1fr)_6rem] max-sm:gap-2 sm:grid-cols-[1fr_8rem]">
            <div className="min-w-0 space-y-2">
              <Label htmlFor="tts-voice">Voice</Label>
              <Select value={voiceValue} onValueChange={changeVoice}>
                <SelectTrigger id="tts-voice" aria-describedby="tts-voice-note" className={SELECT_CLASS}>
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
              <Label htmlFor="tts-rate">Speed</Label>
              <Select value={rate} onValueChange={changeRate}>
                <SelectTrigger id="tts-rate" className={SELECT_CLASS}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {RATES.map((value) => (
                    <SelectItem key={value} value={value}>
                      {value}×
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <p id="tts-voice-note" className="text-xs text-muted-foreground">
            Voices marked online send your text to that voice&apos;s provider.
          </p>
          {error && (
            <Alert variant="destructive" role="alert">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          <p role="status" aria-live="polite" className="min-h-5 text-sm text-muted-foreground">
            {playback.status !== "idle" &&
              `${speaking ? "Speaking" : "Paused at"} part ${playback.index + 1} of ${playback.total} · about ${formatDuration(secondsLeft)} left (estimate)`}
          </p>
          {source !== null && parts.length > 0 && (
            <section aria-labelledby="tts-follow" className="space-y-2">
              <h2 id="tts-follow" className="text-sm font-medium">
                Following along
              </h2>
              <p className="text-xs text-muted-foreground">Tap a passage to start there. The highlighted one is being read.</p>
              <ol className="max-h-64 space-y-1 overflow-y-auto rounded-md border p-1">
                {parts.map((part, index) => (
                  <li key={index}>
                    <button
                      type="button"
                      aria-current={index === currentIndex ? "step" : undefined}
                      onClick={() => play(source, index)}
                      className={`min-h-11 w-full rounded-sm px-2 py-2 text-left text-sm break-words transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none ${
                        index === currentIndex ? "bg-primary/10 font-medium text-foreground ring-1 ring-inset ring-primary" : "hover:bg-muted"
                      }`}
                    >
                      {part}
                    </button>
                  </li>
                ))}
              </ol>
            </section>
          )}
          <div className="sticky bottom-0 -mx-1 flex flex-wrap gap-2 border-t bg-card/95 px-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur">
            {speaking ? (
              <Button onClick={pause} className="h-11 flex-1 sm:h-11 sm:flex-none lg:h-8">
                <Pause className="size-4" /> Pause
              </Button>
            ) : paused ? (
              <Button onClick={resume} className="h-11 flex-1 sm:h-11 sm:flex-none lg:h-8">
                <Play className="size-4" /> Resume
              </Button>
            ) : (
              <Button
                onClick={() => read(text)}
                disabled={!supported || !text.trim() || tooLong}
                aria-keyshortcuts="Control+Enter Meta+Enter"
                className="h-11 flex-1 sm:h-11 sm:flex-none lg:h-8"
              >
                <Volume2 className="size-4" /> Read aloud
              </Button>
            )}
            {busy && (
              <Button variant="outline" className="h-11 sm:h-11 lg:h-8" onClick={stop}>
                <Square className="size-4" /> Stop
              </Button>
            )}
            <Button variant="ghost" className="h-11 sm:h-11 lg:h-8" onClick={() => changeText("")} disabled={!text || speaking}>
              Clear text
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="items-center">
          <CardTitle className="text-base">Recent</CardTitle>
          <CardAction className="self-center">
          <Button
            variant={confirmClear ? "destructive" : "ghost"}
            className="h-11 max-lg:min-w-11 sm:h-11 lg:h-8"
            aria-label={confirmClear ? "Tap again to clear recent speech" : "Clear recent speech"}
            onClick={clearHistory}
            disabled={history.length === 0 || pending}
          >
            <Trash2 className="size-4" />
            {confirmClear && "Tap again"}
          </Button>
          </CardAction>
        </CardHeader>
        <CardContent className="space-y-2">
          <p className="text-xs text-muted-foreground">
            Saved to your account: the text and voice name of your last 30 readings. Clear them at any time.
          </p>
          {historyError && (
            <Alert variant="destructive" role="alert">
              <AlertDescription className="space-y-2">
                <span className="block">{historyError}</span>
                <Button variant="outline" className="h-11 sm:h-11 lg:h-8" onClick={retryHistory}>
                  Try again
                </Button>
              </AlertDescription>
            </Alert>
          )}
          {!loaded && <p className="text-sm text-muted-foreground">Loading…</p>}
          {loaded && !historyError && history.length === 0 && (
            <p className="text-sm text-muted-foreground">Nothing read yet. Paste a sentence and press Read aloud; it is kept here to replay.</p>
          )}
          <ul className="max-h-[480px] space-y-2 overflow-y-auto pr-1">
            {history.map((entry) => (
              <li key={entry.id} className="rounded-md border p-2">
                <p dir="auto" className="line-clamp-3 break-words text-sm">{entry.text}</p>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className="truncate text-xs text-muted-foreground">
                    {entry.voice || "System default"} · {new Date(entry.createdAt).toLocaleString()}
                  </span>
                  <Button
                    variant="outline"
                    className="h-11 w-11 shrink-0 sm:h-11 lg:h-8 lg:w-8"
                    disabled={!supported || speaking}
                    aria-label={`Read again: ${entry.text.slice(0, 60)}`}
                    onClick={() => {
                      // Fill the box only when it is empty, so typed text is never replaced.
                      if (!text.trim()) setText(entry.text);
                      setPlayback({ status: "idle" });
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
