/** Metronome click rules: which beat is accented, which bars fall silent, and the beat length. Pure. */

/** Beat index counts from 0 across the whole run (not reset per bar). */
export interface Click {
  /** The first beat of a bar, played higher. */
  accent: boolean;
  /** A silent bar, so the player has to keep time alone. */
  silent: boolean;
}

/**
 * @param beat index of the beat, counted from 0 across the run
 * @param beatsPerBar beats in a bar (e.g. 4)
 * @param silentEvery 0 for never; otherwise every Nth bar is silent (N = 2 or 4 gives the 2nd / 4th bar)
 */
export function clickFor(beat: number, beatsPerBar: number, silentEvery: number): Click {
  const bar = Math.floor(beat / beatsPerBar);
  return {
    accent: beat % beatsPerBar === 0,
    silent: silentEvery > 0 && bar % silentEvery === silentEvery - 1,
  };
}

/** Seconds from one beat to the next. */
export function beatSeconds(bpm: number): number {
  return 60 / bpm;
}

/** The slowest and fastest speed the slider allows, in beats a minute. */
export const MIN_BPM = 40;
export const MAX_BPM = 208;

/** Keeps a speed inside the slider range and makes it a whole number. */
export function clampBpm(bpm: number): number {
  if (!Number.isFinite(bpm)) return MIN_BPM;
  return Math.min(MAX_BPM, Math.max(MIN_BPM, Math.round(bpm)));
}

/** The common Italian tempo marking for a speed, with a plain-English gloss. */
export function tempoName(bpm: number): { name: string; gloss: string } {
  if (bpm < 60) return { name: "Largo", gloss: "very slow" };
  if (bpm < 76) return { name: "Adagio", gloss: "slow" };
  if (bpm < 108) return { name: "Andante", gloss: "walking pace" };
  if (bpm < 120) return { name: "Moderato", gloss: "moderate" };
  if (bpm < 156) return { name: "Allegro", gloss: "fast" };
  return { name: "Presto", gloss: "very fast" };
}
