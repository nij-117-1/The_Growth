/** Turns a chart into the one shape the screens use, and builds code-checked questions. Pure. */
import type { FixedSet } from "./fixed-sets";
import type { SoundChart, SoundNotes } from "./prompt";

export interface SoundItem {
  char: string;
  reading: string;
  accept: string[];
  sound: string;
  say: string;
  audible: boolean;
  howToSay: string;
  example: string;
  exampleReading: string;
  exampleMeaning: string;
}

export interface SoundSet {
  title: string;
  /** Latin scripts: spelling patterns, heard through their example words. */
  latin: boolean;
  /** Romanization is fixed, so a typed answer can be checked fairly. */
  typable: boolean;
  groups: { title: string; items: SoundItem[] }[];
  pairs: { a: string; b: string; tip: string }[];
}

export function fromFixedSet(set: FixedSet, notes?: SoundNotes): SoundSet {
  const byChar = new Map(notes?.notes.map((note) => [note.char.trim(), note]));
  const tips = new Map(notes?.pairTips.map((tip) => [tip.pair.replace(/\s/g, ""), tip.tip]));
  return {
    title: set.title,
    latin: false,
    typable: true,
    groups: set.groups.map((group) => ({
      title: group.map((item) => item.char).join(" "),
      items: group.map((item) => {
        const note = byChar.get(item.char);
        return {
          ...item,
          howToSay: note?.howToSay ?? "",
          example: note?.example ?? "",
          exampleReading: note?.exampleReading ?? "",
          exampleMeaning: note?.exampleMeaning ?? "",
        };
      }),
    })),
    pairs: set.pairs.map(([a, b]) => ({ a, b, tip: tips.get(a + b) ?? tips.get(b + a) ?? "" })),
  };
}

export function fromChart(chart: SoundChart): SoundSet {
  return {
    title: chart.title,
    latin: chart.latinScript,
    typable: false,
    groups: chart.groups.map((group) => ({
      title: group.title,
      items: group.items.map((item) => ({
        ...item,
        accept: [],
        sound: item.reading.trim().toLowerCase(),
        say: chart.latinScript ? item.example : item.char,
        audible: true,
      })),
    })),
    pairs: chart.pairs,
  };
}

export type DrillMode = "hear" | "see";
export type Random = () => number;

export interface Question {
  item: SoundItem;
  /** Includes the right one, shuffled. */
  options: SoundItem[];
}

export function shuffle<T>(values: readonly T[], random: Random): T[] {
  const copy = [...values];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** What the learner picks: the written form when hearing, the reading when seeing. */
export function optionLabel(item: SoundItem, mode: DrillMode, latin: boolean): string {
  if (mode === "see") return item.reading;
  return latin ? item.example : item.char;
}

export const ROUND_SIZE = 10;
const OPTIONS = 4;

export function buildRound(
  asked: readonly SoundItem[],
  pool: readonly SoundItem[],
  mode: DrillMode,
  latin: boolean,
  random: Random,
): Question[] {
  const usable = (item: SoundItem) =>
    optionLabel(item, mode, latin) !== "" && item.reading !== "" && (mode === "see" || (item.audible && item.say !== ""));
  return shuffle(asked.filter(usable), random)
    .slice(0, ROUND_SIZE)
    .map((item) => {
      const sounds = new Set([item.sound]);
      const labels = new Set([optionLabel(item, mode, latin)]);
      const options = [item];
      // Same group first: neighbours are the harder, more useful choices.
      for (const other of [...shuffle(asked, random), ...shuffle(pool, random)]) {
        if (options.length === OPTIONS) break;
        const label = optionLabel(other, mode, latin);
        if (!usable(other) || sounds.has(other.sound) || labels.has(label)) continue;
        sounds.add(other.sound);
        labels.add(label);
        options.push(other);
      }
      return { item, options: shuffle(options, random) };
    });
}

const plain = (text: string) => text.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

export function isRightReading(item: SoundItem, typed: string): boolean {
  const answer = plain(typed);
  return answer !== "" && [item.reading, ...item.accept].some((reading) => plain(reading) === answer);
}
