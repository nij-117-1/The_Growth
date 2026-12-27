/** Growth briefing, weekly review and practice log tools. */
import type { Tool } from "@mastra/core/tools";
import { z } from "zod";
import { loadGrowth, loadReviews } from "@/features/growth/lib/data";
import { suggestSteps } from "@/features/growth/lib/next-step";
import {
  isReviewDue,
  normalizeReviews,
  previousWeekStart,
  REVIEW_LIMIT,
  REVIEW_NAMESPACE,
  REVIEW_TEXT_MAX,
  weekStart,
} from "@/features/growth/lib/reviews";
import { getMasterSubjectScope } from "@/features/master-subject/lib/context";
import { loadPracticeLogData, resolveToday } from "@/features/practice/practice-log/lib/data";
import { validateSessionInput } from "@/features/practice/practice-log/lib/sessions";
import { updateSessions } from "@/features/practice/practice-log/lib/store";
import { LIMITS, PRACTICE_TYPES } from "@/features/practice/practice-log/types";
import { updateUserData } from "@/features/user-data/lib/user-data-store";
import { readTool, writeTool } from "../../define";
import { clip, dateInput, daysAgo, todayKey } from "./shared";

const answer = z.string().trim().max(REVIEW_TEXT_MAX);

async function briefing(username: string) {
  const now = new Date();
  const data = await loadGrowth(username, now);
  const { practice } = data;
  // The same signals the My Growth page uses.
  const steps = suggestSteps({
    overdueTasks: data.tasks?.overdue ?? 0,
    dueReviews: (data.memory?.dueNow ?? 0) + (data.questionsDue ?? 0),
    habitsLeft: data.habits ? data.habits.today.scheduled - data.habits.today.done : 0,
    overdueGoals: data.goals?.overdue ?? 0,
    openGoals: data.goals?.open.length ?? 1,
    practiceMinutesLast7Days: practice?.lastSessionAt ? practice.totalMinutesLast7Days : null,
    nextMilestoneTitle: data.milestones?.nextMilestoneTitle ?? null,
    weeklyReviewDue: data.reviews !== null && isReviewDue(data.reviews, now),
  });
  // null means that part could not be read, not zero.
  return {
    today: todayKey(),
    subject: data.subject,
    suggestedSteps: steps.map(({ title, reason, href }) => ({ title, reason, link: href })),
    tasks: data.tasks,
    habits: data.habits,
    goals: data.goals && {
      open: data.goals.open.length,
      done: data.goals.doneCount,
      overdue: data.goals.overdue,
      next: data.goals.open.slice(0, 8).map((item) => ({ text: clip(item.text, 150), kind: item.kind, due: item.dueDate })),
    },
    memoryItemsDue: data.memory?.dueNow ?? null,
    questionsDue: data.questionsDue,
    practice: practice && {
      minutesLast7Days: practice.totalMinutesLast7Days,
      sessionsLast7Days: practice.sessionsLast7Days,
      streakDays: practice.currentStreakDays,
      lastSession: practice.lastSessionAt,
    },
    nextMilestone: data.milestones?.nextMilestoneTitle ?? null,
  };
}

