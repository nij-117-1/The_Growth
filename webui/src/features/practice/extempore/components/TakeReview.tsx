"use client";
/**
 * Step 3: listen back, check the transcript, rate yourself, then ask the AI to rate the same take.
 * The two ratings sit side by side so the difference is easy to see.
 */
import { useId, useState } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { countWords } from "../../clarity-trainer/lib/words";
import { countFillers, formatSeconds, wordsPerMinute } from "../../speech-rehearsal/lib/analyse";
import { useVoiceStatus } from "@/features/voice/context/voice-context";
import { TRANSCRIBE_ROUTE } from "@/features/voice/hooks/use-voice-input";
import { recordingToWav } from "@/features/voice/lib/audio";
import { rateTakeAction } from "../actions";
import { aiReasons, aiScores, averageOf, compareScores, CRITERIA, describeGap, SCORE_MAX, SCORE_MIN, type CriterionKey, type Scores } from "../lib/rating";
import type { ExtemporeTake } from "../lib/take";

const MAX_TRANSCRIBE_SECONDS = 300;
const when = (at: string) => new Date(at).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

interface Props {
  /** The take plus a playback URL for this session only (never stored). */
  take: ExtemporeTake & { url: string };
  onChange: (take: ExtemporeTake) => void;
  onDelete: () => void;
  onAgain: () => void;
  onNewTopic: () => void;
}

