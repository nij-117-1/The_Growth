// src/features/voice/lib/speaker.ts
/**
 * Read-aloud player. Only one passage of text plays at a time: starting another one stops the
 * current one. Uses the user's text-to-speech endpoint (/api/voice/speak). When that endpoint is
 * not set up, it falls back to the browser's built-in voice so reading still works.
 */
import { toast } from "sonner";
import { stripMarkdown, toPassages } from "./speech-text";

type Listener = () => void;

let activeId: string | null = null;
let session = 0;
let audio: HTMLAudioElement | null = null;
let audioUrl: string | null = null;
const listeners = new Set<Listener>();

function emit() {
  for (const listener of listeners) listener();
}

export function subscribeSpeaking(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getSpeakingId(): string | null {
  return activeId;
}

function releaseAudio() {
  if (audio) {
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
    audio = null;
  }
  if (audioUrl) {
    URL.revokeObjectURL(audioUrl);
    audioUrl = null;
  }
  if (typeof window !== "undefined") window.speechSynthesis?.cancel();
}

export function stopSpeaking(): void {
  session++;
  activeId = null;
  releaseAudio();
  emit();
}

/** Resolves when the passage ends or is stopped. Rejects only when the audio itself fails. */
function playUrl(url: string, mySession: number, rate: number): Promise<void> {
  return new Promise((resolve, reject) => {
    if (mySession !== session) return resolve();
    const player = new Audio(url);
    audio = player;
    player.playbackRate = rate;
    player.onended = () => resolve();
    player.onerror = () => reject(new Error("The audio could not be played."));
    player.play().catch(reject);
  });
}

function speakWithBrowser(passage: string, mySession: number, { lang, rate = 1 }: SpeakOptions): Promise<void> {
  return new Promise((resolve) => {
    if (mySession !== session || !("speechSynthesis" in window)) return resolve();
    const utterance = new SpeechSynthesisUtterance(passage);
    utterance.rate = rate;
    if (lang) {
      utterance.lang = lang;
      // Some browsers ignore `lang` alone, so also pick a matching voice when there is one.
      const prefix = lang.slice(0, 2);
      const voice = window.speechSynthesis.getVoices().find((item) => item.lang.toLowerCase().startsWith(prefix));
      if (voice) utterance.voice = voice;
    }
    utterance.onend = () => resolve();
    utterance.onerror = () => resolve();
    window.speechSynthesis.speak(utterance);
  });
}

export interface SpeakOptions {
  /** True when the user's text-to-speech endpoint is set up. Otherwise the browser voice is used. */
  serverVoice: boolean;
  /** BCP 47 tag of the text. Sets the browser voice; a server voice detects the language itself. */
  lang?: string;
  /** Playback speed, 1 by default. */
  rate?: number;
}

/** Reads the text aloud. `id` identifies the control that started it, so its button can show "stop". */
export async function speak(id: string, markdown: string, options: SpeakOptions): Promise<void> {
  const { serverVoice, rate = 1 } = options;
  stopSpeaking();
  const mySession = session;
  activeId = id;
  emit();

  const text = stripMarkdown(markdown);
  const passages = toPassages(text);

  try {
    for (const passage of passages) {
      if (mySession !== session) return;
      if (!serverVoice) {
        await speakWithBrowser(passage, mySession, options);
        continue;
      }

      const response = await fetch("/api/voice/speak", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: passage }),
        credentials: "same-origin",
      });

      if (mySession !== session) return;
      if (!response.ok) {
        const body = (await response.json().catch(() => ({}))) as { error?: string; code?: string };
        if (body.code === "not-configured") {
          // Setup changed since the page loaded. Read with the browser voice from here on.
          await speakWithBrowser(passage, mySession, options);
          continue;
        }
        throw new Error(body.error ?? "Could not read this text aloud.");
      }

      const url = URL.createObjectURL(await response.blob());
      audioUrl = url;
      await playUrl(url, mySession, rate);
      if (audioUrl === url) {
        URL.revokeObjectURL(url);
        audioUrl = null;
      }
    }
  } catch (error) {
    if (mySession === session) {
      toast.error(error instanceof Error ? error.message : "Could not read this text aloud.");
    }
  } finally {
    if (mySession === session) {
      activeId = null;
      releaseAudio();
      emit();
    }
  }
}
