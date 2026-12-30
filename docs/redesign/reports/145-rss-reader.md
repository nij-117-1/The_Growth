# 145 RSS Reader (/general/rss: viewer and manager)

Goal: a person follows a few sites and reads what is new, in one place, with a clear next step. The Manager is for keeping the list of sites; the Viewer is where people spend their time.

## Judged today (from code and screenshots)
- Partly. The Viewer works once feeds exist, but a new person had to leave for the Manager, add a feed in a dialog, and come back before seeing one article.
- Every article looked the same. Nothing showed what was new, what was read, or where to go next. Reading one article gave no way to move on to the next unread one.
- The Manager is clear and was left as it is, apart from sharing the suggested-feed list.

## What changed
- Viewer empty state: "Follow Hacker News", "Follow BBC World", "Follow NASA" buttons. One tap saves the feed (name, category, 60-minute refresh). "Add your own feed" still goes to the Manager.
- Read tracking, per user: opening an article marks it read. Unread articles show an "Unread" label and bold title; read ones are muted.
- Header count: "N unread · M articles", or "All read · M articles".
- "Unread only" toggle (aria-pressed). The article you have open stays in that list so it does not vanish while you read it.
- "Mark all read" applies to the articles currently shown (after search, feed, category and time filters).
- "Next unread article" button at the foot of the reader.
- "You're all caught up" success state with "Show all articles".
- New files: `lib/read-state.ts` (+ `read-state.test.ts`, pure), `lib/read-store.ts` (user-data namespace `rss-read`, under the file lock), `lib/suggested-feeds.ts`, `actions/read.ts` (list only), `hooks/useReadState.ts`, `app/(authenticated)/general/rss/read/route.ts` (POST save).
- Why a route for saving: Next queues Server Actions one at a time per page, so a save could sit behind another call and be lost on reload. The POST route is sent with `keepalive`. It checks `Sec-Fetch-Site`, validates identity and input with Zod, and saves in chunks of 100 keys.
- Changed: `FeedItemCard` (new `unread` prop), `ArticleReader` (optional `onNextUnread`), `RssViewerPage`, `RssManagerPage` (imports `SUGGESTED_FEEDS`).
- Unchanged: feed storage, fetching, cache, search and filters, the Manager UI, the reader layout, the login form.
- Specs: `general-rss-viewer.spec.ts` and `general-rss.spec.ts` now expect "Add your own feed" (was "Add your first feed") and the Follow button. Nothing else in them changed.

## Verified
- `node:test` for `read-state.test.ts`: 10 of 10 pass.
- `tsc --noEmit`: no errors in any RSS file or the new route.
- Browser flow on QA account qa145, using the real Hacker News feed (the sandbox can reach it): follow, 20 articles; opening one drops the count; Next unread drops it again; Unread only; Mark all read; caught-up state; reload keeps the marks. Desktop 1366 and phone 390, light and dark. No sideways overflow, no console errors.
- Screenshots looked at: desktop filled light, desktop caught-up dark, phone unread light, phone empty, desktop dark.
- Specs (two full runs of the three RSS specs, 1 worker): the one-tap test passed in both. Last run: 10 of 15 passed. Failures were the sign-in fixture redirecting to /login, and a leftover "Harbor Daily Test" feed in a shared account. I did not prove these are unrelated to the change.

## Not verified
- Phone dark mode of the unread list and the reader's "Next unread" on phone.
- Screen reader and keyboard walk-through; contrast of the "Unread" badge and the pressed "Unread only" button (they use the theme's secondary colour) was not measured.
- Feeds with hundreds of articles, and the read cap (2000) reached in practice.
- `lib/store.test.ts` fails under the plain jiti command: it imports via `@/`, which that command cannot resolve. This is not from this change (the file is unchanged).

## QA data
- While testing I reset qa145's read marks and feed list in `/tmp/opencode/qa/data`. It now follows Hacker News. No real user data was touched.

## Shared requests
None.

## Open decisions for the owner
- Read marks are per user, like the feed list. Should they also be per master subject?
- The one-tap suggestions save third-party sites to the account on tap. Keep that, or show a confirm?
- The read list keeps the newest 2000 articles per user; older ones may show as unread again.
