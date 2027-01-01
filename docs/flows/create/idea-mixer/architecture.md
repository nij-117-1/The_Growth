# Idea Mixer: architecture

The Mixer is a client screen that holds the pair and the idea text, with a server part for the person's check, the saved mixes, the AI pair, the AI feedback, and the try list.

## The parts

- **Route page** (`webui/src/app/(authenticated)/create/mixer/page.tsx`): a server page. It checks the sign-in, reads the person's saved attempts, keeps the five most recent Idea Mixer ones with text, and passes them down. A failed read is passed as a flag, so the screen shows the history error and the mixer still works.
- **Mixer screen** (`webui/src/features/gym/create/components/Mixer.tsx`): a client component. It holds the two words, the idea text, the undo copy, the AI state, and the try-list state. It saves the words and the idea in browser storage as the person types.
- **Word rules** (`webui/src/features/gym/create/lib/mixer.ts`): pure. The built-in list of 32 everyday words, the random pick that avoids words already on screen, the pair for the first visit, the task text, the length limit of 40 characters per word, and the check of a pair the AI returns.
- **Saved-mix summaries** (`webui/src/features/gym/create/lib/mixer-history.ts`): pure. Keeps saved attempts of this exercise that have idea text, sorts them newest first, and shortens the text for the list (task to 120 characters, idea to 140 characters).
- **Save panel** (`webui/src/features/gym/create/components/SavePanel.tsx`) and **save hook** (`webui/src/features/gym/create/components/useSaveAttempt.ts`): the same save pieces used by Idea Gym.
- **Mixer actions** (`webui/src/features/gym/create/actions.ts`): `newPairAction` (AI pair) and the try-list action `addTryAction`. The progress note `noteCreateSaveAction` is called after a save, but does nothing for mixes (see below).
- **Shared save actions** (`webui/src/features/gym/actions.ts`): `saveAttemptAction` and `coachAction`.
- **Shared header and frame**: `ScreenHeader.tsx` and the shared feature-page frame.

## Server and browser split

- **Browser:** the two words, the idea text, the random picks, the undo, the "Written by AI" flag, and the pending and announce states. The words and the idea are kept in browser storage, so a reload keeps them.
- **Server:** the person's check, the saved mixes, the AI pair (validated before it is shown), the AI feedback, and the try list.

## Request paths

```
Open the page
  → page (server) → validates sign-in → reads recent attempts
  → keeps Idea Mixer saves with text → screen shows the pair and the history
Mix two new things (random)
  → screen picks two words from the built-in list in the browser (no server call)
Ask AI for two things
  → screen → newPairAction (server) → validates sign-in
  → AI structured call (two words) → checks the pair → returns it → screen shows it
Save only
  → screen → saveAttemptAction (server) → validates sign-in → writes the attempt
  → records activity → screen refreshes the page
Get AI feedback
  → screen → coachAction (server) → validates sign-in → AI feedback
  → writes the attempt with feedback → records activity → screen refreshes the page
Add to Try it this week
  → screen → addTryAction (server) → writes the try list → refreshes /create
```

## Connections to other apps

- **Creative Exercises** (`/create`): the entry point and the try list.
- **Shared exercise page** (`/gym/x/create-mixer`): linked from "See saved work" on this screen.
- **Activity log**: each save adds an entry (see [activity-log](../../personal/activity-log/README.md)).
- **Idea Gym** (`/create/idea-gym`): same save pieces, different record shape. See [idea-gym](../idea-gym/README.md).

## AI and external calls

**What runs on the server**

- `newPairAction`: sends the current pair (joined with "and") and a random "variety seed" to the AI model. It asks for two things: a concrete everyday thing of 1 to 3 words, and a second, unrelated one. Instructions say they must be family-friendly and from unrelated areas, and must not reuse the previous things. Temperature 0.9. The answer is checked in code: both words must be present, at most 40 characters, not the same (ignoring case), and not in the previous pair. If the check fails, the person sees "The AI gave two things that do not fit. Try again."
- `coachAction` (for "Get AI feedback"): sends the exercise title, the task text ("Combine “…” and “…” into one new idea."), and the idea text to the AI model. Same feedback shape as Idea Gym. Temperature 0.4.

**What user data is sent**

- The two words, the idea text, and the task text. Nothing else about the person is sent by these calls beyond the text the person typed.

**What comes back**

- A pair of short words (checked by the app), or four short feedback fields.

**What the person sees on failure**

- AI pair: "Could not get new things. Your pair is kept." when the call itself throws, or the server's message. The current pair stays.
- AI feedback: the server's message; the text is kept; nothing is saved.
- No model profile: "Add a model profile in Settings > AI, or ask an admin to configure a shared key."

**Labels**

- "Written by AI. Change the words if you like." appears after an AI pair.
- "“Ask AI for two things” sends your current two words to your AI model." appears under the buttons.
- The feedback block is "AI feedback", with "can be wrong".

`eu-compliance-review` applies: the words and the idea are user text, stored and sent to the AI model when asked.
