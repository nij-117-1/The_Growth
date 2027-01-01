# Get known

## Summary

Get known is the app at `/path/known`, titled "Get known" on the page. It helps a person keep a plain list of their real public work (talks, articles, competitions, projects, awards and volunteering), suggests the next small step to take, and builds a one-page profile from that list. The profile can be copied or downloaded as Markdown. Nothing is published for the person. An optional AI helper drafts a short bio or a post from the ticked work. The list is kept for one career path at a time.

Terms used in this doc:

- **Path**: the goal the list belongs to, for example "become a great teacher". Made in the Path map (`/path/map`). The list is kept per path.
- **Entry**: one piece of work. Has a type, a title, a date, an optional link, an optional note ("your part") and an optional link back to an idea from the ladder.
- **Ladder**: the fixed list of ideas for public work, from small to big, in one of three field packs (medicine, sport, general).
- **Next step**: the first idea on the ladder that the person has not yet marked as done.
- **One page**: the profile preview, built from the ticked entries, the name and the "About me" text.
- **Pack**: the field group (medicine, sport or general) that picks which ladder is shown.

## Where it is reached

- Navigation board: Work and money category, "Tools" group, as "Get known" (`webui/src/features/navigation/lib/app-categories.ts`, line 123). The catalogue lists it as "Get known" under Work and money.
- URLs:
  - `/path/known`: the only page of this app.
- Redirects from old addresses: none found for `/path/known`.
- Linked from: the CV Builder's work evidence ("Record some work in Get known, so you can tick it here", `webui/src/features/career/lib/cv-view.ts`, line 39). The Path map and the milestones page are linked from this app.

## Sub-apps, tabs, and modes

None. The catalogue describes three tabs. The code is one screen with two columns, as the adopted-design note in `webui/src/features/path/known/components/KnownApp.tsx` (line 2) says on purpose. The parts are:

- **My work**: the list of entries, with "Add your work" and, for each entry, edit and delete.
- **Your next step**: one idea from the ladder, with "I did this".
- **All ideas, from small to big**: the full ladder, folded.
- **Your one page**: the live preview, with copy and download.
- **Edit my profile, choose work, or draft with AI**: a folded panel under the preview, with the name, the "About me" text, the ticks and the AI draft.
- **Add or edit one piece of work**: a dialog opened from any add or edit button.

## Access

- The page calls `validateIdentity()` (`webui/src/features/identity/lib/auth-guard.ts`). A signed-out visitor is sent to `/login`.
- The list belongs to the signed-in account and to one path. Every action takes the owner from the signed-in session, and entries are read only for the active path.
- Without an active path, the page shows the "First, set where you want to go" state instead of the list.
- The app is not split by master subject. It follows the active career path.

## Exits and outcomes

- "Make my path" (no path yet): goes to `/path/map`.
- "See my skill portfolio" and the line "Proof of skills goes in your milestones and portfolio": go to `/learn/milestones`.
- "Change" next to "Your path": goes to `/path/map`.
- "Open link" on an entry: opens the person's link in a new tab.
- "Copy profile" and "Download": give the one page as Markdown. Nothing is sent anywhere.
- The CV Builder reads the entries to tick work evidence (see [CV Builder](../cv-builder/README.md)). This is a read, not a link from this page.

## Open questions

- The catalogue says the app has three tabs. The code is one screen. The catalogue entry should be updated, or the code changed. Not decided here.
- The CV Builder's evidence list reads every Get known entry, not only the entries of the active path (`webui/src/features/career/lib/evidence.ts`, which calls `readKnown` and keeps all entries). Logged as Partial: the CV may show work from an older path. Confirmed by reading; not run.
- The ladder text is fixed in code (`webui/src/features/path/known/lib/ladders.ts`). Any change there changes every user's next step.
- Layout at phone widths was not run. No build or tests were run.

## Index

- [Architecture](architecture.md): parts, the server and browser split, connections, AI calls.
- [Flow](flow.md): the three states, the add and edit flow, the ladder, the profile, and the page specification.
- [Design](design.md): layout, patterns, colour roles, interaction rules, exceptions.
- [Data](data.md): entries, the one-page profile, and the fields of each.
- [Requirements](requirements.md): numbered requirements with status and acceptance checks.
- Shared architecture: [webui architecture](../../../webui/architecture.md).
