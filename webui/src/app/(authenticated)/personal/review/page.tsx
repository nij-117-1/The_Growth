// src/app/(authenticated)/personal/review/page.tsx
import type { Metadata } from "next";
import Link from "next/link";
import { CalendarCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/features/common/components/page-header";
import { PastReviews } from "@/features/growth/components/PastReviews";
import { WeeklyReviewForm } from "@/features/growth/components/WeeklyReviewForm";
import { WeekRecapPanel } from "@/features/growth/components/WeekRecapPanel";
import { loadReviews } from "@/features/growth/lib/data";
import { loadWeekRecap } from "@/features/growth/lib/recap";
import { previousWeekStart, weekStart } from "@/features/growth/lib/reviews";
import { validateIdentity } from "@/features/identity/lib/auth-guard";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Weekly Review | My Growth",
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

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <SetPageTitle title="" />
      <PageHeader
        icon={CalendarCheck}
        title="Weekly Review"
        description={`Week of ${week}. Private to your account, shared across all your skills, and not sent to any AI model.`}
        actions={
          <Button asChild variant="outline" className="h-11 sm:h-9">
            <Link href="/growth">My Growth</Link>
          </Button>
        }
      />
      <nav aria-label="Week to review" className="flex gap-2">
        {[
          { label: "This week", value: "this", current: !last },
          { label: "Last week", value: "last", current: last },
        ].map((option) => (
          <Button key={option.value} asChild variant={option.current ? "secondary" : "ghost"} className="h-11 sm:h-9">
            <Link href={`/personal/review?week=${option.value}`} aria-current={option.current ? "page" : undefined}>
              {option.label}
            </Link>
          </Button>
        ))}
      </nav>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        {/* Keyed by week so switching weeks starts from that week's saved text. */}
        <WeeklyReviewForm key={week} week={week} saved={saved} />
        <div className="space-y-6">
          <WeekRecapPanel recap={recap} />
          <section aria-labelledby="past-reviews">
            <h2 id="past-reviews" className="mb-3 text-lg font-semibold">
              Earlier weeks
            </h2>
            <PastReviews reviews={reviews.filter((review) => review.week !== week)} />
          </section>
        </div>
      </div>
    </div>
  );
}
