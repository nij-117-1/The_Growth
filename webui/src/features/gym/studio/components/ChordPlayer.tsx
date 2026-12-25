"use client";
/** Type chords or notes and hear them. Nothing leaves the browser. */
import { useEffect, useRef, useState } from "react";
import { Play, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { KEY_OF_C, parseMusic } from "../lib/chords";
import { midiToFrequency } from "../lib/music";
import { tone, useAudio } from "./audio";
import { Choices } from "./Choices";

const SPEEDS = [
  { value: 70, label: "Slow" },
  { value: 100, label: "Medium" },
  { value: 140, label: "Fast" },
] as const;
const NOTES = ["C", "D", "E", "F", "G", "A", "B", "C5"];

export function ChordPlayer() {
  const audio = useAudio();
  const [kind, setKind] = useState<"chords" | "notes">("chords");
  const [texts, setTexts] = useState({ chords: "C Am F G", notes: "C C G G A A G" });
  const [bpm, setBpm] = useState<number>(100);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState("");
  const sounds = useRef<OscillatorNode[]>([]);
  const timer = useRef<number | undefined>(undefined);
  const text = texts[kind];
  const parsed = parseMusic(text, kind);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const stop = () => {
    window.clearTimeout(timer.current);
    sounds.current.forEach((sound) => sound.stop());
    sounds.current = [];
    setPlaying(false);
  };

  const play = () => {
    const context = audio();
    if (!context) return setError("This browser cannot play sound.");
    stop();
    // A chord lasts two beats, a note one.
    const length = (60 / bpm) * (kind === "chords" ? 2 : 1);
    const start = context.currentTime + 0.1;
    parsed.sounds.forEach((sound, i) =>
      sound.notes.forEach((note) => sounds.current.push(tone(context, midiToFrequency(note), start + i * length, length * 0.95, kind === "chords" ? 0.12 : 0.3))),
    );
    setPlaying(true);
    timer.current = window.setTimeout(() => setPlaying(false), parsed.sounds.length * length * 1000 + 200);
  };

  const change = (value: string) => {
    stop();
    setTexts({ ...texts, [kind]: value });
  };

  return (
    <div className="space-y-4">
      <Choices label="Play" value={kind} options={[{ value: "chords", label: "Chords" }, { value: "notes", label: "A tune" }]} onChange={(value) => { stop(); setKind(value); }} />
      <section aria-label="Your music" className="space-y-4 rounded-xl border bg-card p-4">
        <label className="block space-y-1 text-sm font-medium">
          {kind === "chords" ? "Chords, separated by spaces" : "Notes, separated by spaces"}
          <Input value={text} maxLength={300} onChange={(event) => change(event.target.value)} className="h-11 text-base" />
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
        <Choices label="Speed" value={bpm} options={SPEEDS} onChange={(value) => { stop(); setBpm(value); }} />
        <div className="flex flex-wrap gap-2">
          <Button className="h-11 sm:h-11" disabled={!parsed.sounds.length} onClick={playing ? stop : play}>
            {playing ? <Square aria-hidden="true" /> : <Play aria-hidden="true" />}
            {playing ? "Stop" : "Play"}
          </Button>
          <Button variant="ghost" className="h-11 sm:h-11" disabled={!text} onClick={() => change("")}>
            Clear
          </Button>
        </div>
      </section>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
