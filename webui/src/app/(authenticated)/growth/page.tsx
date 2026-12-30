// src/app/(authenticated)/growth/page.tsx
import type { Metadata } from "next";
import { GrowthOverview } from "@/features/growth/components/GrowthOverview";
import { loadGrowth } from "@/features/growth/lib/data";
import { suggestSteps } from "@/features/growth/lib/next-step";
import { isReviewDue } from "@/features/growth/lib/reviews";
import { loadWeekStrip } from "@/features/growth/lib/week-days";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "My Growth",
  description: "Your next step, what is due today and how the last week went.",
};

export default async function GrowthPage() {
  const identity = await validateIdentity();
  const now = new Date();
  const [data, week] = await Promise.all([loadGrowth(identity.username, now), loadWeekStrip(identity.username, now)]);
  const { practice } = data;

  const steps = suggestSteps({
    overdueTasks: data.tasks?.overdue ?? 0,
    dueReviews: (data.memory?.dueNow ?? 0) + (data.questionsDue ?? 0),
    habitsLeft: data.habits ? data.habits.today.scheduled - data.habits.today.done : 0,
    overdueGoals: data.goals?.overdue ?? 0,
    // Unknown is not zero: do not suggest adding a goal when goals could not be read.
    openGoals: data.goals?.open.length ?? 1,
    practiceMinutesLast7Days: practice?.lastSessionAt && !data.loggedThisWeek ? practice.totalMinutesLast7Days : null,
    nextMilestoneTitle: data.milestones?.nextMilestoneTitle ?? null,
    weeklyReviewDue: data.reviews !== null && isReviewDue(data.reviews, now),
  });

  return (
    <>
      <SetPageTitle title="" />
      <GrowthOverview data={data} steps={steps} week={week} />
    </>
  );
}
