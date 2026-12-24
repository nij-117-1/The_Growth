/**
 * Browser-side queue for recorded clips. It lives at module level, not in a component, so a clip
 * that is still uploading (or that failed) survives moving to another page of the app. A clip is
 * only dropped when the server has it, when it holds no words, or when the user discards it.
 */
import type { SegmentResponse, TranscriptSegment } from "../types";

export const SEGMENT_ROUTE = "/api/live-transcription/segments";
/** Waits before each new attempt after a network or server failure. */
const RETRY_DELAYS_MS = [1500, 5000];
const REQUEST_TIMEOUT_MS = 120_000;

export interface Clip {
  sessionId: string;
  index: number;
  wav: Blob;
}

export interface UnsentClip extends Clip {
  error: string;
}

export interface QueueState {
  /** Clips waiting or uploading, per session. */
  queued: Readonly<Record<string, number>>;
  unsent: readonly UnsentClip[];
}

const EMPTY: QueueState = { queued: {}, unsent: [] };
let state: QueueState = EMPTY;
let chain: Promise<void> = Promise.resolve();
const listeners = new Set<() => void>();
const savedListeners = new Set<(sessionId: string, segment: TranscriptSegment) => void>();
const lastIndex = new Map<string, number>();
const deleted = new Set<string>();

function warnBeforeLeaving(event: BeforeUnloadEvent) {
  event.preventDefault();
}

function setState(next: QueueState) {
  state = next;
  if (typeof window !== "undefined") {
    const pending = next.unsent.length > 0 || Object.values(next.queued).some((n) => n > 0);
    if (pending) window.addEventListener("beforeunload", warnBeforeLeaving);
    else window.removeEventListener("beforeunload", warnBeforeLeaving);
  }
  listeners.forEach((listener) => listener());
}

export const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
export const getState = () => state;
export const getServerState = () => EMPTY;

export function onSaved(listener: (sessionId: string, segment: TranscriptSegment) => void) {
  savedListeners.add(listener);
  return () => void savedListeners.delete(listener);
}

/** Reserves the next position in a session, past everything saved, queued, or unsent. */
export function reserveIndex(sessionId: string, savedMax: number): number {
  const index = Math.max(savedMax, lastIndex.get(sessionId) ?? -1) + 1;
  lastIndex.set(sessionId, index);
  return index;
}

/** One upload attempt. Returns null when the clip is done with, or why it was not saved. */
async function attempt(clip: Clip): Promise<{ error: string; retry: boolean } | null> {
  const form = new FormData();
  form.append("file", clip.wav, `segment-${clip.index}.wav`);
  form.append("sessionId", clip.sessionId);
  form.append("index", String(clip.index));
  try {
    const response = await fetch(SEGMENT_ROUTE, {
      method: "POST",
      body: form,
      credentials: "same-origin",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (response.status === 422) return null; // The model heard no words. Nothing to save.
    const body = (await response.json().catch(() => ({}))) as Partial<SegmentResponse> & { error?: string };
    if (response.ok && body.segment) {
      const { segment } = body;
      savedListeners.forEach((listener) => listener(clip.sessionId, segment));
      return null;
    }
    return {
      error: body.error ?? "The server did not accept the audio.",
      retry: response.status >= 500 || response.status === 429,
    };
  } catch {
    return { error: "The connection was lost.", retry: true };
  }
}

async function send(clip: Clip): Promise<void> {
  let failure = deleted.has(clip.sessionId) ? null : await attempt(clip);
  for (const delay of RETRY_DELAYS_MS) {
    if (!failure?.retry || deleted.has(clip.sessionId)) break;
    await new Promise((resolve) => setTimeout(resolve, delay));
    failure = await attempt(clip);
  }
  const { sessionId } = clip;
  setState({
    queued: { ...state.queued, [sessionId]: Math.max(0, (state.queued[sessionId] ?? 1) - 1) },
    unsent:
      failure && !deleted.has(sessionId) ? [...state.unsent, { ...clip, error: failure.error }] : state.unsent,
  });
}

/** Uploads run one at a time, in order. */
export function enqueue(clip: Clip): void {
  const { sessionId } = clip;
  setState({ ...state, queued: { ...state.queued, [sessionId]: (state.queued[sessionId] ?? 0) + 1 } });
  chain = chain.then(() => send(clip)).catch(() => undefined);
}

/** Resolves when every clip queued so far has been saved or has moved to the unsent list. */
export function drain(): Promise<void> {
  return chain;
}

export function retryUnsent(): void {
  const clips = state.unsent;
  setState({ ...state, unsent: [] });
  clips.forEach(({ sessionId, index, wav }) => enqueue({ sessionId, index, wav }));
}

export function discardUnsent(): void {
  setState({ ...state, unsent: [] });
}

/** For a deleted session: its clips have nowhere to go. */
export function dropSession(sessionId: string): void {
  deleted.add(sessionId);
  setState({ ...state, unsent: state.unsent.filter((clip) => clip.sessionId !== sessionId) });
}