export function TakeReview({ take, onChange, onDelete, onAgain, onNewTopic }: Props) {
  const [text, setText] = useState(take.transcript ?? "");
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { transcription } = useVoiceStatus();
  const words = countWords(text);
  const fillers = countFillers(text);
  const pace = wordsPerMinute(words, take.seconds);

  const saveText = () => {
    if (text !== (take.transcript ?? "")) onChange({ ...take, transcript: text });
  };

  const transcribe = async (blob: Blob) => {
    setBusy(true);
    setError("");
    try {
      const form = new FormData();
      form.append("file", await recordingToWav(blob), "speech.wav");
      const response = await fetch(TRANSCRIBE_ROUTE, { method: "POST", body: form, credentials: "same-origin" });
      const body = (await response.json().catch(() => ({}))) as { text?: string; error?: string };
      if (!response.ok || !body.text) setError(body.error ?? "Transcription failed. Try again.");
      else {
        setText(body.text);
        onChange({ ...take, transcript: body.text });
      }
    } catch {
      setError("Could not send the recording. Check your connection.");
    } finally {
      setBusy(false);
    }
  };

  const ask = async () => {
    setBusy(true);
    setError("");
    try {
      const transcript = text.trim();
      const result = await rateTakeAction({
        topic: take.topic,
        transcript,
        seconds: take.seconds,
        targetSeconds: take.targetSeconds,
        pauses: take.pauses ?? [],
        fillers: fillers.map((item) => `${item.word} ×${item.count}`),
      });
      if (!result.ok) setError(result.error);
      else onChange({ ...take, transcript, ai: { rating: result.data, ratedAt: new Date().toISOString(), basis: transcript } });
    } catch {
      setError("Could not reach the AI. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  const heading = take.legacy ? "Earlier rehearsal" : take.source === "story" ? "Story telling" : "Speech";

  return (
    <article className="space-y-5" aria-labelledby={`${take.id}-title`}>
      <header className="space-y-1">
        <p className="text-xs text-muted-foreground">{heading} · {when(take.at)}</p>
        <h2 id={`${take.id}-title`} className="text-lg font-semibold leading-snug">{take.topic}</h2>
      </header>

      <audio controls src={take.url} className="w-full" aria-label={`Your take from ${when(take.at)}`} />

      <ul className="grid gap-2 text-sm sm:grid-cols-3">
        <li className="rounded-md bg-muted p-3">
          <span className="block text-xs text-muted-foreground">Spoke for</span>
          {formatSeconds(take.seconds)} of {formatSeconds(take.targetSeconds)} set
        </li>
        <li className="rounded-md bg-muted p-3">
          <span className="block text-xs text-muted-foreground">Long pauses (2 s or more)</span>
          {take.pauses === null ? "Could not measure" : take.pauses.length ? `${take.pauses.length}, longest ${Math.max(...take.pauses)} s` : "None"}
          <span className="block text-xs text-muted-foreground">Rough, noise affects it. A planned pause is fine.</span>
        </li>
        <li className="rounded-md bg-muted p-3">
          <span className="block text-xs text-muted-foreground">Words and fillers</span>
          {words ? `${words} words${pace ? `, about ${pace} a minute` : ""}` : "No transcript yet"}
          {words > 0 && <span className="block text-xs text-muted-foreground">Fillers: {fillers.length ? fillers.map((item) => `${item.word} ×${item.count}`).join(", ") : "none found"}. Transcripts often drop “um”, so listen too.</span>}
        </li>
      </ul>

      <section aria-labelledby={`${take.id}-transcript`} className="space-y-2">
        <h3 id={`${take.id}-transcript`} className="text-sm font-semibold">What you said</h3>
        {transcription && take.seconds <= MAX_TRANSCRIBE_SECONDS && take.blob.size > 0 ? (
          <div className="space-y-1">
            <Button variant="outline" className="h-11" disabled={busy} onClick={() => void transcribe(take.blob)}>
              {busy ? "Transcribing…" : "Get a transcript"}
            </Button>
            <p className="text-xs text-muted-foreground">This sends the audio to the transcription service set in AI Settings.</p>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">
            {transcription ? "Takes over 5 minutes are too long to transcribe." : "No transcription is set up (AI Settings)."} You can type what you said.
          </p>
        )}
        <Textarea aria-label="Transcript" placeholder="Type or paste what you said" className="text-base" rows={5} maxLength={8000} value={text} onChange={(event) => setText(event.target.value)} onBlur={saveText} />
      </section>

      {take.legacy ? (
        <p className="rounded-lg bg-muted p-3 text-sm text-muted-foreground">This take is from Speech Rehearsal, before Extempore. You can listen and keep the transcript. Record a new take to rate it.</p>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          <SelfRating self={take.self} onChange={(self) => onChange({ ...take, self })} />
          <AiPanel take={take} text={text} busy={busy} canAsk={words > 0 && !busy} onAsk={() => void ask()} />
        </div>
      )}

      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

      <div className="flex flex-wrap gap-2 border-t pt-4">
        <Button className="h-11" onClick={onAgain}>Record again on this topic</Button>
        <Button variant="outline" className="h-11" onClick={onNewTopic}>Choose another topic</Button>
        <Button
          variant={confirming ? "destructive" : "ghost"}
          className="h-11 whitespace-normal"
          onClick={() => (confirming ? onDelete() : setConfirming(true))}
          onBlur={() => setConfirming(false)}
        >
          <Trash2 aria-hidden="true" /> {confirming ? "Delete this take?" : "Delete take"}
        </Button>
      </div>
    </article>
  );
}

function SelfRating({ self, onChange }: { self?: ExtemporeTake["self"]; onChange: (self: NonNullable<ExtemporeTake["self"]>) => void }) {
  const uid = useId();
  const scores: Partial<Scores> = self?.scores ?? {};
  const note = self?.note ?? "";
  const set = (key: CriterionKey, value: number) => onChange({ scores: { ...scores, [key]: value }, note });

  return (
    <section aria-labelledby={`${uid}-self`} className="space-y-4 rounded-xl border bg-card p-4">
      <div>
        <h3 id={`${uid}-self`} className="font-semibold">Rate yourself</h3>
        <p className="text-xs text-muted-foreground">Listen first, then score each one from {SCORE_MIN} (not yet) to {SCORE_MAX} (very well).</p>
      </div>
      {CRITERIA.map((criterion) => (
        <fieldset key={criterion.key} className="space-y-1" aria-describedby={`${uid}-${criterion.key}-q`}>
          <legend className="text-sm font-medium">{criterion.label}</legend>
          <p id={`${uid}-${criterion.key}-q`} className="text-xs text-muted-foreground">{criterion.question}</p>
          <div className="flex gap-2">
            {Array.from({ length: SCORE_MAX - SCORE_MIN + 1 }, (_, i) => i + SCORE_MIN).map((n) => (
              <Button key={n} type="button" className="size-11" variant={scores[criterion.key] === n ? "secondary" : "outline"} aria-pressed={scores[criterion.key] === n} aria-label={`${criterion.label}: ${n} of ${SCORE_MAX}`} onClick={() => set(criterion.key, n)}>
                {n}
              </Button>
            ))}
          </div>
        </fieldset>
      ))}
      <label className="block text-sm font-medium">
        What I noticed (optional)
        <Textarea className="mt-1 text-base" rows={2} maxLength={300} value={note} onChange={(event) => onChange({ scores, note: event.target.value })} />
      </label>
    </section>
  );
}

function AiPanel({ take, text, busy, canAsk, onAsk }: { take: ExtemporeTake; text: string; busy: boolean; canAsk: boolean; onAsk: () => void }) {
  const uid = useId();
  const rated = take.ai;
  const stale = rated !== undefined && rated.basis !== text.trim();
  const ai = rated?.rating;
  const reasons = ai ? aiReasons(ai) : undefined;
  const rows = compareScores(take.self?.scores, ai ? aiScores(ai) : undefined);
  const selfAverage = averageOf(take.self?.scores);
  const aiAverage = ai ? averageOf(aiScores(ai)) : null;

  return (
    <section aria-labelledby={`${uid}-ai`} className="space-y-4 rounded-xl border bg-background p-4">
      <div className="flex flex-wrap items-center gap-2">
        <h3 id={`${uid}-ai`} className="font-semibold">AI rating</h3>
        <span className="rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground">AI-generated</span>
      </div>

      {!ai && !busy && <p className="text-sm text-muted-foreground">Ask for a rating on the same four points. It reads what you said, not your scores, so you can compare afterwards.</p>}
      {busy && <p role="status" className="text-sm text-muted-foreground">Rating your take…</p>}

      {ai && !busy && (
        <div className="space-y-4 text-sm">
          {stale && <p role="status" className="rounded-md bg-muted px-2 py-1 text-muted-foreground">Your transcript changed after this rating. Ask again for a fresh one.</p>}
          <p>
            <span className="font-medium">You {selfAverage ?? "–"} · AI {aiAverage}</span> average out of {SCORE_MAX}.
          </p>
          <ul className="space-y-2">
            {rows.map((row) => (
              <li key={row.key} className="rounded-md border p-3">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <span className="font-medium">{row.label}</span>
                  <span className="tabular-nums">You {row.self ?? "–"} · AI {row.ai}</span>
                </div>
                {describeGap(row.self, row.ai) && <p className="text-xs text-muted-foreground">{describeGap(row.self, row.ai)}</p>}
                {reasons && <p className="mt-1">{reasons[row.key]}</p>}
              </li>
            ))}
          </ul>
          <div className="space-y-1">
            <p><span className="font-medium">Strongest:</span> {ai.strongest}</p>
            <p><span className="font-medium">Next take, try:</span> {ai.next_step}</p>
          </div>
        </div>
      )}

      <div className="space-y-1">
        <Button variant={ai ? "ghost" : "secondary"} className="h-11" disabled={!canAsk} onClick={onAsk}>
          {busy ? "Rating…" : ai ? "Ask AI again" : "Ask AI to rate this take"}
        </Button>
        <p className="text-xs text-muted-foreground">
          {canAsk
            ? "Sends the topic, the transcript, the timing, pauses and filler words to the AI model in your settings. Not your audio or your scores."
            : "Get a transcript or type what you said first. The rating reads the words."}
        </p>
      </div>
    </section>
  );
}
