"use client";
// Adopted design (design-lab, 2026-12-30). Differs on purpose: the typed line is shown as a progression strip of chord blocks with their note names; the block that is sounding lights up; a block can be tapped to hear that chord alone; Repeat loops the progression for practice along; Put back undoes Clear; examples fill the empty line; Enter plays. Typed input, the chord pad and Play/Stop are unchanged. Nothing leaves the browser.
/** Type chords or notes, see them in order, and hear them. Nothing leaves the browser. */
import { useEffect, useRef, useState } from "react";
import { Play, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { KEY_OF_C, parseMusic, type Sound } from "../lib/chords";
import { midiToFrequency } from "../lib/music";
import { EXAMPLES, pitchNames, soundLength, type PlayerKind } from "../lib/progression";
import { tone, useAudio } from "./audio";
import { Choices } from "./Choices";

const SPEEDS = [
  { value: 70, label: "Slow" },
  { value: 100, label: "Medium" },
  { value: 140, label: "Fast" },
] as const;
const NOTES = ["C", "D", "E", "F", "G", "A", "B", "C5"];
/** Delay before the first sound, so the audio and the highlight start together. */
const LEAD_MS = 100;

type Scheduled = { node: OscillatorNode; end: number };

export function ChordPlayer() {
  const audio = useAudio();
  const [kind, setKind] = useState<PlayerKind>("chords");
  const [texts, setTexts] = useState<Record<PlayerKind, string>>({ chords: "C Am F G", notes: "C C G G A A G" });
  const [bpm, setBpm] = useState<number>(100);
  const [repeat, setRepeat] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [active, setActive] = useState(-1);
  const [previous, setPrevious] = useState<{ kind: PlayerKind; text: string } | null>(null);
  const [error, setError] = useState("");
  const sounds = useRef<Scheduled[]>([]);
  const timers = useRef<number[]>([]);
  const text = texts[kind];
  const parsed = parseMusic(text, kind);
  const length = soundLength(bpm, kind);
  const volume = kind === "chords" ? 0.12 : 0.3;

  useEffect(() => () => timers.current.forEach((id) => window.clearTimeout(id)), []);

  const stop = () => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
    sounds.current.forEach(({ node }) => {
      try {
        node.stop();
      } catch {
        // Already finished.
      }
    });
    sounds.current = [];
    setPlaying(false);
    setActive(-1);
  };

  const later = (ms: number, fn: () => void) => {
    timers.current.push(window.setTimeout(fn, ms));
  };

  /** Books one pass of the progression. With Repeat, the next pass is booked halfway through this one, so the loop has no gap. */
  const schedule = (context: AudioContext, items: Sound[], startAt: number, delayMs: number, loop: boolean) => {
    const total = items.length * length;
    sounds.current = sounds.current.filter((sound) => sound.end > context.currentTime);
    items.forEach((sound, i) => {
      const at = startAt + i * length;
      sound.notes.forEach((note) =>
        sounds.current.push({ node: tone(context, midiToFrequency(note), at, length * 0.95, volume), end: at + length }),
      );
      later(delayMs + i * length * 1000, () => setActive(i));
    });
    if (loop) {
      later(delayMs + total * 500, () => schedule(context, items, startAt + total, total * 500, true));
    } else {
      later(delayMs + total * 1000, () => {
        setPlaying(false);
        setActive(-1);
      });
    }
  };

  const play = () => {
    const context = audio();
    if (!context) return setError("This browser cannot play sound.");
    stop();
    setError("");
    setPlaying(true);
    schedule(context, parsed.sounds, context.currentTime + LEAD_MS / 1000, LEAD_MS, repeat);
  };

  /** Plays one chord or note alone, for checking a block by ear. */
  const hear = (index: number) => {
    const context = audio();
    if (!context) return setError("This browser cannot play sound.");
    stop();
    setError("");
    const sound = parsed.sounds[index];
    if (!sound) return;
    const at = context.currentTime + 0.02;
    sound.notes.forEach((note) =>
      sounds.current.push({ node: tone(context, midiToFrequency(note), at, 1, volume), end: at + 1 }),
    );
    setActive(index);
    later(1000, () => setActive(-1));
  };

  const change = (value: string) => {
    stop();
    setPrevious(null);
    setTexts({ ...texts, [kind]: value });
  };

  const clear = () => {
    stop();
    setPrevious({ kind, text });
    setTexts({ ...texts, [kind]: "" });
  };

  const putBack = () => {
    if (!previous) return;
    stop();
    setKind(previous.kind);
    setTexts({ ...texts, [previous.kind]: previous.text });
    setPrevious(null);
  };

  const loadExample = (example: { kind: PlayerKind; text: string }) => {
    stop();
    setPrevious(null);
    setKind(example.kind);
    setTexts({ ...texts, [example.kind]: example.text });
  };

  const switchKind = (value: PlayerKind) => {
    stop();
    setKind(value);
  };

  return (
    <div className="space-y-4">
      <section aria-labelledby="progression-heading" className="space-y-3 rounded-xl border bg-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="progression-heading" className="text-base font-semibold">
            {kind === "chords" ? "Progression" : "Tune"}
          </h2>
          <p className="text-xs text-muted-foreground">Plays in your browser. Nothing is sent anywhere.</p>
        </div>
        {parsed.sounds.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nothing to play yet. Type a {kind === "chords" ? "chord" : "note"} below, or tap one of the buttons.</p>
        ) : (
          <ol aria-label={kind === "chords" ? "Chords in order. Tap one to hear it." : "Notes in order. Tap one to hear it."} className="flex flex-wrap gap-2">
            {parsed.sounds.map((sound, i) => (
              <li key={`${i}-${sound.name}`}>
                <button
                  type="button"
                  aria-label={`Hear ${sound.name}`}
                  aria-current={active === i ? "step" : undefined}
                  onClick={() => hear(i)}
                  className="flex min-h-14 min-w-20 flex-col items-center justify-center rounded-lg border bg-background px-3 py-2 outline-none motion-safe:transition-colors hover:border-primary focus-visible:ring-2 focus-visible:ring-ring aria-[current=step]:border-primary aria-[current=step]:bg-primary aria-[current=step]:text-primary-foreground"
                >
                  <span className="text-lg font-semibold">{sound.name}</span>
                  <span className="text-xs">{pitchNames(sound.notes)}</span>
                </button>
              </li>
            ))}
          </ol>
        )}
        <Choices label="Speed" value={bpm} options={SPEEDS} onChange={(value) => { stop(); setBpm(value); }} />
        <div className="flex flex-wrap items-center gap-3">
          <Button className="h-11 sm:h-11" disabled={!parsed.sounds.length} onClick={playing ? stop : play}>
            {playing ? <Square aria-hidden="true" /> : <Play aria-hidden="true" />}
            {playing ? "Stop" : "Play"}
          </Button>
          <label className="inline-flex min-h-11 items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={repeat}
              onChange={(event) => {
                stop();
                setRepeat(event.target.checked);
              }}
              className="size-5 accent-primary"
            />
            Repeat
          </label>
        </div>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      </section>

      <section aria-label="Your music" className="space-y-4 rounded-xl border bg-card p-4">
        <Choices label="What you type" value={kind} options={[{ value: "chords", label: "Chords" }, { value: "notes", label: "A tune" }]} onChange={switchKind} />
        <label className="block space-y-1 text-sm font-medium">
          {kind === "chords" ? "Chords, separated by spaces" : "Notes, separated by spaces"}
          <Input
            value={text}
            maxLength={300}
            onChange={(event) => change(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && parsed.sounds.length) {
                event.preventDefault();
                play();
              }
            }}
            className="h-11 text-base"
          />
        </label>
        <div role="group" aria-label={kind === "chords" ? "Add a chord from the key of C" : "Add a note"} className="flex flex-wrap gap-2">
          {(kind === "chords" ? KEY_OF_C : NOTES).map((name) => (
            <Button key={name} variant="outline" className="h-11 min-w-11 sm:h-11" onClick={() => change(`${text} ${name}`.trim())}>
              {name}
            </Button>
          ))}
        </div>
        {parsed.bad.length > 0 && (
          <p role="status" className="text-sm text-destructive">
            Skipped: {parsed.bad.join(", ")}. Try names like {kind === "chords" ? "C, Am, G7 or Dm7" : "C, F#, Bb or C5"}.
          </p>
        )}
        {!text && (
          <div className="space-y-2">
            <p className="text-sm font-medium">Start with one of these</p>
            <div className="flex flex-wrap gap-2">
              {EXAMPLES.filter((example) => example.kind === kind).map((example) => (
                <Button key={example.label} variant="outline" className="h-11 sm:h-11" onClick={() => loadExample(example)}>
                  {example.label}: <span className="ml-1 font-mono text-xs">{example.text}</span>
                </Button>
              ))}
            </div>
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <Button variant="ghost" className="h-11 sm:h-11" disabled={!text} onClick={clear}>
            Clear
          </Button>
          {previous && (
            <Button variant="outline" className="h-11 sm:h-11" onClick={putBack}>
              Put back
            </Button>
          )}
        </div>
      </section>
    </div>
  );
}
