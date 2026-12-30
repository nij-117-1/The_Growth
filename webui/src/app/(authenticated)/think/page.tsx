import type { Metadata } from "next";
import { exercisesFor } from "@/features/gym/catalog";
import { readPracticeLog } from "@/features/gym/practice/lib/store";
import { ThinkHub, type ToolLink } from "@/features/gym/think/components/ThinkHub";
import { setDays } from "@/features/gym/think/lib/hub";
import { readProgress } from "@/features/gym/think/lib/store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const metadata: Metadata = { title: "Think | Mind Gym" };

const MORE = "More practice tools";
const EXTRAS: ToolLink[] = [
  { title: "Maths", blurb: "Learn topic by topic, with a short starting check.", href: "/think/maths", group: "Learn and apply" },
  { title: "Focus session", blurb: "One task, a timer, and a short look back.", href: "/think/focus-session", group: "Learn and apply" },
  { title: "Decision journal", blurb: "Write what you expect, then check what happened.", href: "/personal/decisions", group: "Learn and apply" },
  { title: "My progress", blurb: "This month beside last month.", href: "/gym/progress", group: "Learn and apply" },
  { title: "Bias Trainer", blurb: "Spot the mental shortcut hiding in a scenario.", href: "/think/bias", group: "Reason it out" },
  { title: "Case File", blurb: "Work out what cluttered evidence really shows.", href: "/think/deduction", group: "Reason it out" },
  { title: "Cross-Examine", blurb: "One witness is lying. Question them and prove it.", href: "/think/cross-examine", group: "Reason it out" },
  { title: "Codebreaker", blurb: "Spot concealed messages, name the method and decode them.", href: "/think/codes", group: "Reason it out" },
  { title: "Puzzle", blurb: "Solve a puzzle, with hints when you need them.", href: "/think/puzzle", group: MORE },
  { title: "Riddle", blurb: "Work out a riddle step by step.", href: "/think/riddle", group: MORE },
  { title: "Guess Game", blurb: "Find the hidden answer by asking questions.", href: "/think/guess-game", group: MORE },
  { title: "Observation", blurb: "Practise noticing details in pictures.", href: "/think/observation-trainer", group: MORE },
  { title: "Foresight", blurb: "Think ahead about what a choice leads to.", href: "/think/foresight-trainer", group: MORE },
];

export default async function ThinkPage() {
  const { username } = await validateIdentity();
  const [progress, log] = await Promise.all([
    readProgress(username),
    // The practice strip is extra: a log that cannot be read must not take the page down.
    readPracticeLog(username).catch(() => null),
  ]);
  const exercises: ToolLink[] = exercisesFor("think").map((e) => ({
    title: e.title,
    blurb: e.blurb,
    href: `/gym/x/${e.id}`,
    group: e.group ?? "",
    minutes: e.minutes,
  }));
  return (
    <>
      <SetPageTitle title="" />
      <ThinkHub progress={progress} days={log && setDays(log, new Date())} tools={[...exercises, ...EXTRAS]} />
    </>
  );
}
