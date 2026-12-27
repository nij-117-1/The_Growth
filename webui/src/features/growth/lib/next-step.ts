// src/features/growth/lib/next-step.ts
/** Pure rules for what My Growth suggests. No I/O and no clock reads. */

export interface StepSignals {
  overdueTasks: number;
  dueReviews: number;
  habitsLeft: number;
  overdueGoals: number;
  openGoals: number;
  /** Null when the person has never logged practice. */
  practiceMinutesLast7Days: number | null;
  nextMilestoneTitle: string | null;
  /** True from Friday to Monday while the current review week has nothing saved. */
  weeklyReviewDue: boolean;
}

export type StepId = "review" | "tasks" | "habits" | "goals" | "weekly-review" | "practice" | "milestone" | "set-goal";

export interface Step {
  id: StepId;
  title: string;
  reason: string;
  href: string;
  action: string;
}

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

/** Every suggestion that applies, most useful first. The first one is the headline. */
export function suggestSteps(s: StepSignals): Step[] {
  const steps: (Step | false)[] = [
    s.overdueTasks > 0 && {
      id: "tasks",
      title: `Clear ${plural(s.overdueTasks, "overdue task")}`,
      reason: "Finish it, move it or drop it, so today's list is honest.",
      href: "/tasks",
      action: "Open tasks",
    },
    s.dueReviews > 0 && {
      id: "review",
      title: `Review ${plural(s.dueReviews, "item")}`,
      reason: "A short review now keeps what you already learned.",
      href: "/learning/memory-revision",
      action: "Start review",
    },
    s.habitsLeft > 0 && {
      id: "habits",
      title: `${plural(s.habitsLeft, "habit")} left today`,
      reason: "One small one still counts.",
      href: "/tasks/daily-schedule",
      action: "Open today",
    },
    s.weeklyReviewDue && {
      id: "weekly-review",
      title: "Do your weekly review",
      reason: "Note what worked and pick one change.",
      href: "/organise/review",
      action: "Start weekly review",
    },
    s.overdueGoals > 0 && {
      id: "goals",
      title: `${plural(s.overdueGoals, "goal")} past the date`,
      reason: "Set a new date or choose a smaller next step.",
      href: "/tasks/promise-land",
      action: "Open goals",
    },
    s.practiceMinutesLast7Days === 0 && {
      id: "practice",
      title: "Get back to practice",
      reason: "Ten minutes is enough to restart.",
      href: "/organise/practice-log",
      action: "Start a session",
    },
    s.nextMilestoneTitle !== null && {
      id: "milestone",
      title: `Work towards: ${s.nextMilestoneTitle}`,
      reason: "Your next milestone.",
      href: "/learning/milestones",
      action: "Open milestones",
    },
    s.openGoals === 0 && {
      id: "set-goal",
      title: "Write down one goal",
      reason: "My Growth is more useful when it knows what you are aiming for.",
      href: "/tasks/promise-land",
      action: "Add a goal",
    },
  ];
  return steps.filter((step): step is Step => step !== false);
}
