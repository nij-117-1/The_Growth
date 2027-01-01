# Weekly Review: architecture

## Parts

- **Page** (`webui/src/app/(authenticated)/personal/review/page.tsx`): a server page, rendered on each request. It checks the session, reads the chosen week, loads the saved reviews and the week's recap, works out the previous review and the highlights, and passes them to the screen. Sets the title "Weekly Review | My Growth".
- **Loading state** (`loading.tsx`): a skeleton of the header and two columns, with the screen-reader line "Loading your weekly review…".
- **Error state** (`error.tsx`, a client component): shown when saved reviews cannot be read. It says nothing was changed and offers a retry.
- **Form** (`webui/src/features/growth/components/WeeklyReviewForm.tsx`): last week's change check, the "Start from your week" chips, the three questions, and the save line.
- **Recap panel** (`webui/src/features/growth/components/WeekRecapPanel.tsx`): read-only facts about the week, with links to the source apps.
- **Earlier reviews** (`webui/src/features/growth/components/PastReviews.tsx`): a list of other weeks, each collapsed, with a two-tap delete and an example when the list is empty.
- **Review rules** (`webui/src/features/growth/lib/reviews.ts`): week start and names, shifting weeks, the review record and its normaliser, the previous review, the count of reviewed weeks, and the rule for when a review is due.
- **Highlight rules** (`webui/src/features/growth/lib/highlights.ts`): turns the recap into short sentences, and adds a line without duplicates or over-length.
- **Recap** (`webui/src/features/growth/lib/recap.ts`): gathers the week's facts from My Path, Mind Gym, milestones, and promises. Each source is read separately.
- **Saved reviews** (`webui/src/features/growth/lib/data.ts`, function `loadReviews`).
- **Server actions** (`webui/src/features/growth/actions.ts`): `saveWeeklyReviewAction` and `deleteWeeklyReviewAction`. Both check the session first.
- **Shared components:** the page header, the empty state, and the error state (`webui/src/features/common/components/`).
- **Activity log:** not written by this page.

## Server and browser split

- **Server:** checks the session, reads the reviews and the recap, checks each save (the week must be this week or last week, and the text must be within limits), writes the review to the person's file, and refreshes the related pages.
- **Browser:** holds the typed answers, the "unsaved" state, the highlight chips, the toast, and the two-tap delete state. It refreshes the page data after a save.
- **Why it matters:** the server decides which weeks may be edited, so a stale page cannot change an old week. A damaged saved file stops the page at the error screen, so an empty form cannot overwrite it.

## Request path

```
Page load
  → server: check session → read "week" option → choose week (Monday default)
  → server: load saved reviews (throws if the file is damaged → error screen)
  → server: load recap for the week (each source safe; failed source → null)
  → server: find this week's review, the previous week's review, and highlights
  → browser: show form, recap, and earlier reviews
Save review
  → browser: server action saveWeeklyReviewAction(week, answers, change check)
  → server: check session → check text and week → must be this week or last week
  → server: add or replace the week's review (one per week, newest first, at most 260)
  → server: refresh related pages (My Growth, Organise, this page)
  → browser: toast "Weekly review saved." → refresh page data (recap and list update)
Delete earlier review (two taps)
  → browser: deleteWeeklyReviewAction(week) → server: remove that week → refresh
```

## Connections to other apps

- **My Path** (sessions finished, checkpoints ticked) and **Mind Gym** (days practised), **milestones**, and **promises** supply the recap. These are read only.
- **Today** shows a "Weekly review" item when a review is due (Friday to Sunday for the current week, or on Monday for the week that just ended, when neither week is saved).
- **My Growth** links here and its next-step rule points here.
- **Growth agent** links to a specific week after a save.
- **Redirects** from `/growth/review` and `/organise/review` reach this page.

## AI and external calls

- **No AI model is called.** The growth actions file and the page do not call any AI service. The page says so on screen.
- **No external service** is called.
- **On failure:** the person sees "Could not save. Your text is still here, so try again." (server) or "Could not reach the server. Your text is still here, so try again." (browser); the text stays on screen. A damaged saved file shows the error screen and nothing is written. Nothing comes back from a model.
- **eu-compliance-review applies:** the reviews are personal reflections and may describe difficulties. Review the notice, retention (260 weeks kept), access, and the other apps' data read by the recap.

See also the project architecture in [../../../webui/architecture.md](../../../webui/architecture.md).
