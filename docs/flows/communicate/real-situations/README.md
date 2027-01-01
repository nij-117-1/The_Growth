# Real situations

## Summary

Real situations is a practice library for the moments that count, such as a patient history, breaking bad news, asking for more time, or settling two teammates. The person picks a field (medicine and health care, sport and fitness, or any other field), picks a moment from the library, or describes their own. The AI plays the other person in a short chat. When the person finishes, the AI coach gives short feedback: what worked, one change to make next time, and a better line. Saved feedback lists the last practices, and "Practise this again" returns to the same moment.

The catalogue line is "Practise the moments that count." The library is made of invented people only. The footer of each screen says so.

The app belongs to the Communicate category. Its data and its "My Path" link come from the Path area (`webui/src/features/path/`).

## Where it is reached

- Navigation: the Communicate board, group "Practise" (`webui/src/features/navigation/lib/app-categories.ts`).
- Main URL: `/communicate/real-situations`. The route group `(authenticated)` is not in the URL.
- Old address: `/path/situations` and everything under it redirects permanently to `/communicate/real-situations` (`webui/next.config.ts`).
- Page file: `webui/src/app/(authenticated)/communicate/real-situations/page.tsx`. Its loading state is `loading.tsx`. The metadata title is "Real situations | Communicate". The on-page heading is "Real situations".

## Sub-apps, tabs, and modes

This app has no tabs. It has one page with two main views, and a library with two groups of moments:

- **Library** (the default view): the choice of field, the list of moments, the "Describe your own situation" card, and the saved feedback list. Purpose: choose a moment.
- **Practice** (opens when a moment is chosen): the chat with the AI in the role, the feedback, and the saved result. Purpose: practise the moment. It shares the page and the saved list with the library.
- **Field choice**: "Medicine and health care", "Sport and fitness", or "Any other field". It changes which moments are listed. It starts on the person's path field when they have one.
- **Teams and leading**: a group of seven group moments with several teammates in the AI's role. They are listed under every field.
- **Own situation**: a moment the person describes (who is there, and what is happening). Purpose: practise any conversation.

## Access

- The page sits in the `(authenticated)` route group, inside the Communicate layout.
- The page server component calls `validateIdentity()` and reads the person's path and saved feedback. Every server action calls `validateIdentity()` too.
- The username is never taken from the browser.

## Exits and outcomes

- **All situations** (during practice): returns to the library. With a chat in progress and no feedback yet, a two-step confirm ("Tap again to leave and lose this chat") comes first.
- **Choose another situation** (after feedback): returns to the library.
- **Practise again** (after feedback) and **Practise this again** (on the "Where you left off" card): starts the same moment again.
- **Saved feedback**: finished feedback is saved to the person's account (up to 30 items) and shows in the saved list. Deleting it is a two-step action.
- **Outcome**: saved feedback and one activity record for each finished practice with no safety concern (see `data.md`).
- **Safety exit**: when the text suggests danger, the page shows a safety note, and the feedback is not saved.

## Open questions

- The activity record is written after the feedback is saved. The code's `try` around the save means a failed save still returns the feedback, and the activity record is then written as well. Read from the code only.
- The saved list falls back to an error box when its store cannot be read. The page still offers practice. Not run.
- `features/path/situations/lib/resume.ts` finds a saved moment by its title. If a title changes in the library, the "Practise this again" card shows "This moment is no longer in the list. Pick another one below." Not run.
- Not run here: the layout at phone widths, and the model output.

## Index

- [architecture.md](architecture.md): parts, server and browser split, request paths, and AI calls.
- [flow.md](flow.md): the numbered steps and the page spec.
- [design.md](design.md): layout, patterns, colour roles, and exceptions to the UI rules.
- [data.md](data.md): stored records, fields, and lifecycle.
- [requirements.md](requirements.md): numbered requirements with status and acceptance checks.

Related apps: [Everyday Conversations](../everyday-talk/README.md) (the same kind of role-play chat with feedback) and [Hard conversation](../hard-conversation/README.md).

Architecture of the whole web app: [webui architecture](../../../webui/architecture.md).
