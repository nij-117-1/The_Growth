# Emotion check-in: flow

## Pages and order

1. **Open the check-in** at `/personal/feel/check-in`. Source: `webui/src/app/(authenticated)/personal/feel/check-in/page.tsx`, rendering `webui/src/features/gym/feel/components/CheckIn.tsx`.
   - While the history loads: the loading placeholder shows.
   - **No history yet:** the history column shows an example and a button to use it.
   - **History exists:** the "same as last time" button appears at the top of the form (when no family is chosen), and the history column shows the summary line and rows.
2. **Choose a family** ("Roughly, how do you feel?"). This reveals the word list, the strength, the optional trigger and need.
3. **Choose a word** ("Which word fits best?"). Save needs a word.
4. **Choose a strength** ("How strong is it?"). Default is "Medium".
5. **Optionally** write what set it off and choose or type a need.
6. **Save check-in.** The success line shows. The matched action appears, with a two-minute timer and the question "When you are done: how strong is it now?".
7. **Optionally** pick the strength now. The line under it shows what changed. Two links appear: "See what helps me" and "Back to Feel".
8. **Delete** an entry (two taps) in the history, or delete all.

## Page spec: emotion-check-in

### Identity

- **Route:** `/personal/feel/check-in`
- **Source:** `webui/src/app/(authenticated)/personal/feel/check-in/page.tsx` (server page) and `webui/src/features/gym/feel/components/CheckIn.tsx` (client component).
- **Route groups and folders:** `(authenticated)`, `personal`, `feel`. None are in the URL.
- **Page title:** "Emotion Check-in | Feeling Exercises".

### Purpose

Help the person name a feeling in about a minute, keep a history of what they named, and get one small action that fits.

### Layout regions

1. Back link and help list (shared).
2. Header: title and one-line intro.
3. Left column (wider): the form, then the matched action (after a save), then the next-step links and the practice line.
4. Right column, labelled "Past check-ins": the summary, then the rows, then "Delete all" when there are more than one.

### On-screen text

**Back link and help (shared)**

- "← Feel"
- "I need help now"

**Header**

- Title: "Emotion Check-in"
- Intro: "Name what you feel. About 1 minute."

**Form**

- Button (only when history exists and no family is chosen): "Same as last time: {feeling}, {strength in lower case}"
- Legend: "Roughly, how do you feel?"
- Family choices, in order: "Happy", "Sad", "Angry", "Afraid", "Ashamed", "Calm", "Not sure"
- Legend (after a family is chosen): "Which word fits best?" Word choices are the family's words, for example for Afraid: "Nervous", "Worried", "Anxious", "Overwhelmed", "Insecure", "Panicked", "Uneasy".
- Legend: "How strong is it?" Choices: "Very mild", "Mild", "Medium", "Strong", "Very strong".
- Label: "What set it off?" with "(optional)".
- Label: "What do you need?" with "(optional)". Group label (screen reader): "Common needs". Need choices: "Rest", "Space", "To be heard", "Support", "Clarity", "Respect", "Connection", "To act".
- Save hint (one of three):
  - "Saving: {family}, {word}, {strength in lower case}."
  - "Choose the word that fits best to save."
  - "Choose a feeling above to start."
- Button: "Save check-in", or "Please wait…" while saving.
- Status after save: "Saved. Well done for noticing."
- Errors: "Pick a feeling and how strong it is." (server), "Could not save. Your answers are kept. Try again." (server), "Something went wrong. Your answers are kept. Try again." (screen).

**Matched action (after a save)**

- Section label: "Something to try now"
- The action's title and numbered steps (from the action list in `calm.ts`), with the two-minute timer. Timer button: "Start 2-minute timer" or "Stop timer"; "Time is up." at the end.
- Legend: "When you are done: how strong is it now?" with the same five strength choices.
- Status after a strength choice:
  - "Saved. That helped a bit." (better)
  - "Saved. Some feelings take longer, and that is fine." (same)
  - "Saved. Try another thing, or talk to someone you trust." (worse)

**Next steps (after a save)**

- Links: "See what helps me", "Back to Feel".

**Safety note (when the trigger or need suggests danger)**

- Same text as the shared safety note.

**Practice line**

- "This is practice, not therapy. If anyone is in danger, contact local emergency services or a trusted person. Check-ins are saved to your account and are not sent to any AI."

**History column ("Past check-ins")**

- Heading: "Past check-ins"
- Empty text: "Nothing yet. For example: “Nervous, medium, before a meeting. I need clarity.”" and the button "Use this example".
- Summary line: "{total} saved · {n} in the last 7 days" and, when there is a most-often family, " · most often {family in lower case}".
- Each row: summary "{date} · {word}"; inside: the strength label; the trigger text (if any); "Needed: {need}" (if any); a button "Delete", which when armed reads "Tap again to delete “{word}”".
- "Delete all" (when more than one): "Delete all", armed as "Tap again to delete all {n}".
- Status line: "Deleted."

**Source of these strings:** `CheckIn.tsx`; `types.ts` (families, words, needs, strengths); `MatchedAction.tsx`; `calm.ts` (action titles and steps); `TwoMinutes.tsx`; `SafetyNote.tsx`; the loading placeholder in `loading.tsx`.

### States

- **Empty (no history):** the history column shows the example sentence and the "Use this example" button. Choosing it fills the form (Nervous, Medium, Before a meeting, Clarity) without saving.
- **Loading:** "Loading your past check-ins…" with placeholder bars. The form is not shown until the page loads.
- **Error:** an alert line under the form. Typed answers are kept.
- **Success:** "Saved. Well done for noticing." and the matched action, plus the two next-step links. The form clears.

### Actions

- **Family choice:** sets the family and clears the word.
- **Word, strength, need chips:** set the value. Need chips toggle (pressing a chosen need clears it).
- **Same as last time:** fills the feeling and strength from the latest check-in. The situation and need are left blank. Nothing is saved.
- **Use this example:** fills the example. Nothing is saved until "Save check-in" is pressed.
- **Save check-in:** saves. Disabled until a word is chosen.
- **Strength now (matched action):** saves a moment. Disabled after one choice.
- **Delete (two taps), Delete all (two taps):** remove a check-in or all check-ins, with the name of what goes in the armed label.

### Data on this page

See `data.md`.
