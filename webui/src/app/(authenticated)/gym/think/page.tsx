import type { Metadata } from "next";
import { AppHub, type HubLink } from "@/features/gym/components/AppHub";
import { TrainerList } from "@/features/gym/think/components/TrainerList";
import { readProgress } from "@/features/gym/think/lib/store";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const metadata: Metadata = { title: "Think | Mind Gym" };

const MORE = "More practice tools";
const EXTRAS: HubLink[] = [
  { title: "Maths", blurb: "Learn topic by topic, with a short starting check.", href: "/gym/think/maths", group: "Learn and apply" },
  { title: "Focus session", blurb: "One task, a timer, and a short look back.", href: "/gym/think/focus-session", group: "Learn and apply" },
  { title: "Decision journal", blurb: "Write what you expect, then check what happened.", href: "/gym/think/decisions", group: "Learn and apply" },
  { title: "Methods, step by step", blurb: "Break it down, work backwards, find the cause, weigh options.", href: "/skills/thinking-and-decisions", group: "Learn and apply" },
  { title: "My progress", blurb: "This month beside last month.", href: "/gym/progress", group: "Learn and apply" },
  { title: "Bias Trainer", blurb: "Spot the mental shortcut hiding in a scenario.", href: "/gym/think/bias", group: "Reason it out" },
  { title: "Puzzle", blurb: "Solve a puzzle, with hints when you need them.", href: "/practice/puzzle", group: MORE },
  { title: "Riddle", blurb: "Work out a riddle step by step.", href: "/practice/riddle", group: MORE },
  { title: "Guess Game", blurb: "Find the hidden answer by asking questions.", href: "/practice/guess-game", group: MORE },
  { title: "Observation", blurb: "Practise noticing details in pictures.", href: "/practice/observation-trainer", group: MORE },
  { title: "Foresight", blurb: "Think ahead about what a choice leads to.", href: "/practice/foresight-trainer", group: MORE },
];

export default async function ThinkPage() {
  const { username } = await validateIdentity();
  const progress = await readProgress(username);
  return (
    <>
      <SetPageTitle title="" />
      <AppHub app="think" extras={EXTRAS}>
        <TrainerList progress={progress} />
      </AppHub>
    </>
  );
}
