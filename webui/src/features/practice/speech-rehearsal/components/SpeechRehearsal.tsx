"use client";
/** Rehearse a talk: record, replay, see time and pauses, check yourself, retake. */
import { useEffect, useRef, useState } from "react";
import { Mic, Square, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { MAX_TAKES, deleteTake, listTakes, saveTake, type Take } from "@/features/gym/studio/lib/takes";
import { useVoiceStatus } from "@/features/voice/context/voice-context";
import { TRANSCRIBE_ROUTE } from "@/features/voice/hooks/use-voice-input";
import { recordingToWav } from "@/features/voice/lib/audio";
import { countWords } from "../../clarity-trainer/lib/words";
import { recordRehearsalAction } from "../actions";
import { useRecorder } from "../hooks/useRecorder";
import { countFillers, formatSeconds, longPauses, wordsPerMinute } from "../lib/analyse";

const MAX_SECONDS = 600;
/** A longer recording is larger than the transcription service takes. */
const MAX_TRANSCRIBE_SECONDS = 300;
const TARGETS = [1, 2, 3, 5, 10];
const GOALS = ["Say my point in the first two sentences", "Keep to one main message", "Pause instead of saying um", "End with a clear last line", "Finish inside the time"];
const CHECKS = ["My opening said why this matters", "A listener could repeat my one message", "I paused between ideas", "I ended on purpose", "I met my goal"];

interface Rehearsal extends Take {
  seconds: number;
  pauses: number[] | null;
  target: number;
  goal: string;
  checks: number[];
  nervesBefore?: number;
  nervesAfter?: number;
}

type Row = Rehearsal & { url: string };

const when = (at: string) => new Date(at).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
const chip = "flex min-h-11 cursor-pointer items-center rounded-md border border-border px-3 text-sm has-checked:border-primary has-checked:bg-primary/10 has-focus-visible:ring-2 has-focus-visible:ring-ring";

async function findPauses(blob: Blob): Promise<number[] | null> {
  const context = new AudioContext();
  try {
    const audio = await context.decodeAudioData(await blob.arrayBuffer());
    return longPauses(audio.getChannelData(0), audio.sampleRate);
  } catch {
    return null;
  } finally {
    void context.close();
  }
}

function Nerves({ label, value, onChange }: { label: string; value?: number; onChange: (value: number) => void }) {
  return (
    <fieldset>
      <legend className="mb-1 text-sm">{label} (1 calm, 5 very nervous, optional)</legend>
      <div className="flex gap-2">
        {[1, 2, 3, 4, 5].map((n) => (
          <Button key={n} type="button" className="size-11" variant={value === n ? "secondary" : "outline"} aria-pressed={value === n} onClick={() => onChange(n)}>
            {n}
          </Button>
        ))}
      </div>
    </fieldset>
  );
}

export function SpeechRehearsal({ owner }: { owner: string }) {
  const [takes, setTakes] = useState<Row[] | null>(null);
  const [target, setTarget] = useState(2);
  const [goal, setGoal] = useState(GOALS[0]);
  const [before, setBefore] = useState<number>();
  const [message, setMessage] = useState("");
  const urls = useRef<string[]>([]);
  // Kept apart from other recording tools, which share the same browser store.
  const key = `speech:${owner}`;

  useEffect(() => {
    let alive = true;
    const made = urls.current;
    listTakes(key)
      .then((list) => {
        if (!alive) return;
        const rows = (list as Rehearsal[]).map((take) => ({ ...take, url: URL.createObjectURL(take.blob) }));
        made.push(...rows.map((row) => row.url));
        setTakes(rows.reverse());
      })
      .catch(() => {
        setTakes([]);
        setMessage("Saved rehearsals could not be opened. New ones last until you leave the page.");
      });
    return () => {
      alive = false;
      made.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [key]);

  const keep = async (row: Row) => {
    const take: Rehearsal & { url?: string } = { ...row };
    delete take.url;
    try {
      await saveTake(take);
    } catch {
      setMessage("This rehearsal could not be kept. It will be gone when you leave the page.");
    }
  };

  const recording = useRecorder(MAX_SECONDS, async (blob, seconds) => {
    const take: Rehearsal = { id: crypto.randomUUID(), owner: key, at: new Date().toISOString(), blob, seconds, pauses: await findPauses(blob), target: target * 60, goal, checks: [], nervesBefore: before };
    const row = { ...take, url: URL.createObjectURL(blob) };
    urls.current.push(row.url);
    setTakes((old) => [row, ...(old ?? [])]);
    setBefore(undefined);
    void recordRehearsalAction(take.id).catch(() => setMessage("The activity log was not updated."));
    await keep(row);
  });

  const update = (row: Row) => {
    setTakes((old) => old?.map((item) => (item.id === row.id ? row : item)) ?? null);
    void keep(row);
  };

  const remove = async (id: string) => {
    try {
      await deleteTake(id);
      setTakes((old) => old?.filter((take) => take.id !== id) ?? null);
    } catch {
      setMessage("That rehearsal could not be deleted.");
    }
  };

  const live = recording.state === "recording";
  const full = (takes?.length ?? 0) >= MAX_TAKES;

  return (
    <div className="grid gap-4 lg:grid-cols-[20rem_1fr]">
      <section aria-label="Set up" className="space-y-4 self-start rounded-xl border bg-card p-4">
        <fieldset disabled={live}>
          <legend className="mb-1 text-sm font-medium">Time I want (minutes)</legend>
          <div className="flex flex-wrap gap-2">
            {TARGETS.map((n) => (
              <label key={n} className={chip}>
                <input type="radio" name="target" className="sr-only" checked={target === n} onChange={() => setTarget(n)} />
                {n}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="block text-sm font-medium">
          One goal for this take
          <select className="mt-1 h-11 w-full rounded-md border border-input bg-background px-2 text-base" value={goal} disabled={live} onChange={(event) => setGoal(event.target.value)}>
            {GOALS.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>
        <Nerves label="Nerves before" value={before} onChange={setBefore} />
        <Button className="h-11 w-full" disabled={takes === null || recording.state === "starting" || (full && !live)} onClick={live ? recording.stop : recording.start}>
          {live ? <Square aria-hidden="true" /> : <Mic aria-hidden="true" />}
          {live ? "Stop" : recording.state === "starting" ? "Waiting for the microphone…" : takes?.length ? "Record another take" : "Record"}
        </Button>
        <p role="status" className="text-sm text-muted-foreground">
          {live
            ? `Recording: ${goal}. It stops by itself after 10 minutes.`
            : full
              ? `You have ${MAX_TAKES} rehearsals. Delete one to record again.`
              : "Audio stays in this browser unless you ask for a transcript. Clearing browser data removes it."}
        </p>
        {(recording.error || message) && <p role="alert" className="text-sm text-destructive">{recording.error || message}</p>}
      </section>

      <section aria-labelledby="takes" className="space-y-3">
        <h2 id="takes" className="text-lg font-semibold">Your takes</h2>
        {takes === null ? (
          <p role="status" className="text-sm text-muted-foreground">Loading…</p>
        ) : takes.length === 0 ? (
          <p className="text-sm text-muted-foreground">None yet. Try the first minute of your next talk: “The one thing I want you to remember is…”</p>
        ) : (
          takes.map((take, i) => (
            <TakeCard key={take.id} take={take} first={i === takes.length - 1 && takes.length > 1} open={i === 0} onChange={update} onDelete={() => void remove(take.id)} />
          ))
        )}
      </section>
    </div>
  );
}

function TakeCard({ take, first, open, onChange, onDelete }: { take: Row; first: boolean; open: boolean; onChange: (take: Row) => void; onDelete: () => void }) {
  const { transcription } = useVoiceStatus();
  const [confirming, setConfirming] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const words = countWords(text);
  const pace = wordsPerMinute(words, take.seconds);
  const fillers = countFillers(text);

  const transcribe = async () => {
    setBusy(true);
    setError("");
    try {
      const form = new FormData();
      form.append("file", await recordingToWav(take.blob), "speech.wav");
      const response = await fetch(TRANSCRIBE_ROUTE, { method: "POST", body: form, credentials: "same-origin" });
      const body = (await response.json().catch(() => ({}))) as { text?: string; error?: string };
      if (!response.ok || !body.text) setError(body.error ?? "Transcription failed. Try again.");
      else setText(body.text);
    } catch {
      setError("Could not send the recording. Check your connection.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <details open={open} className="rounded-xl border bg-card p-3">
      <summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium">
        {when(take.at)} · {formatSeconds(take.seconds)}
        {first ? " · your first" : ""}
      </summary>
      <div className="space-y-3 pt-2">
        <audio controls src={take.url} className="w-full" aria-label={`Rehearsal from ${when(take.at)}`} />
        <ul className="space-y-1 text-sm">
          <li>Time: {formatSeconds(take.seconds)} of {formatSeconds(take.target)} wanted</li>
          <li>
            {take.pauses === null
              ? "Pauses could not be measured in this browser."
              : take.pauses.length
                ? `${take.pauses.length} pause(s) of 2 seconds or more (longest ${Math.max(...take.pauses)}s). A planned pause is fine.`
                : "No pause of 2 seconds or more."}{" "}
            <span className="text-muted-foreground">Rough, noise affects it.</span>
          </li>
          <li>Goal: {take.goal}</li>
        </ul>

        {transcription && take.seconds <= MAX_TRANSCRIBE_SECONDS ? (
          <div className="space-y-1">
            <Button variant="outline" className="h-11" disabled={busy} onClick={() => void transcribe()}>
              {busy ? "Transcribing…" : "Get a transcript"}
            </Button>
            <p className="text-xs text-muted-foreground">This sends the audio to the transcription service set in AI Settings.</p>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">
            {transcription ? "Takes over 5 minutes are too long to transcribe." : "No transcription is set up (AI Settings)."} You can type what you said for pace and fillers.
          </p>
        )}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <Textarea aria-label="Transcript" placeholder="Transcript (optional, not saved)" className="text-base" value={text} onChange={(event) => setText(event.target.value)} />
        {words > 0 && (
          <p className="text-sm">
            {words} words{pace ? `, about ${pace} a minute` : ""}. Fillers found: {fillers.length ? fillers.map((item) => `${item.word} ×${item.count}`).join(", ") : "none"}.
            <span className="text-muted-foreground"> Transcripts often drop “um” and “uh”, so listen as well.</span>
          </p>
        )}

        <fieldset className="space-y-1">
          <legend className="text-sm font-medium">Listen back, then tick what you heard</legend>
          {CHECKS.map((check, i) => (
            <label key={check} className="flex min-h-11 items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="size-4 accent-primary"
                checked={take.checks.includes(i)}
                onChange={(event) => onChange({ ...take, checks: event.target.checked ? [...take.checks, i] : take.checks.filter((n) => n !== i) })}
              />
              {check}
            </label>
          ))}
        </fieldset>
        <Nerves label="Nerves after" value={take.nervesAfter} onChange={(nervesAfter) => onChange({ ...take, nervesAfter })} />
        {take.nervesBefore && take.nervesAfter && <p className="text-sm">Nerves: {take.nervesBefore} before, {take.nervesAfter} after.</p>}
        <Button variant="ghost" className="h-auto min-h-11 whitespace-normal" onClick={() => (confirming ? onDelete() : setConfirming(true))} onBlur={() => setConfirming(false)}>
          <Trash2 aria-hidden="true" /> {confirming ? `Delete the ${when(take.at)} rehearsal?` : "Delete"}
        </Button>
      </div>
    </details>
  );
}
