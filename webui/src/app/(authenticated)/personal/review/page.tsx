// Adopted design (design-lab, 2026-12-30). Differs on purpose: the review opens on last week's chosen change, offers the week's real facts as one-tap starters, and shows the reviewed-weeks count and an example before the first save.
// src/app/(authenticated)/personal/review/page.tsx
import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { MyActivityFrame } from "@/features/personal/my-activity/components/MyActivityFrame";
import { PastReviews } from "@/features/growth/components/PastReviews";
import { WeeklyReviewForm } from "@/features/growth/components/WeeklyReviewForm";
import { WeekRecapPanel } from "@/features/growth/components/WeekRecapPanel";
import { weekHighlights } from "@/features/growth/lib/highlights";
import { loadReviews } from "@/features/growth/lib/data";
import { loadWeekRecap } from "@/features/growth/lib/recap";
import { formatWeekDate, previousReview, previousWeekStart, reviewedWeeksCount, weekStart } from "@/features/growth/lib/reviews";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const dynamic = "force-dynamic";

const DESCRIPTION = "Look back at your week and pick one change for the next. Private to your account, shared across all your skills, and not sent to any AI model.";

export const metadata: Metadata = {
  title: "Weekly Review | My Activity",
  description: "Look back at your week and pick one change for the next.",
};

export default async function WeeklyReviewPage({ searchParams }: PageProps<"/personal/review">) {
  const identity = await validateIdentity();
  const now = new Date();
  const { week: choice } = await searchParams;
  // On Monday the week worth reviewing is the one that just ended.
  const last = choice ? choice === "last" : now.getDay() === 1;
  const week = last ? previousWeekStart(now) : weekStart(now);
  // A damaged file throws here on purpose: showing an empty form would invite overwriting it.
  const [reviews, recap] = await Promise.all([loadReviews(identity.username), loadWeekRecap(identity.username, week)]);
  const saved = reviews.find((review) => review.week === week) ?? null;
  // The change chosen in the week before is what this week's check asks about.
  const before = previousReview(reviews, week);
  const lastChange = before?.changeNext ? { week: before.week, text: before.changeNext } : null;
  const highlights = weekHighlights(recap);
  const reviewed = reviewedWeeksCount(reviews, now);

  return (
    <MyActivityFrame mode="review" description={DESCRIPTION}>
      <SetPageTitle title="My Activity" />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">Week of {formatWeekDate(week, true)}</p>
        <Button asChild variant="outline" className="h-11 sm:h-9">
          <Link href="/growth">My Growth</Link>
        </Button>
      </div>
      <div className="mt-6 space-y-6">
      <nav aria-label="Week to review" className="flex flex-wrap gap-2">
        {[
          { label: "This week", date: weekStart(now), value: "this", current: !last },
          { label: "Last week", date: previousWeekStart(now), value: "last", current: last },
        ].map((option) => (
          <Button key={option.value} asChild variant={option.current ? "secondary" : "ghost"} className="h-11 sm:h-9">
            <Link href={`/personal/review?week=${option.value}`} aria-current={option.current ? "page" : undefined}>
              {option.label}
              <span className="ml-1 font-normal">{formatWeekDate(option.date)}</span>
            </Link>
          </Button>
        ))}
      </nav>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        {/* Keyed by week so switching weeks starts from that week's saved text. */}
        <WeeklyReviewForm key={week} week={week} saved={saved} lastChange={lastChange} highlights={highlights} />
        <div className="space-y-6">
          <WeekRecapPanel recap={recap} />
          <section aria-labelledby="past-reviews" className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="past-reviews" className="text-lg font-semibold">
                Earlier weeks
              </h2>
              <p className="text-sm text-muted-foreground">Reviewed {reviewed} of the last 8 weeks</p>
            </div>
            <PastReviews reviews={reviews.filter((review) => review.week !== week)} />
          </section>
        </div>
      </div>
      </div>
    </MyActivityFrame>
  );
}
