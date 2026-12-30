/** The track: the one next thing to do, and every topic with its level. */
import Link from "next/link";
import { Button } from "@/components/ui/button";
import type { MathsProgress } from "../lib/progress";
import { ROUND, type Kind, type Mode, type Round } from "../lib/round";
import { MATHS_LEVELS, TOPIC_INFO, TOPICS, type Topic } from "../lib/topics";
import { LevelBar } from "./LevelBar";

interface Props {
  progress: MathsProgress;
  waiting: Kind[];
  suggestion: Topic;
  paused: Round | null;
  onStart: (mode: Mode) => void;
  onResume: () => void;
  onDiscard: () => void;
}

export function TrackHome({ progress, waiting, suggestion, paused, onStart, onResume, onDiscard }: Props) {
  const review = Math.min(waiting.length, ROUND);
  const tried = TOPICS.filter((topic) => progress.topics[topic].answered);
  const top = tried.filter((topic) => progress.topics[topic].level === MATHS_LEVELS).length;

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_19rem]">
      <div className="space-y-3 lg:sticky lg:top-4 lg:col-start-2 lg:row-start-1">
        {paused && (
          <section aria-label="Paused round" className="space-y-2 rounded-2xl border-2 border-primary/50 bg-card p-4">
            <h2 className="font-semibold">You have a round waiting</h2>
            <p className="text-sm text-muted-foreground">
              Question {paused.index + 1} of {paused.queue.length}. Starting another round replaces it.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button className="h-11 sm:h-11" onClick={onResume}>
                Resume
              </Button>
              <Button variant="ghost" className="h-11 sm:h-11" onClick={onDiscard}>
                Discard it
              </Button>
            </div>
          </section>
        )}
        <section className="space-y-3 rounded-2xl border border-primary/30 bg-primary/5 p-4">
          <div>
            <h2 className="text-lg font-semibold">{progress.placed ? `Next: ${TOPIC_INFO[suggestion].title}` : "Where should you start?"}</h2>
            <p className="text-sm text-muted-foreground">
              {progress.placed ? `${ROUND} questions at level ${progress.topics[suggestion].level}.` : `${TOPICS.length} questions, about 3 minutes. Guessing wrong is fine.`}
            </p>
          </div>
          <Button
            variant={paused ? "outline" : "default"}
            className="h-11 w-full sm:h-11"
            onClick={() => onStart(progress.placed ? suggestion : "placement")}
          >
            {progress.placed ? "Start" : "Find my starting point"}
          </Button>
          {waiting.length > 0 && (
            <Button variant="outline" className="h-11 w-full sm:h-11" onClick={() => onStart("review")}>
              Try missed ones again ({waiting.length} due)
            </Button>
          )}
          {waiting.length > review && <p className="text-xs text-muted-foreground">{review} at a time.</p>}
        </section>
        <div className="flex flex-wrap items-center gap-x-4 text-sm">
          <Link href="/gym/progress" className="inline-flex min-h-11 items-center rounded underline underline-offset-4 focus-visible:ring-2 focus-visible:ring-ring">
            My progress
          </Link>
          {progress.placed && (
            <Button variant="link" className="h-11 px-0 sm:h-11" onClick={() => onStart("placement")}>
              Redo the starting check
            </Button>
          )}
        </div>
      </div>

      <section aria-labelledby="maths-topics" className="min-w-0 space-y-2 lg:col-start-1 lg:row-start-1">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <h2 id="maths-topics" className="font-semibold">
            Topics
          </h2>
          <p className="text-sm text-muted-foreground">
            {tried.length ? `${tried.length} of ${TOPICS.length} tried · ${top} at the top level` : "Pick any one, or take the starting check."}
          </p>
        </div>
        <ul className="grid gap-2 sm:grid-cols-2">
          {TOPICS.map((topic) => {
            const t = progress.topics[topic];
            const next = progress.placed && topic === suggestion;
            return (
              <li key={topic} className="min-w-0">
                <button
                  type="button"
                  onClick={() => onStart(topic)}
                  className={`flex h-full min-h-16 w-full items-center gap-3 rounded-xl border bg-card px-4 py-3 text-left outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring ${next ? "border-primary ring-1 ring-primary" : ""}`}
                >
                  <LevelBar level={t.answered ? t.level : 0} />
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{TOPIC_INFO[topic].title}</span>
                    <span className="block text-sm text-muted-foreground">{TOPIC_INFO[topic].blurb}</span>
                    <span className="block text-xs text-muted-foreground">
                      {t.answered ? `Level ${t.level} of ${MATHS_LEVELS}` : "Not tried yet"}
                      {t.streak && t.level < MATHS_LEVELS ? " · one more right to level up" : ""}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        <p className="pt-2 text-xs text-muted-foreground">
          Two right in a row moves a topic up a level; a miss moves it down one. This progress is not tied to a skill. It is shared across all your skills, because maths practice is general.
        </p>
      </section>
    </div>
  );
}
