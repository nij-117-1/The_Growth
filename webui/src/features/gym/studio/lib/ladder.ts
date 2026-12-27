/** The 4-week music starter path and today's three steps. Pure. */
import type { Pattern } from "./rhythm";
import { rowsFor, type StudioRow } from "./results";

export interface Week {
  title: string;
  earMode: string;
  earLabel: string;
  rhythm: Pattern["level"];
  play: string;
}

export const WEEKS: Week[] = [
  { title: "Higher, lower and a steady beat", earMode: "direction", earLabel: "Higher or lower", rhythm: "Easy", play: "Sing or play one note and hold it steady. Record it and listen back." },
  { title: "Two sounds you will use a lot", earMode: "pair", earLabel: "5th or octave", rhythm: "Easy", play: "Play or sing three notes going up, then down, with the metronome." },
  { title: "Three intervals", earMode: "easy", earLabel: "Easy intervals", rhythm: "Medium", play: "Learn one line of a song you like, slowly. Record it." },
  { title: "Six intervals and a whole song", earMode: "six", earLabel: "Six intervals", rhythm: "Medium", play: "Record a short song from start to finish. Compare it with your first take." },
];

export const PASS = { earAnswers: 20, earPercent: 80, rhythmRounds: 5, rhythmPercent: 70 };
export const DAILY = { earAnswers: 10, rhythmRounds: 3 };

/** True when any run of `size` results in a row reached `percent`. Once passed, a week stays passed. */
function everReached(rows: readonly StudioRow[], size: number, percent: number): boolean {
  for (let end = size; end <= rows.length; end++) {
    const run = rows.slice(end - size, end);
    const total = run.reduce((sum, row) => sum + row.total, 0);
    if (total && (100 * run.reduce((sum, row) => sum + row.correct, 0)) / total >= percent) return true;
  }
  return false;
}

export const weekPassed = (rows: readonly StudioRow[], week: Week) =>
  everReached(rowsFor(rows, `ear.${week.earMode}`), PASS.earAnswers, PASS.earPercent) &&
  everReached(rowsFor(rows, `rhythm.${week.rhythm}`), PASS.rhythmRounds, PASS.rhythmPercent);

/** Index of the first week not yet passed. WEEKS.length when all are done. Weeks are passed in order. */
export function currentWeek(rows: readonly StudioRow[]): number {
  const index = WEEKS.findIndex((week) => !weekPassed(rows, week));
  return index === -1 ? WEEKS.length : index;
}

export function todaySteps(rows: readonly StudioRow[], week: Week, today: string) {
  const todays = rows.filter((row) => row.day === today);
  const ear = rowsFor(todays, `ear.${week.earMode}`).length;
  const rhythm = rowsFor(todays, `rhythm.${week.rhythm}`).length;
  const played = rowsFor(todays, "record").length > 0;
  return [
    { title: "Ear", detail: `${week.earLabel}: ${Math.min(ear, DAILY.earAnswers)} of ${DAILY.earAnswers} answers`, href: `/create/studio/ear-trainer?mode=${week.earMode}`, done: ear >= DAILY.earAnswers },
    { title: "Rhythm", detail: `${week.rhythm}: ${Math.min(rhythm, DAILY.rhythmRounds)} of ${DAILY.rhythmRounds} rounds`, href: `/create/studio/rhythm-trainer?level=${week.rhythm}`, done: rhythm >= DAILY.rhythmRounds },
    { title: "Sing or play", detail: week.play, href: "/create/studio/recorder", done: played },
  ];
}
