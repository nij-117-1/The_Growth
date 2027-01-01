# Feel: flow

## Order of use

1. The person opens Feel at `/personal/feel`.
2. The page shows the "How are you right now?" card, the "Your record" card, the conversation link and the practice line.
3. The person picks a feeling, then a strength. The matched action appears.
4. The person runs the two-minute timer, or reads the steps, and then says how strong the feeling is now.
5. The result is saved and a short message appears.
6. The person leaves by a card, a link, or the help panel.

### Branches

- **No feeling chosen yet**: the strength chips and the matched action stay hidden.
- **Feeling chosen, strength not chosen**: the strength chips show; the action stays hidden.
- **Changing the feeling**: choosing a new feeling clears the strength and hides the action.
- **Strength chosen**: the matched action and the timer appear. The "When you are done" question is not answered yet.
- **Saving the result**: the result chips are disabled while the save is in progress.
- **Save fails**: the chips become active again and a message shows (see States).

## Page spec: Feel front page

### Identity

- Route: `/personal/feel`
- Source: `webui/src/app/(authenticated)/personal/feel/page.tsx`
- Route group: `(authenticated)`. Real URL without it: `/personal/feel`.
- Component type: server page. Client parts: `HowNow`, `MatchedAction`, `TwoMinutes`, `Chip`.
- Page title (browser tab, from the page metadata): "Feeling Exercises | Wellbeing".

### Purpose

Give the person one calm place to name a feeling, take one small action, and see what has helped before.

### Layout regions

1. Heading block: the app title and tagline, from `AppHub`.
2. "How are you right now?" card (`HowNow`).
3. "Your record" card (`YourRecord`).
4. A link to the conversation app, a note about what is saved, and the practice line.
5. Grouped tool cards: "Steady yourself", then "More tools". Each card has a title, a short line, and "about N min" when the tool has a time.

### On-screen text

Source: `webui/src/features/gym/catalog.ts` (title and tagline for `feel`); `webui/src/features/gym/feel/components/HowNow.tsx`; `.../YourRecord.tsx`; `webui/src/app/(authenticated)/personal/feel/page.tsx`; `.../components/SafetyNote.tsx`.

- Heading: "Feel"
- Tagline: "Understand feelings and handle people well."
- Card heading: "How are you right now?"
- Feeling legend (not visible): "Feeling". Chips: "Happy", "Sad", "Angry", "Afraid", "Ashamed", "Calm", "Not sure".
- Strength legend: "How strong is it?". Chips: "Very mild", "Mild", "Medium", "Strong", "Very strong".
- Links under the card: "Write it down", "Stressed now", "What helps me".
- Help panel summary: "I need help now".
- Record heading: "Your record".
- Record links: "See what helps me".
- Conversation link: "Practise a conversation".
- Note paragraph: "Check-ins, calm moments, notes and bounce-backs are saved to your account, not to a skill. You see the same history under every skill. None of these tools sends what you write to AI."
- Practice line: "This is practice, not therapy. If anyone is in danger, contact local emergency services or a trusted person. "
- Group headings: "Steady yourself", "More tools".

### States

- **Empty (no check-ins, no calm moment saved yet)**: the record card shows "Nothing saved yet. A check-in or a calm moment shows here, so you can see what is changing. For example: “Nervous, medium, before a meeting.”"
- **Record present**: "Last check-in: " followed by the date and "“" feeling "”", then " · N saved in total". If a helpful action exists: "What usually helps: " followed by its title, then ", better X of Y times".
- **Loading**: no loading file exists for this route. The record is built before the page is sent, so the person does not see a separate loading state here. Not run in a browser.
- **Error**: no error file exists for this route. What the person sees if a read fails was not confirmed.
- **Success**: not applicable to the page itself. Success for a matched action is a message, see below.

### Actions

- **Chips (feeling, strength)**: change the local choice. No save.
- **Matched action strength chips** (legend "When you are done: how strong is it now?"): save a calm moment with the result. Once saved, the chips are locked for that action. Undo: none on this page.
- **Write it down**, **Stressed now**, **What helps me**, **See what helps me**, **Practise a conversation**: links. No save.
- **Tool cards**: links. No save.
- **I need help now**: opens the help list (no save).

Messages after saving (from `MatchedAction.tsx`, chosen by change):

- Better: "Saved. That helped a bit."
- Same: "Saved. Some feelings take longer, and that is fine."
- Worse: "Saved. Try another thing, or talk to someone you trust."
- Save failed, message from the server or: "Could not save. Try again." The chips remain available.

The two-minute action shows its steps, then the timer buttons "Start 2-minute timer" and "Stop timer", and "Time is up." when the two minutes end.

### Data on this page

See `data.md`: the check-in list, the calm-moment list and the record summary.
