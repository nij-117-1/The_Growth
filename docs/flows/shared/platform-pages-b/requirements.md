# Requirements: platform pages (part B)

Each requirement below is stated only where the code implements it, or where the apps lister asks for a page that the code does not have. The status is one of:

- **Built**: the code does what the statement says, and the source was read.
- **Partial**: the code does it in some places only.
- **Not built**: the lister asks for it and no code exists.
- **Unknown**: the code exists but the part that does the work was not read in this pass.

Each requirement has an acceptance check (one line a tester can run) and a source (the file that holds the rule). The prefix is `PPB`.

## Skill manager (`/skills`)

- **PPB-FR-01**: The page lists every saved skill, and shows "No skills yet" with an example card when there are none.
  - Status: Built.
  - Acceptance check: with no skills saved, the page shows "No skills yet" and the example "Spanish" card.
  - Source: `skills/page.tsx`; `features/skills-page/components/skills-page.tsx`.
- **PPB-FR-02**: The add button is disabled when the person has reached the skill limit.
  - Status: Built.
  - Acceptance check: with 50 skills saved, the add button is disabled.
  - Source: `features/skills-page/components/skills-page.tsx` (`disabled={list.atLimit}`); `features/master-subject/types.ts` (`MAX_MASTER_SUBJECTS = 50`).
- **PPB-FR-03**: Removing a skill asks for a second step with a cancel button.
  - Status: Built.
  - Acceptance check: choosing Delete opens a dialog with a cancel button and a destructive button before anything is removed.
  - Source: `features/skills-page/components/skills-page.tsx` (removal dialog with `setRemoving(null)` and `remove(removing)`).

## Start here (`/start`)

- **PPB-FR-04**: If the saved goal cannot be read, the page shows a plain message and says nothing was changed.
  - Status: Built.
  - Acceptance check: when the goal read fails, the alert "Your saved goal could not be loaded. Nothing was changed." appears, with role "alert".
  - Source: `start/page.tsx`.
- **PPB-FR-05**: The bottom button reads "Go to the dashboard" when a goal exists and "Skip for now" when it does not.
  - Status: Built.
  - Acceptance check: with no goal, the button reads "Skip for now"; with a goal, "Go to the dashboard".
  - Source: `start/page.tsx`.

## Sample pages (`/example`, `/example/settings`)

- **PPB-FR-06**: The settings sample shows the signed-in username and e-mail read-only.
  - Status: Built.
  - Acceptance check: both fields are filled from the sign-in record and cannot be edited.
  - Source: `example/settings/page.tsx` (`readOnly`).

## Unknown addresses (`/[...catchAll]`)

- **PPB-FR-07**: Any signed-in address with no page shows the not-found response.
  - Status: Built (the call is made). The text of the response is Unknown.
  - Acceptance check: open a signed-in address with no page and see the not-found response, not a blank screen.
  - Source: `[...catchAll]/page.tsx` (`notFound()`); `features/common/components/NotFoundPage.tsx` exists, but whether the app uses it for this response was not checked.

## Dashboard (`/dashboard`)

- **PPB-FR-08**: The view is chosen from the `view` query first, then the remembered cookie, and defaults to Overview.
  - Status: Built.
  - Acceptance check: `/dashboard?view=skill` shows By skill even when the cookie says overview; with neither set, Overview shows.
  - Source: `dashboard/page.tsx`; `features/dashboard/lib/view.ts` (`resolveView`).
- **PPB-FR-09**: The old choice "focus" is still read as Overview.
  - Status: Built.
  - Acceptance check: a cookie with the value "focus" shows Overview.
  - Source: `features/dashboard/lib/view.ts` (`toView`).

## Category and menu hubs (`/general`, `/personal`, `/tools`, `/utilities`)

- **PPB-FR-10**: A hub can be searched by name or need, and an empty group says "No apps here yet."
  - Status: Built.
  - Acceptance check: type a word in the search box and the list filters; an empty category shows "No apps here yet.".
  - Source: `features/menu-hubs/components/CategoryHub.tsx`; `features/menu-hubs/components/MenuHub.tsx`.
- **PPB-FR-11**: The Tools hub links to Notes for new people.
  - Status: Built.
  - Acceptance check: the header link "New here? Start with Notes" opens `/personal/notes`.
  - Source: `tools/page.tsx`.
- **PPB-FR-12**: The Utilities hub gives the count of utilities and the count of groups in its description.
  - Status: Built.
  - Acceptance check: the description reads with the two counts computed from `utilitiesSections`.
  - Source: `utilities/page.tsx`.

## RSS Feed Manager (`/general/rss/manager`)

