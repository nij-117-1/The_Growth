/** Ready-made interval and hold timers. */
import type { TimerConfig } from "../../practice/practice-log/lib/timer";
import type { MoveKind } from "../types";

export interface BodyPreset {
  id: string;
  label: string;
  kind: MoveKind;
  config: TimerConfig;
  /** What to do in each work round, repeating when shorter than the rounds. */
  moves: string[];
  note: string;
}

const holds = (id: string, label: string, moves: string[]): BodyPreset => ({
  id,
  label,
  kind: "mobility",
  config: { rounds: moves.length, workSec: 30, restSec: 10 },
  moves,
  note: "Ease into each stretch until it feels mildly tight, never painful. Breathe and do not bounce.",
});

const SHORT = ["Neck, gentle side to side", "Shoulder circles", "Chest stretch", "Thigh stretch, left", "Thigh stretch, right", "Calf stretch, left", "Calf stretch, right"];
const MORE = ["Back of thigh, left", "Back of thigh, right", "Hip stretch, left", "Hip stretch, right", "Upper back hug", "Arm across chest, left", "Arm across chest, right", "Seated twist, left"];
const EXTRA = ["Seated twist, right", "Side bend, left", "Side bend, right", "Ankle circles", "Wrist stretch", "Child's pose or seated fold", "Deep squat hold with support"];

export const PRESETS: BodyPreset[] = [
  holds("mobility-5", "Stretch, about 5 minutes", SHORT),
  holds("mobility-10", "Stretch, about 10 minutes", [...SHORT, ...MORE]),
  holds("mobility-15", "Stretch, about 15 minutes", [...SHORT, ...MORE, ...EXTRA]),
  {
    id: "strength",
    label: "Strength circuit, 2 rounds",
    kind: "strength",
    config: { rounds: 10, workSec: 30, restSec: 45 },
    moves: ["Push-up (wall, raised or floor)", "Sit to stand or squat", "Glute bridge", "Row with a bag or backpack", "Dead bug"],
    note: "Slow, controlled repetitions. Stop a set when your form changes.",
  },
  {
    id: "walk-run",
    label: "Walk and run, beginner",
    kind: "cardio",
    config: { rounds: 8, workSec: 60, restSec: 90 },
    moves: ["Run gently"],
    note: "Walk briskly for 5 minutes first. Walk during each rest. Repeat a week as often as you like.",
  },
  {
    id: "rounds",
    label: "Rounds, 3 × 2 minutes",
    kind: "cardio",
    config: { rounds: 3, workSec: 120, restSec: 60 },
    moves: ["Work at a pace you can keep"],
    note: "Warm up first. Skip rounds on a tired day.",
  },
];
