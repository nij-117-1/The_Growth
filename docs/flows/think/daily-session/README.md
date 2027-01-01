# Daily session

## Summary

The Daily session is the page at `/think/session`, called "Daily brain session" on screen. It puts three short steps in order for today: review what is due, one memory exercise, and one thinking drill. Each step takes about 5 minutes, so the whole session takes about 15 minutes. The page also shows a 14-day record of practice days and a reminder for a brain check-in. The app writes nothing. It reads the practice log and the due counts, and it links to the apps where the work is done.

Terms used in this doc:

- **Station**: one of the three steps. Each has a state: done (finished today), clear (nothing is due, so nothing to do), or to do.
- **Current step**: the first station still to do. It opens up with one main button.
- **Practice day**: a calendar day on which the person did something that counts. A day is shown as "some practice" when any entry exists, and as "memory exercise and thinking set" when both a memory exercise and a whole thinking set were done.
- **Check-in**: a short brain check-in, once every 30 days.

## Where it is reached

- Navigation board: Think category, "Practise" group, `/think/session` (`webui/src/features/navigation/lib/app-categories.ts`, line 29).
- Navigation config: "Daily session" under the "Today" area (`webui/src/config/navigation-areas.ts`, line 155).
- Today page: an item "Mind Gym daily session" links to `/think/session` when the Mind Gym status is unknown, and the same link is used for the session item (`webui/src/features/today/lib/today.ts`, lines 94 and 103).
- Mind Gym home page: "Daily brain session" card with "Open session" (`webui/src/app/(authenticated)/gym/page.tsx`, line 154).
- URLs:
  - `/think/session`: the only page.
- Redirect from an old address: `/gym/session/:path*` moves to `/think/session/:path*` (`webui/next.config.ts`, line 120, permanent).

## Sub-apps, tabs, and modes

This app has no tabs and no modes. Its three stations link out to:

- **Review what is due**: "Revision sets" (`/remember/memory-revision`) or "Memory questions" (`/remember/memory-questions`). The one that has the due items opens first.
- **One memory exercise**: the memory exercise practised least recently, chosen from words, numbers, names, and shopping list. Others are offered under "Pick a different one" and include the memory palace.
- **One thinking drill**: the Daily Mix (`/think/daily`). Other drills are offered under "Pick a different one".

Each of these is documented in its own folder.

## Access

- The page reads the signed-in username with `validateIdentity()` (`webui/src/app/(authenticated)/think/session/page.tsx`).
- The due counts read the active master subject with `getMasterSubjectScope()`. The rest of the page does not use the subject.
- If the due counts cannot be read, the page still shows, and the review step says so.

## Exits and outcomes

- **Start: <step or exercise>**: the main button on the current step. Opens the linked app.
- **Pick a different one**: opens a list of other ways to do the same step.
- **Any step that is not current**: the whole row is a link to that step's app.
- **Keep exploring Think**: a link to `/think` shown when all steps are done.
- **Take the brain check-in / See your check-ins**: links to `/personal/brain-check-in`.
- **Try again**: reloads `/think/session` when the practice history could not be read.

Outcome: the page changes when the person comes back. A finished step is marked done, and the 14-day record fills in. Nothing on this page is saved.

## Open questions

- Phone and tablet layout was not run in a browser. Checked by reading only.
- The due counts depend on the memory apps' stores (not read here). Their values were taken as given.
- The rule for "Pick a different one" in the memory step lists every memory exercise, including the palace, but the automatic pick does not include the palace. This is as coded; it was not checked whether it is intended.
- The session's loading screen (`loading.tsx`) shows "Loading today's session..." and two grey blocks. It was not run.

## Index

- [Architecture](architecture.md): the parts, the read-only flow, the links out.
- [Flow](flow.md): the one page, its states, and its actions.
- [Design](design.md): layout, patterns, colour roles, exceptions.
- [Data](data.md): what is read, and the day marks it builds.
- [Requirements](requirements.md): numbered requirements with status and source.
- Related: [Think Drills](../think-drills/README.md), [Maths track](../maths-track/README.md), [Memory drills](../../remember/memory-drills/README.md), [Spaced revision](../../remember/spaced-revision/README.md), [Question bank](../../remember/question-bank/README.md), [Brain check-in](../../personal/brain-check-in/README.md).
- Webui architecture: [webui architecture](../../../webui/architecture.md).
