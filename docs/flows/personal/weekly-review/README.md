# Weekly Review

## Summary

A weekly reflection. The person looks back at one week (this week or last week), sees facts from that week across My Path, Mind Gym, milestones, and promises, and answers three questions: what went well, what got in the way, and one change for next week. The screen also asks whether the change chosen the week before happened. Earlier reviews are listed below, and the person can delete one.

Nothing is sent to an AI model. The review is private to the account and is shared across all skills that read it.

Terms used in this app:

- **Week:** runs Monday to Sunday. A week is named by its Monday date.
- **Review:** the saved answers for one week. One review per week.
- **Recap:** read-only facts about the week, gathered from other apps.
- **Start from your week:** one-tap facts that can be added to "What went well?".
- **Last week's change:** the change chosen in the earlier week, with an answer of Done, Partly, or Not yet.

## Where it is reached

- **Route:** `/personal/review`. Optional query `?week=last` opens last week, and `?week=this` opens this week. The folders `(authenticated)` and `personal` are not in the URL.
- **Default week:** on a Monday the page opens last week (the week that just ended). On other days it opens this week.
- **Navigation:** listed in the personal category (`webui/src/features/navigation/lib/app-categories.ts`) and in the search index as "Weekly Review" (`webui/src/features/navigation/lib/nav-index.ts`). The description is in `page-descriptions.ts`.
- **Aliases:** the category rules treat `/growth/review` and `/organise/review` as this page.
- **Old addresses:** `/growth/review/:path*` and `/organise/review/:path*` redirect permanently to `/personal/review/:path*` (see `webui/next.config.ts`).
- **From My Growth:** a link on the growth overview (`webui/src/features/growth/components/GrowthOverview.tsx`), and the growth next-step rule (`webui/src/features/growth/lib/next-step.ts`).
- **From Today:** a "Weekly review" item shows as "Due now." when a review is due (`webui/src/features/today/lib/data.ts` and `webui/src/features/today/lib/today.ts`).
- **From the growth agent:** a message with a link to `/personal/review?week=…` after a save (`webui/src/features/agent-builder/prebuilt/agents/productivity/growth.ts`).

## Sub-apps, tabs, and modes

- **This week / Last week:** two buttons at the top. The open week is shown in the secondary style and marked as the current page. Each button shows the week's Monday date.

## Access

- Signed-in people only. The page calls `validateIdentity` (`webui/src/features/identity/lib/auth-guard.ts`). A signed-out visitor is sent to `/login`.
- Saves and deletes run as server actions that check the session again.
- The page refuses to show an empty form when saved reviews cannot be read (see Open questions and `flow.md`).

## Exits and outcomes

- **My Growth** (header button) goes to `/growth`.
- **Save review** saves and shows "Weekly review saved." as a toast, then refreshes the recap and the earlier-weeks list.
- **Update review** does the same for a week that already has a saved review.
- **Delete** (two taps) removes an earlier review.
- Nothing is sent to an AI model.

## Open questions

- **Review test file:** a test file for this page exists in the same folder (`review-page.test.ts`). It was not read for this document.
- **Monday default:** the rule that Monday opens last week was read from the page code. Its effect at the end of the week was not run.
- **Recap sources:** each recap source is read on its own, and a failed source shows "Could not load". The failure path was read from code only.
- **Error button label:** the error screen uses the shared default button label "Try again". This was checked in the shared component.
- **Phone layout** was not run in a browser.

## Index

- `architecture.md`: the parts, the server split, and the request path.
- `flow.md`: the page, its states, and its on-screen text.
- `design.md`: layout on desktop and phone, colour roles, and interaction rules.
- `data.md`: the weekly review record and the facts this page reads.
- `requirements.md`: numbered requirements with status and checks.

Related apps: [Body and recovery](../body-and-recovery/README.md), [Promise land](../promise-land/README.md), [Path map](../path-map/README.md), [Activity log](../activity-log/README.md).