export function growthTools(username: string): Record<string, Tool> {
  return {
    growth_briefing: readTool({
      id: "growth_briefing",
      description: "Today's picture from My Growth: suggested next steps and the last seven days.",
      input: z.object({}),
      run: () => briefing(username),
    }),
    growth_reviews: readTool({
      id: "growth_reviews",
      description: "Saved weekly reviews, newest first, and the Monday dates of this week and last week.",
      input: z.object({ limit: z.number().int().min(1).max(8).optional() }),
      run: async ({ limit = 4 }) => {
        const now = new Date();
        const reviews = await loadReviews(username);
        return {
          thisWeek: weekStart(now),
          lastWeek: previousWeekStart(now),
          reviews: reviews.slice(0, limit).map((review) => ({
            week: review.week,
            wentWell: clip(review.wentWell, 600),
            blocked: clip(review.blocked, 600),
            changeNext: clip(review.changeNext, 600),
          })),
        };
      },
    }),
    growth_save_review: writeTool({
      id: "growth_save_review",
      description: "Save the weekly review for this week or last week. Fields you omit keep their saved text.",
      input: z.object({
        week: z.enum(["this", "last"]),
        went_well: answer.optional().describe("What went well, in the user's words."),
        blocked: answer.optional().describe("What got in the way."),
        change_next: answer.optional().describe("One change for next week."),
      }),
      run: async ({ week, went_well, blocked, change_next }) => {
        if (!went_well && !blocked && !change_next) throw new Error("Answer at least one question.");
        const now = new Date();
        const key = week === "this" ? weekStart(now) : previousWeekStart(now);
        await updateUserData<unknown>(username, REVIEW_NAMESPACE, [], (stored) => {
          const reviews = normalizeReviews(stored);
          const old = reviews.find((review) => review.week === key);
          const entry = {
            week: key,
            wentWell: went_well ?? old?.wentWell ?? "",
            blocked: blocked ?? old?.blocked ?? "",
            changeNext: change_next ?? old?.changeNext ?? "",
            updatedAt: now.toISOString(),
          };
          return normalizeReviews([...reviews, entry]).slice(0, REVIEW_LIMIT);
        });
        return { message: `Saved the review for the week of ${key}.`, link: `/organise/review?week=${week}` };
      },
    }),
    practice_recent: readTool({
      id: "practice_recent",
      description: "Recent practice sessions and weekly totals for the active master subject.",
      input: z.object({ days: z.number().int().min(1).max(90).optional().describe("Default 14.") }),
      run: async ({ days = 14 }) => {
        const data = await loadPracticeLogData(username);
        if (!data.subject) return { note: "No master subject is chosen. Choose one on the Learning page." };
        const since = daysAgo(days - 1);
        const sessions = data.sessions.filter((session) => session.date >= since);
        return {
          subject: data.subject.name,
          streakDays: data.insights.currentStreakDays,
          weeklyTargetMinutes: data.insights.weeklyTargetMinutes,
          weeks: data.insights.weeks.slice(-4),
          total: sessions.length,
          sessions: sessions.slice(0, 20).map((session) => ({
            date: session.date,
            skill: session.subject,
            minutes: session.minutes,
            type: session.type,
            effort: session.effort,
            feel: session.feel,
            focus: session.focus || undefined,
            next: session.next,
          })),
        };
      },
    }),
    practice_log_session: writeTool({
      id: "practice_log_session",
      description: "Log one practice session under the active master subject.",
      input: z.object({
        skill: z.string().trim().min(1).max(LIMITS.subject).describe("Skill practised."),
        minutes: z.number().int().min(1).max(LIMITS.minutesMax),
        date: dateInput.optional().describe("Default today. Not in the future."),
        type: z.enum(PRACTICE_TYPES).optional().describe("free is sparring or free work. Default drill."),
        effort: z.number().int().min(1).max(10).describe("Effort 1 to 10. Ask the user."),
        feel: z.number().int().min(1).max(5).describe("How it felt, 1 poor to 5 great. Ask the user."),
        focus: z.string().max(LIMITS.focus).optional(),
        notes: z.string().max(LIMITS.notes).optional(),
        next: z.string().max(LIMITS.focus).optional().describe("One thing to work on next time."),
      }),
      run: async ({ skill, date, type = "drill", ...rest }) => {
        const scope = await getMasterSubjectScope(username);
        if (!scope.activeId) throw new Error("Choose a master subject first from the Learning page.");
        const checked = validateSessionInput(
          { ...rest, subject: skill, date: date ?? todayKey(), type },
          resolveToday(undefined),
        );
        if (!checked.ok) throw new Error(checked.error);
        const now = new Date().toISOString();
        const session = { ...checked.value, id: crypto.randomUUID(), createdAt: now, updatedAt: now };
        await updateSessions(username, scope, (current) => {
          if (current.length >= LIMITS.maxSessionsPerSubject) throw new Error("The session limit is reached.");
          return [...current, session];
        });
        return {
          message: `Logged ${session.minutes} minutes of ${session.subject} on ${session.date}.`,
          link: "/organise/practice-log",
        };
      },
    }),
  };
}
