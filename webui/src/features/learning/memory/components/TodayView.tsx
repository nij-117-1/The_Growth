// src/features/learning/memory/components/TodayView.tsx
/**
 * Memory "Today": everything due from both schedulers, with one primary action.
 * The clock comes from the server, so server and client markup match.
 */
import Link from "next/link";
import { Brain, CalendarCheck, Flame } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import type { DueQueueView } from "@/features/learning/memory-revision/actions/crud";
import { formatInterval, MS_PER_DAY } from "@/features/learning/memory-revision/lib/scheduler";
import type { MemoryQuestion } from "@/features/learning/memory-questions/types";
import { earliestDueAt, isDue } from "@/features/learning/memory-questions/lib/review";
import { planToday } from "../lib/today";

const SHOWN = 5;
const PRIMARY = buttonVariants({ className: "h-11 sm:h-11 md:h-9 max-sm:w-full" });
const OUTLINE = buttonVariants({ variant: "outline", className: "h-11 sm:h-11 md:h-9 max-sm:w-full" });
const ROW =
  "flex min-h-11 items-center justify-between gap-2 rounded-md px-2 text-sm hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

interface TodayViewProps {
  queue: DueQueueView;
  setsTotal: number;
  questions: MemoryQuestion[];
}

export function TodayView({ queue, setsTotal, questions }: TodayViewProps) {
  const now = new Date(queue.asOf);
  const dueQuestions = questions.filter((item) => isDue(item, now));
  const topics = new Map<string, number>();
  for (const item of dueQuestions) topics.set(item.label, (topics.get(item.label) ?? 0) + 1);
  const plan = planToday({
    setsDue: queue.count,
    setsTotal,
    nextSetDueAt: queue.nextDueAt,
    questionsDue: dueQuestions.length,
    questionsTotal: questions.length,
    nextQuestionDueAt: earliestDueAt(questions, now),
  });

  const headline =
    plan.totalDue > 0 ? `${plan.totalDue} due today` : plan.primary === "create" ? "Nothing to remember yet" : "You’re caught up";
  const detail =
    plan.totalDue > 0
      ? `${queue.count} saved ${queue.count === 1 ? "set" : "sets"}, ${dueQuestions.length} quiz ${dueQuestions.length === 1 ? "question" : "questions"}.`
      : plan.primary === "create"
        ? "Make mnemonics from facts such as “The 8 planets in order”, or add quiz questions."
        : plan.nextDueAt
          ? `Next review in ${formatInterval((Date.parse(plan.nextDueAt) - queue.asOf) / MS_PER_DAY)}.`
          : "Nothing is scheduled.";
  const Icon = plan.totalDue > 0 ? Flame : plan.primary === "create" ? Brain : CalendarCheck;

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4">
      <h1 className="sr-only">Memory: today</h1>
      <Card className={plan.totalDue > 0 ? "border-primary/30 bg-primary/5" : undefined}>
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex items-start gap-3">
            <Icon className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden />
            <div className="space-y-0.5">
              <h2 className="text-lg font-semibold tracking-tight">{headline}</h2>
              <p className="text-sm text-muted-foreground">{detail}</p>
            </div>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            {plan.primary === "review-sets" && (
              <Link href={`/learning/memory-revision/${queue.items[0].id}`} className={PRIMARY}>
                Start review
              </Link>
            )}
            {plan.primary === "quiz" && (
              <Link href="/learning/memory-quiz" className={PRIMARY}>
                Start quiz
              </Link>
            )}
            {plan.secondary === "quiz" && (
              <Link href="/learning/memory-quiz" className={OUTLINE}>
                Start quiz
              </Link>
            )}
            {plan.primary === "create" && (
              <>
                <Link href="/learning/memory-helper" className={PRIMARY}>
                  Create mnemonics
                </Link>
                <Link href="/learning/memory-questions" className={OUTLINE}>
                  Add questions
                </Link>
              </>
            )}
            {plan.primary === "caught-up" && (
              <Link href={questions.length > 0 ? "/learning/memory-quiz" : "/learning/memory-helper"} className={OUTLINE}>
                {questions.length > 0 ? "Practise early" : "Create mnemonics"}
              </Link>
            )}
          </div>
        </CardContent>
      </Card>

      {plan.totalDue > 0 && (
        <div className="grid items-start gap-4 md:grid-cols-2">
          <Card>
            <CardContent className="space-y-2 p-4">
              <h2 className="font-semibold">Saved sets due ({queue.count})</h2>
              {queue.count === 0 ? (
                <p className="text-sm text-muted-foreground">No saved sets due.</p>
              ) : (
                <ul>
                  {queue.items.slice(0, SHOWN).map((item) => (
                    <li key={item.id}>
                      <Link href={`/learning/memory-revision/${item.id}`} className={ROW}>
                        <span className="min-w-0 break-words">{item.title}</span>
                        {item.isNew && <Badge variant="secondary">New</Badge>}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
              {queue.count > SHOWN && <p className="text-xs text-muted-foreground">And {queue.count - SHOWN} more.</p>}
              {queue.deferredNew > 0 && (
                <p className="text-xs text-muted-foreground">
                  {queue.deferredNew} more new {queue.deferredNew === 1 ? "set waits" : "sets wait"} for tomorrow.
                </p>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardContent className="space-y-2 p-4">
              <h2 className="font-semibold">Quiz questions due ({dueQuestions.length})</h2>
              {dueQuestions.length === 0 ? (
                <p className="text-sm text-muted-foreground">No quiz questions due.</p>
              ) : (
                <ul>
                  {[...topics].slice(0, SHOWN).map(([topic, count]) => (
                    <li key={topic}>
                      <Link href={`/learning/memory-quiz?topic=${encodeURIComponent(topic)}`} className={ROW}>
                        <span className="min-w-0 break-words">{topic}</span>
                        <Badge variant="secondary">{count}</Badge>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
              {topics.size > SHOWN && <p className="text-xs text-muted-foreground">And {topics.size - SHOWN} more topics.</p>}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