- **PPB-FR-13**: The page manages the feed providers that the RSS viewer reads.
  - Status: Unknown (the manager component was not read).
  - Acceptance check: add and remove a feed provider, then open the viewer and see the change.
  - Source: `general/rss/manager/page.tsx`; `features/utilities/rss/components/manager/RssManagerPage`.

## My Growth (`/growth`)

- **PPB-FR-14**: A goal read that fails does not cause the "add a goal" step to be suggested.
  - Status: Built.
  - Acceptance check: with the goals read failing, the suggested steps do not include adding a goal.
  - Source: `growth/page.tsx` (`openGoals: data.goals?.open.length ?? 1`, with the comment "Unknown is not zero").

## Mind Gym (`/gym`, `/gym/progress`, `/gym/work`, `/gym/x/[id]`)

- **PPB-FR-15**: Mind Gym Today shows one pick and a count of practice days this week.
  - Status: Built.
  - Acceptance check: after practice on two days, the line reads "You practised on 2 days this week.".
  - Source: `gym/page.tsx`.
- **PPB-FR-16**: If saved work cannot be read, the pick ignores it and the page says so.
  - Status: Built.
  - Acceptance check: with the attempts read failing, the alert "Your saved work could not be loaded, so this pick ignores it." appears.
  - Source: `gym/page.tsx`.
- **PPB-FR-17**: If goals cannot be read, the goal form is replaced by an alert.
  - Status: Built.
  - Acceptance check: with the profile read failing, the alert "Your goals could not be loaded. Reload to try again." appears in place of the form.
  - Source: `gym/page.tsx`.
- **PPB-FR-18**: My progress compares the last 4 weeks with the 4 weeks before, per activity.
  - Status: Built.
  - Acceptance check: with two activities saved in both periods, the page shows two cards, each with two period rows.
  - Source: `gym/progress/page.tsx`; `features/gym/progress/lib/results.ts` (`trends`).
- **PPB-FR-19**: Deleting progress history needs a second tap.
  - Status: Built.
  - Acceptance check: the first tap changes the label to "Tap again to delete all progress history"; only the second tap clears the list.
  - Source: `gym/progress/page.tsx` (`ConfirmButton`); `features/gym/progress/lib/store.ts` (`clearResults`).
- **PPB-FR-20**: The share bar on My progress does not animate when reduced motion is set.
  - Status: Built.
  - Acceptance check: with reduced motion on, the bar width changes without animation.
  - Source: `gym/progress/page.tsx` (`motion-safe:transition-[width]`).
- **PPB-FR-21**: My work keeps the saved work when it cannot be read, and says it was not deleted.
  - Status: Built.
  - Acceptance check: with the attempts read failing, the alert "Your saved work could not be loaded. It has not been deleted. Reload to try again." appears.
  - Source: `gym/work/page.tsx`.
- **PPB-FR-22**: An exercise id that does not exist shows the not-found response.
  - Status: Built.
  - Acceptance check: `/gym/x/<unknown id>` shows the not-found response.
  - Source: `gym/x/[id]/page.tsx` (`notFound()`).

## Learn (`/learn`, `/learn/tools`, `/learn/sessions`, `/learn/skill-architect/*`)

- **PPB-FR-23**: Learn shows the subject being studied, or three starting steps when none is set.
  - Status: Built.
  - Acceptance check: with no active subject, the steps "Add the subject you are studying." and the button "Choose a subject" appear; with one, "Studying now" and the subject name appear.
  - Source: `learn/page.tsx`.
- **PPB-FR-24**: The Learning Tools directory shows which subject the tools use.
  - Status: Built.
  - Acceptance check: with an active subject, the sentence "The tools use <name> as background." appears.
  - Source: `learn/tools/page.tsx`.
- **PPB-FR-25**: The My Sessions page reports when the saved items could not be collected.
  - Status: Unknown (the hub that shows the report was not read).
  - Acceptance check: with collecting failing, the hub shows a message (to be confirmed).
  - Source: `learn/sessions/page.tsx` (passes `failed`); `features/learning/sessions-hub/components/SessionsHub`.
- **PPB-FR-26**: An unknown skill tree id shows the not-found response.
  - Status: Built.
  - Acceptance check: `/learn/skill-architect/<unknown id>` shows the not-found response.
  - Source: `learn/skill-architect/[id]/page.tsx` (`notFound()`).

## Linguistic (`/linguistic`)

- **PPB-FR-27**: Before a language pair is chosen, the page asks only for the pair.
  - Status: Built.
  - Acceptance check: with no pair chosen, the heading "Learn a language by using it" and the pair form appear, and no tool list.
  - Source: `linguistic/page.tsx`.
