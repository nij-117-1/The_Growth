# Stressed now: flow

## Order of use

1. The person opens `/personal/feel/stress`.
2. They can start the breathing guide first, or write a worry first. The page does not force an order.
3. They add worries one at a time.
4. They sort each worry into "I can act" or "Let go for now". Tapping a chosen sort again clears it.
5. Once there is at least one "I can act" worry, the pick section appears. They choose one.
6. The page shows the first small step for that worry.
7. They can "Choose a different one" to clear the pick and start again from step 5.

### Branches

- **No worries yet**: the page shows the example prompt and two example buttons.
- **Worry added but not sorted**: the count reads "N to sort".
- **All sorted**: the count reads "All sorted".
- **No "I can act" worry**: the pick section does not appear.
- **Danger words found**: the safety panel appears under the worry list. It stays while the text keeps matching.
- **Breathing timer**: starting it marks the "Breathe" step as done. Stopping it does not undo that mark.

## Page spec: Stressed now

### Identity

- Route: `/personal/feel/stress`
- Source: `webui/src/app/(authenticated)/personal/feel/stress/page.tsx`
- Route group: `(authenticated)`. Real URL without it: `/personal/feel/stress`.
- Component type: server page. Client part: `StressNow` and its children.
- Browser title: "Stressed now | Feeling Exercises".

### Purpose

Help a person calm their body, separate what they can act on from what they can let go for now, and choose one small next step.

### Layout regions

1. Back link "← Feel" and the help panel.
2. Title block: "Stressed now" and one line of guidance.
3. Progress line with three steps.
4. Left column (wide screens): breathing guide, kept in view while sorting.
5. Right column: worry form, worry list, the pick section.
6. Practice line at the bottom.

On phones the columns stack: breathing guide first, then worries, then the pick.

### On-screen text

Sources: `webui/src/features/gym/feel/components/StressNow.tsx` (worries, progress, pick); `.../StressBreath.tsx` (breathing); `webui/src/features/gym/feel/lib/calm.ts` (`ACTIONS.breathe`); `.../BackToFeel.tsx`; `.../SafetyNote.tsx`.

- Browser title: "Stressed now | Feeling Exercises"
- Heading: "Stressed now"
- Guidance: "Breathe, sort, pick one thing. About 5 minutes. Nothing you type here is saved."
- Progress steps: "1. Breathe", "2. Sort", "3. Pick one". Completed steps are announced with "Done: ".
- Back link: "← Feel"
- Breathing section label: "Slow breathing". Heading: "Slow breathing". Steps: "Sit or stand with your feet on the floor.", "Breathe in gently for 4, out for 6. No need for big breaths.", "If you feel dizzy, breathe normally."
- Breathing states: "Breathe in", "Breathe out", "Ready when you are".
- Breathing buttons: "Start 2-minute timer", "Stop timer".
- Breathing end: "Time is up. Notice how your body feels now."
- Worry heading: "What is on your mind?"
- Worry count: "N to sort" (N is the number still unsorted), or "All sorted".
- Worry input label: "One worry". Placeholder: "e.g. The report is due Friday". Button: "Add".
- Empty-state lead: "Write one worry, then tap Add. Or try an example:"
- Example buttons: "The report is due Friday", "The neighbour's dog barks at night".
- Sort buttons: "I can act", "Let go for now". Group label: "Sort: " followed by the worry text.
- Sort footer: "Letting go is not giving up. You can change a choice by tapping it again."
- Pick heading: "Pick one. The rest can wait."
- Pick group label: "Pick one worry to act on".
- After a pick: "Now do the first small step of: " followed by the worry without its final punctuation, then ". Ten minutes is enough to begin."
- Clear pick button: "Choose a different one".
- Safety panel (only when words match): "You matter, and you don't have to handle this alone." followed by the emergency and helpline text from `SafetyNote.tsx`.
- Practice line: "If stress stays too much to cope with, talk to a health or social service, or someone you trust."
- Help panel: "I need help now".

### States

- **Empty**: no worries. The example prompt and two example buttons appear. Tapping an example puts its text in the input; it is not added until "Add" is pressed.
- **Loading**: none. The page has no data to load.
- **Error**: a pick records a drill. If that save fails, the error is ignored and the page still shows the step (the code catches and drops the error). No message is shown to the person.
- **Success**: the first step for the chosen worry, plus "Choose a different one".

### Actions

- **Add** (or Enter in the input): adds a worry with no sort. Empty text does nothing. Limit 200 characters.
- **I can act / Let go for now**: sets the sort. Tapping the same choice again clears it.
- **Tapping a worry under "I can act"** (in the pick section): chooses it. The first choice from no pick records the drill.
- **Choose a different one**: clears the pick. Nothing is deleted.
- **Breathing start/stop**: local only.

Nothing is deleted or undone on this page, because nothing is saved.

### Data on this page

Nothing is stored on this page except the single drill activity entry. See `data.md`.