- **PPB-FR-28**: On phones, the tool list is compact rows, and the full directory disclosure is hidden below the `md` breakpoint.
  - Status: Built (class-based; not run at phone width).
  - Acceptance check: at a phone width, "Browse all N tools" is not shown and the compact list is.
  - Source: `linguistic/page.tsx` (`max-md:hidden`, `PhoneToolList`).

## Today's Training (`/path`)

- **PPB-FR-29**: With no active path, the page offers "Set my goal" and explains the three steps.
  - Status: Built.
  - Acceptance check: with no path, the card "Start with your goal" shows with the button "Set my goal" linking to `/start`.
  - Source: `path/page.tsx`.
- **PPB-FR-30**: If the paths cannot be read, the page says nothing was lost and offers "Try again".
  - Status: Built.
  - Acceptance check: with the paths read failing, the message "Your path could not be loaded. Nothing was lost or changed." and the button "Try again" appear.
  - Source: `path/page.tsx`.
- **PPB-FR-31**: When the body check cannot be read, today's session ignores it and the page says so.
  - Status: Built.
  - Acceptance check: with the body log read failing, the alert "Your body check could not be loaded, so today's session ignores it." appears.
  - Source: `path/page.tsx`.
- **PPB-FR-32**: A path whose stages were drafted by AI says so on the page.
  - Status: Built.
  - Acceptance check: with `aiDrafted` set, the note "These stages are an AI draft. Please check them." appears.
  - Source: `path/page.tsx`.
- **PPB-FR-33**: The "Also today" recovery link changes when today's body check exists.
  - Status: Built.
  - Acceptance check: with no body check today, the link reads "Say how you feel today"; with one, "Body and recovery".
  - Source: `path/page.tsx`.

## Redirects and missing pages

- **PPB-FR-34**: The brain-dump addresses redirect to Notes.
  - Status: Built.
  - Acceptance check: open `/tools/brain-dump` and land on `/personal/notes`.
  - Source: `webui/next.config.ts` (`/tools/brain-dump/:path*` → `/personal/notes`, `permanent: false`).
- **PPB-FR-35**: The three brain-dump pages listed in the lister exist as pages.
  - Status: Not built. The lister lists them, but no `page.tsx` exists; the redirect is the only code.
  - Acceptance check: a page file exists under `webui/src/app/(authenticated)/tools/brain-dump/`, or the lister entries are removed.
  - Source: `docs/APP_LISTER.md` section 5 and section 9; `webui/src/app/(authenticated)/tools/` (no brain-dump folder).

## Non-functional needs

- **PPB-NFR-01 (accessibility)**: Errors use `role="alert"`, progress and counts use `role="status"`, icon-only controls have labels, and sections use `aria-labelledby`.
  - Status: Built (in the page files read). Child components Unknown.
  - Acceptance check: the alert elements listed in PPB-FR-04, 16, 17, 21 and 31 carry `role="alert"`.
  - Source: `start/page.tsx`; `gym/page.tsx`; `gym/work/page.tsx`; `path/page.tsx`; `features/skills-page/components/skills-page.tsx`.
- **PPB-NFR-02 (touch targets)**: Buttons and links are at least 44px tall on phones.
  - Status: Partial. Many links use `min-h-11`; the Mind Gym layout raises the same sizes from `md` to `lg`. Not every control was checked.
  - Acceptance check: measure the tap target of each control on a phone width; every one is at least 44px tall.
  - Source: `gym/layout.tsx`; `gym/page.tsx`; `webui/AGENTS.md` ("UI and UX rules").
- **PPB-NFR-03 (language)**: The app declares English.
  - Status: Built.
  - Acceptance check: the page's root element has `lang="en"`.
  - Source: `webui/src/app/layout.tsx`.
- **PPB-NFR-04 (freshness of data)**: Most pages are rendered on each request, not cached.
  - Status: Partial. `force-dynamic` is set on most pages; nine pages in this folder do not set it (see `architecture.md`).
  - Acceptance check: the pages that set `force-dynamic` show current data after a change; the others need checking.
  - Source: `export const dynamic = "force-dynamic"` in the page files listed in `architecture.md`.
- **PPB-NFR-05 (retention and privacy)**: Retention periods and privacy notices for the personal data these pages show.
  - Status: Unknown. Not in these files. The eu-compliance-review applies (see `architecture.md`).
  - Acceptance check: a review covers the body log, attempts and the e-mail shown on the sample settings page.
  - Source: none in these files.

## Open questions

- The phone layout tests (PPB-FR-28, PPB-NFR-02) were not run in a browser. They rest on class names in the source.
- PPB-FR-13 and PPB-FR-25 need the component files read.
